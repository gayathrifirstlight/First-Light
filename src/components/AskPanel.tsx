"use client";

import { usePathname } from "next/navigation";
import type { ReadyReply } from "@/lib/shop/answers";
import Chat, { type ChatMessage } from "./shop/Chat";

// The question that fits the page comes first.
const FITS: [string, string][] = [
  ["/enquiries", "Why am I losing enquiries?"],
  ["/prices", "Are my prices right?"],
  ["/orders", "What's selling best, and where?"],
  ["/growth", "What should I focus on next?"],
  ["/monthly", "How are my sales doing this month?"],
];

/** The assistant beside every page on wide screens. On smaller ones it's the Ask page. */
export default function AskPanel({
  suggestions,
  readyAnswers,
  history,
  children,
}: {
  suggestions: readonly string[];
  readyAnswers?: Record<string, ReadyReply> | ((question: string) => Promise<ReadyReply | null>);
  history?: ChatMessage[];
  children?: React.ReactNode;
}) {
  const path = usePathname();
  if (path.endsWith("/ask")) return null; // that page is the assistant

  const fits = FITS.find(([page]) => path.endsWith(page))?.[1];
  const ordered = fits && suggestions.includes(fits) ? [fits, ...suggestions.filter((s) => s !== fits)] : suggestions;
  return (
    <aside
      aria-label="Ask First Light"
      className="ask-panel sticky top-7 hidden h-[calc(100vh-6.5rem)] max-h-[60rem] flex-col gap-3 rounded-[1.9rem] border-[1.5px] border-white/80 bg-linear-to-b from-white/70 to-[#f3ecff]/60 p-5 text-[0.9375rem]"
    >
      <Chat panel history={history} suggestions={ordered.slice(0, 5)} readyAnswers={readyAnswers} intro={<AskGreeting />} />
      {children}
    </aside>
  );
}

export function AskGreeting() {
  return (
    <div className="grid justify-items-center gap-4 pt-2 pb-2 text-center">
      <span aria-hidden className="orb size-18" />
      <p className="text-[1.7rem] leading-tight tracking-tight">
        What would you
        <br />
        like to <strong className="font-semibold">know?</strong>
      </p>
    </div>
  );
}
