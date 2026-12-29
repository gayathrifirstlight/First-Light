"use client";

import { useState } from "react";

/** A WhatsApp message to copy. The seller picks who to send it to and sends it themselves. */
export default function ReadyMessage({ message }: { message: string }) {
  const [text, setText] = useState(message);
  const [copied, setCopied] = useState(false);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-brand">Message you can send</summary>
      <div className="mt-2 space-y-2">
        <textarea
          aria-label="Message"
          rows={4}
          className="input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCopied(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-secondary py-1"
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
          <a className="btn-secondary py-1" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            Open in WhatsApp
          </a>
        </div>
      </div>
    </details>
  );
}
