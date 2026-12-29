import Link from "next/link";
import { connection } from "next/server";
import AskPanel from "@/components/AskPanel";
import Shell from "@/components/Shell";
import type { ChatMessage } from "@/components/shop/Chat";
import { sampleShop } from "@/lib/demo/sampleShop";
import { READY_QUESTIONS, readyReplies } from "@/lib/shop/answers";
import { todayInIndia } from "@/lib/shop/dates";

export const metadata = { title: "Sample shop · First Light" };

export default async function DemoLayout({ children }: LayoutProps<"/demo">) {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  const answers = readyReplies(sampleShop(today), today);
  // The sample opens on a question, to show what an answer looks like.
  const first = READY_QUESTIONS[2];
  const opening: ChatMessage[] = [
    { role: "user", content: first },
    { role: "assistant", content: answers[first].text, message: answers[first].message },
  ];
  return (
    <Shell
      base="/demo"
      panel={
        <AskPanel suggestions={READY_QUESTIONS} readyAnswers={answers} history={opening}>
          <p className="text-center text-xs text-muted">With your own shop you can type any question.</p>
        </AskPanel>
      }
      notice={
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white/60 px-5 py-2.5 text-sm">
          <p>
            <strong className="font-semibold">Marigold Studio is a sample shop.</strong> Its people, orders and numbers are made up.
          </p>
          <Link href="/signup" className="hidden font-medium text-brand underline underline-offset-4 lg:inline">
            Use my own data
          </Link>
        </div>
      }
      topRight={
        <Link href="/signup" className="btn px-5">
          Use my data
        </Link>
      }
    >
      {children}
    </Shell>
  );
}
