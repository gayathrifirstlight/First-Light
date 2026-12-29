"use client";

import { useState, useTransition } from "react";
import { rewriteMonthly } from "./actions";

export default function WriteMonthly({ again }: { again: boolean }) {
  const [writing, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {message && <span role="status" className="text-muted">{message}</span>}
      <button
        className="btn-secondary"
        disabled={writing}
        onClick={() =>
          start(async () => {
            const result = await rewriteMonthly().catch(() => ({ message: "Couldn't write it. Please try again." }));
            setMessage(result.message ?? null);
          })
        }
      >
        {writing ? "Claude is writing…" : again ? "Write it again" : "Write it with Claude"}
      </button>
    </div>
  );
}
