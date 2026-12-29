import { NextResponse } from "next/server";
import { z } from "zod";
import { answer, AnswerError, type ChatEvent, type ChatTurn } from "@/lib/ai/chat";
import { aiIsOn } from "@/lib/ai/client";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

const Body = z.object({ question: z.string().trim().min(1).max(1000) });
const DAILY_LIMIT = 40; // answers per seller per day, to keep AI costs predictable
const REMEMBERED = 10; // earlier messages Claude sees (5 questions and answers)

/** Answers one question about the seller's shop, sent back piece by piece as it's written. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "Please log in again.");
  if (!aiIsOn()) return fail(503, "The chat isn't switched on yet.");

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, "Please type a question of up to 1,000 characters.");
  const { question } = body.data;

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [{ count, error }, { data: earlier }] = await Promise.all([
    supabase.from("chat_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", dayAgo),
    supabase.from("chat_messages").select("role, content").order("id", { ascending: false }).limit(REMEMBERED),
  ]);
  if (error) {
    console.error(error);
    return fail(500, "The chat isn't set up yet. The latest database step needs to be run (see SETUP.md).");
  }
  if ((count ?? 0) >= DAILY_LIMIT) return fail(429, `That's ${DAILY_LIMIT} questions in a day, which is the limit for now. Please come back tomorrow.`);

  const turns: ChatTurn[] = [...((earlier ?? []) as ChatTurn[]).reverse(), { role: "user", content: question }];
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatEvent) => {
        if (!request.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        const shop = await loadShop(supabase, user);
        const result = await answer(shop, todayInIndia(), turns, send, request.signal);
        if (result.sources.length) send({ type: "sources", sources: result.sources });
        const { error } = await supabase.from("chat_messages").insert([
          { user_id: user.id, role: "user", content: question, sources: [] },
          { user_id: user.id, role: "assistant", content: result.text, sources: result.sources },
        ]);
        if (error) console.error("Couldn't save the chat:", error);
        send({ type: "done" });
      } catch (err) {
        if (!request.signal.aborted) {
          if (!(err instanceof AnswerError)) console.error("Answering a question failed:", err);
          send({ type: "error", text: err instanceof AnswerError ? err.message : "Couldn't get an answer just now. Please try again in a minute." });
        }
      }
      if (!request.signal.aborted) controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}
