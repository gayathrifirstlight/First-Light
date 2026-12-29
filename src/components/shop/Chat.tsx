"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatEvent, Source } from "@/lib/ai/chat";
import type { ReadyReply } from "@/lib/shop/answers";
import Icon from "../Icon";
import Answer from "./Answer";
import ReadyMessage from "./ReadyMessage";

export type ChatMessage = { role: "user" | "assistant"; content: string; sources?: Source[]; message?: string };

/**
 * The chat. With readyAnswers (the sample shop, or no AI key) only the suggested
 * questions work, and the answers are here or worked out without AI; otherwise it asks Claude.
 * In the side panel (panel) the messages scroll and the question box stays put.
 */
export default function Chat({
  history = [],
  suggestions,
  readyAnswers,
  panel = false,
  intro,
}: {
  history?: ChatMessage[];
  suggestions: readonly string[];
  readyAnswers?: Record<string, ReadyReply> | ((question: string) => Promise<ReadyReply | null>);
  panel?: boolean;
  intro?: React.ReactNode;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(history);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<string | null>(null); // set while an answer is on its way
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const opened = useRef(false);

  useEffect(() => {
    // The panel is there on every page, so it mustn't move the page when it first appears.
    if (panel && !opened.current) {
      opened.current = true;
      return;
    }
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, status, panel]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || status) return;
    setError(null);
    setDraft("");
    if (readyAnswers) {
      let reply: ReadyReply | null | undefined;
      if (typeof readyAnswers === "function") {
        setStatus("Checking your numbers…");
        reply = await readyAnswers(q).catch(() => null);
        setStatus(null);
      } else reply = readyAnswers[q];
      if (reply) setMessages((m) => [...m, { role: "user", content: q }, { role: "assistant", content: reply.text, message: reply.message }]);
      else setError("Couldn't get an answer just now. Please try again.");
      return;
    }

    setMessages((m) => [...m, { role: "user", content: q }]);
    setStatus("Thinking…");
    let started = false;
    const update = (change: (m: ChatMessage) => ChatMessage) =>
      setMessages((all) => {
        const last = all[all.length - 1];
        return last.role === "assistant"
          ? [...all.slice(0, -1), change(last)]
          : [...all, change({ role: "assistant", content: "" })];
      });

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const event = JSON.parse(line) as ChatEvent;
          if (event.type === "status") setStatus(event.text);
          else if (event.type === "text") {
            started = true;
            update((m) => ({ ...m, content: m.content + event.text }));
          } else if (event.type === "sources") update((m) => ({ ...m, sources: event.sources }));
          else if (event.type === "error") throw new Error(event.text);
          else finished = true;
        }
      }
      if (!finished) throw new Error("The answer was cut off. Please ask again.");
    } catch (e) {
      setError((e instanceof Error && e.message) || "Something went wrong. Please try again.");
      if (!started) setDraft(q);
    } finally {
      setStatus(null);
    }
  }

  const left = suggestions.filter((s) => !readyAnswers || !messages.some((m) => m.content === s));

  return (
    <div className={panel ? "flex min-h-0 flex-1 flex-col gap-4" : "space-y-6"}>
      <div className={panel ? "-mx-2 min-h-0 flex-1 space-y-4 overflow-y-auto px-2 pt-1" : "space-y-6"}>
        {intro}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="border-b-[1.5px] border-line pb-4 text-right">
              <p className="text-sm font-medium">You</p>
              <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap">{m.content}</p>
            </div>
          ) : (
            <div key={i} className="space-y-2">
              <p className="flex items-center gap-2 text-sm font-medium">
                <span aria-hidden className="orb size-5" />
                First Light
              </p>
              <Answer text={m.content} />
              {m.message && <ReadyMessage message={m.message} open />}
              {!!m.sources?.length && (
                <div className="border-t border-line pt-2 text-sm">
                  <p className="text-muted">From the web:</p>
                  <ul className="space-y-1">
                    {m.sources.map((s) => (
                      <li key={s.url} className="truncate">
                        <a href={s.url} target="_blank" rel="noreferrer nofollow" className="text-brand underline">
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ),
        )}
        {status && (
          <p role="status" className="animate-pulse text-sm text-muted">
            {status}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {(readyAnswers || messages.length === 0) && left.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {left.map((s) => (
              <button key={s} className="pill" disabled={!!status} onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={end} />
      </div>

      {!readyAnswers && (
        <form
          className="flex items-center gap-2 rounded-full border-[1.5px] border-white bg-white p-1.5 pl-5 focus-within:border-brand"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <input
            aria-label="Your question"
            className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm"
            placeholder="Ask anything"
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            aria-label="Ask"
            className="flex size-11 items-center justify-center rounded-full bg-[#fdeae2] text-brand disabled:opacity-60"
            disabled={!!status || !draft.trim()}
          >
            <Icon name="send" />
          </button>
        </form>
      )}
    </div>
  );
}
