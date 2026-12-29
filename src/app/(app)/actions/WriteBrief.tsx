"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { rewriteBrief } from "./actions";

/** Has Claude write this week's list: by itself on the first visit of the week, then on request. */
export default function WriteBrief({ auto }: { auto: boolean }) {
  const [writing, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  const write = () =>
    start(async () => {
      const result = await rewriteBrief().catch(() => ({ message: "Couldn't update the list. Please try again." }));
      setMessage(result.message ?? null);
    });

  useEffect(() => {
    if (auto && !started.current) {
      started.current = true;
      write();
    }
  }, [auto]);

  return (
    <div className="flex items-center gap-3 text-sm">
      {writing ? (
        <span role="status" className="animate-pulse text-muted">
          Claude is writing your list. This is a quick version for now…
        </span>
      ) : (
        <>
          {message && <span className="text-muted">{message}</span>}
          <button className="btn-secondary" onClick={write}>
            Update with my latest orders
          </button>
        </>
      )}
    </div>
  );
}
