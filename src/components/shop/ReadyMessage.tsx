"use client";

import { useState } from "react";

/** A WhatsApp message to copy. The seller picks who to send it to and sends it themselves. */
export default function ReadyMessage({ message, open = false }: { message: string; open?: boolean }) {
  const [text, setText] = useState(message);
  const [copied, setCopied] = useState(false);
  return (
    <details open={open} className="rounded-3xl bg-white/80 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium text-brand">Message you can send</summary>
      <div className="mt-2 space-y-3">
        <textarea
          aria-label="Message"
          rows={4}
          className="input field-sizing-content"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCopied(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn px-5"
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
          >
            {copied ? "Copied ✓" : "Copy message"}
          </button>
          <a className="btn-secondary border-line" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            Open WhatsApp
          </a>
        </div>
      </div>
    </details>
  );
}
