"use client";

import { useOptimistic, useTransition } from "react";
import type { ActionStatus, Brief } from "@/lib/shop/brief";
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
        <p className="text-lg font-medium">{brief.headline}</p>
        {brief.changes.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-muted">
            {brief.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Worth doing this week</h2>
        {brief.actions.length === 0 && <p className="text-muted">Nothing stands out this week.</p>}
        {brief.actions.map((a) => {
          const status = shown[a.id];
          return (
            <article key={a.id} className={`card space-y-2 ${status ? "opacity-60" : ""}`}>
              <h3 className="font-semibold">{a.title}</h3>
              <Stake stake={a.stake} />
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
                      <button className="btn-secondary py-1" onClick={() => mark(a.id, "done")}>
                        Done
                      </button>
                      <button className="btn-secondary py-1" onClick={() => mark(a.id, "dismissed")}>
                        Not for me
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
        <p className="text-sm text-muted">These are suggestions. You decide what to do.</p>
      </section>
    </div>
  );
}
