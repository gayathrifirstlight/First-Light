"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeBrief } from "@/lib/ai/brief";
import { briefFromRules, type ActionStatus } from "@/lib/shop/brief";
import { mondayOf, todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

const WAIT_MINUTES = 10; // between AI rewrites, to keep costs predictable

/** Write this week's list again from the latest data. */
export async function rewriteBrief(): Promise<{ message?: string }> {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const week_start = mondayOf(today);
  const { data: saved } = await supabase.from("weekly_briefs").select("source, updated_at").eq("week_start", week_start).maybeSingle();
  if (saved?.source === "ai" && Date.now() - Date.parse(saved.updated_at) < WAIT_MINUTES * 60000) {
    return { message: `It was just updated. You can do it again ${WAIT_MINUTES} minutes after the last time.` };
  }

  const { source, brief } = await writeBrief(await loadShop(supabase, user), today);
  const { error } = await supabase.from("weekly_briefs").upsert(
    { user_id: user.id, week_start, source, content: brief, action_status: {}, updated_at: new Date().toISOString() },
    { onConflict: "user_id,week_start" },
  );
  if (error) {
    console.error(error);
    return { message: "Couldn't save the list. Please try again." };
  }
  revalidatePath("/actions");
  return source === "ai" ? {} : { message: "Claude wasn't reachable, so this is the quick version." };
}

const Status = z.enum(["done", "dismissed"]).nullable();

/** The seller marks an action done or dismissed, or undoes that. */
export async function setActionStatus(actionId: string, status: ActionStatus | null): Promise<void> {
  const id = z.string().max(50).parse(actionId);
  const next = Status.parse(status);
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const week_start = mondayOf(today);
  const { data: saved } = await supabase.from("weekly_briefs").select("action_status").eq("week_start", week_start).maybeSingle();

  const action_status: Record<string, ActionStatus> = { ...saved?.action_status };
  if (next) action_status[id] = next;
  else delete action_status[id];

  const { error } = saved
    ? await supabase.from("weekly_briefs").update({ action_status }).eq("week_start", week_start)
    : await supabase.from("weekly_briefs").insert({
        user_id: user.id,
        week_start,
        source: "rules",
        content: briefFromRules(await loadShop(supabase, user), today),
        action_status,
      });
  if (error) throw new Error(`Couldn't save the action: ${error.message}`);
  revalidatePath("/actions");
}
