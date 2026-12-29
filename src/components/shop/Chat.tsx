"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatEvent, Source } from "@/lib/ai/chat";
import Answer from "./Answer";

export type ChatMessage = { role: "user" | "assistant"; content: string; sources?: Source[] };

/**
 * The chat. With readyAnswers (the sample shop, or no AI key) only the suggested
 * questions work and the answers are already here; otherwise it asks the server.
 */
export default function Chat({
  history = [],
  suggestions,
  readyAnswers,
}: {
  history?: ChatMessage[];
  suggestions: readonly string[];
  readyAnswers?: Record<string, string>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(history);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<string | null>(null); // set while an answer is on its way
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, status]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || status) return;
    setError(null);
    setDraft("");
    if (readyAnswers) {
      setMessages((m) => [...m, { role: "user", content: q }, { role: "assistant", content: readyAnswers[q] }]);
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
    <div className="space-y-4">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-subtle px-4 py-2 whitespace-pre-wrap">
            {m.content}
          </p>
        ) : (
          <div key={i} className="card max-w-[95%] space-y-3">
            <Answer text={m.content} />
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
        <div className="flex flex-wrap gap-2">
          {left.map((s) => (
            <button key={s} className="btn-secondary text-left" onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {!readyAnswers && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <input
            aria-label="Your question"
            className="input mt-0 px-3 py-2 text-base"
            placeholder="Ask about your sales, ads or market"
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="btn" disabled={!!status || !draft.trim()}>
            Ask
          </button>
        </form>
      )}
      <div ref={end} />
    </div>
  );
}
