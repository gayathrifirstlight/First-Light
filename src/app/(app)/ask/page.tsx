import Link from "next/link";
import { AskGreeting } from "@/components/AskPanel";
import Chat, { type ChatMessage } from "@/components/shop/Chat";
import { aiIsOn } from "@/lib/ai/client";
import { READY_QUESTIONS, readyReplies } from "@/lib/shop/answers";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop, shopProfile } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Ask · First Light" };

export default async function AskPage() {
  const { supabase, user } = await requireUser();

  if (!aiIsOn()) {
    const shop = await loadShop(supabase, user);
    const today = todayInIndia();
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className="page-title">Ask First Light</h1>
        <p className="text-muted">Pick a question. Typing your own works once Claude is switched on.</p>
        <div className="card bg-white/65">
          <Chat intro={<AskGreeting />} suggestions={READY_QUESTIONS} readyAnswers={readyReplies(shop, today)} />
        </div>
      </div>
    );
  }

  const { category } = shopProfile(user);
  const { data } = await supabase.from("chat_messages").select("role, content, sources").order("id", { ascending: false }).limit(20);
  const history = ((data ?? []) as ChatMessage[]).reverse();
  const market = category ? `What's trending in ${category} in India right now?` : "What's trending in my market right now?";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="page-title">Ask First Light</h1>
        <p className="text-muted">
          Answers come from your own orders and ads, and from the web for market questions. AI can make mistakes, so check anything important.
          {!category && (
            <>
              {" "}
              <Link href="/settings" className="text-brand underline">
                Tell us what you sell
              </Link>{" "}
              for better market answers.
            </>
          )}
        </p>
      </div>
      <div className="card bg-white/65">
        <Chat intro={<AskGreeting />} history={history} suggestions={[...READY_QUESTIONS.filter((_, i) => [0, 2, 5, 6].includes(i)), market]} />
      </div>
    </div>
  );
}
