"use client";

import { useOptimistic, useTransition } from "react";
import type { ActionStatus, Brief } from "@/lib/shop/brief";
import { ARTS } from "./Picture";
import ReadyMessage from "./ReadyMessage";
import Stake from "./Stake";

type Statuses = Record<string, ActionStatus>;

/** The weekly action list. Without onStatus (the sample shop) the actions can't be marked. */
export default function BriefView({
  brief,
  statuses = {},
  onStatus,
}: {
  brief: Brief;
  statuses?: Statuses;
  onStatus?: (actionId: string, status: ActionStatus | null) => Promise<void>;
}) {
  const [, start] = useTransition();
  const [shown, setShown] = useOptimistic(statuses, (cur: Statuses, next: { id: string; status: ActionStatus | null }) => {
    const copy = { ...cur };
    if (next.status) copy[next.id] = next.status;
    else delete copy[next.id];
    return copy;
  });

  const mark = (id: string, status: ActionStatus | null) =>
    start(async () => {
      setShown({ id, status });
      await onStatus?.(id, status);
    });

  return (
    <div className="space-y-6">
      <section className="card space-y-3">
        <p className="text-xl leading-snug font-medium tracking-tight">{brief.headline}</p>
        {brief.changes.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-muted">
            {brief.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="section-title">Worth doing this week</h2>
        {brief.actions.length === 0 && <p className="text-muted">Nothing stands out this week.</p>}
        {brief.actions.map((a, i) => {
          const status = shown[a.id];
          return (
            <article
              key={a.id}
              id={a.id}
              className={`card scroll-mt-6 overflow-hidden p-0 target:ring-2 target:ring-glow sm:grid sm:grid-cols-[13rem_1fr] sm:p-0 ${status ? "opacity-60" : ""}`}
            >
              <div
                className="flex min-h-32 items-center justify-center bg-cover bg-center p-4"
                style={{ backgroundImage: `url(/art/${ARTS[i % ARTS.length]}.webp)` }}
              >
                <Stake stake={a.stake} />
              </div>
              <div className="space-y-2 p-5">
                <h3 className="text-lg leading-snug font-medium">{a.title}</h3>
                <p className="text-sm">{a.why}</p>
                <p className="text-sm text-muted">{a.how}</p>
                {a.message && !status && <ReadyMessage message={a.message} />}
                {onStatus && (
                  <div className="flex items-center gap-2 pt-1">
                    {status ? (
                      <>
                        <span className="text-sm">{status === "done" ? "✓ Done" : "Dismissed"}</span>
                        <button className="text-sm text-brand underline" onClick={() => mark(a.id, null)}>
                          Undo
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="btn-secondary" onClick={() => mark(a.id, "done")}>
                          Done
                        </button>
                        <button className="btn-secondary" onClick={() => mark(a.id, "dismissed")}>
                          Not for me
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
        <p className="text-sm text-muted">These are suggestions. You decide what to do.</p>
      </section>
    </div>
  );
}
