"use client";

import { useState, useTransition } from "react";
import { checkMarket } from "./actions";

export default function CheckMarket({ again }: { again: boolean }) {
  const [checking, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button
        className="btn"
        disabled={checking}
        onClick={() =>
          start(async () => {
            const result = await checkMarket().catch(() => ({ message: "Couldn't check the market just now. Please try again in a few minutes." }));
            setMessage(result.message ?? null);
          })
        }
      >
        {checking ? "Searching the web…" : again ? "Check again" : "Check my market"}
      </button>
      <span role="status">{checking ? "This can take a few minutes." : message}</span>
    </div>
  );
}
