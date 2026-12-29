"use client";

import { useState, useTransition } from "react";
import { checkNumbers, type Fact } from "@/lib/shop/monthly";

type Result = { message: string; approved: boolean };

/**
 * The monthly brief as an editable draft. Figures are checked against the facts while
 * typing. Without `save` (the sample shop) nothing is stored or sent.
 */
export default function MonthlyEditor({
  text: first,
  facts,
  approved: wasApproved,
  approveLabel,
  save,
}: {
  text: string;
  facts: Fact[];
  approved: boolean;
  approveLabel: string;
  save?: (text: string, approve: boolean) => Promise<Result>;
}) {
  const [text, setText] = useState(first);
  const [approved, setApproved] = useState(wasApproved);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  // A fresh draft from Claude replaces the text. Our own save coming back doesn't.
  const [seen, setSeen] = useState(first);
  if (first !== seen) {
    setSeen(first);
    if (first !== text.trim()) {
      setText(first);
      setMessage(null);
    }
  }
  const wrong = checkNumbers(text, facts);

  const submit = (approve: boolean) =>
    start(async () => {
      const result = save
        ? await save(text, approve).catch(() => ({ message: "That couldn't be saved. Please try again.", approved }))
        : { message: approve ? "Approved. This is the sample shop, so nothing was saved or sent." : "Back to a draft.", approved: approve };
      setApproved(result.approved);
      setMessage(result.message);
    });

  return (
    <div className="grid gap-3.5 md:grid-cols-[3fr_2fr] md:items-start">
      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="section-title">{approved ? "Approved" : "Draft for you to check"}</h2>
        </div>
        <textarea
          aria-label="Monthly brief"
          rows={18}
          className="input min-h-96 bg-white leading-relaxed field-sizing-content"
          value={text}
          readOnly={approved}
          onChange={(e) => {
            setText(e.target.value);
            setCopied(false);
            setMessage(null);
          }}
        />
        {wrong.length === 0 ? (
          <p role="status" className="text-sm text-green-700">✓ Every figure matches the facts.</p>
        ) : (
          <p role="status" className="rounded-2xl bg-[#ffe3cf] px-4 py-2 text-sm text-[#8a3a0c]">
            ! Not in the facts: {wrong.join(", ")}. Check {wrong.length === 1 ? "it" : "them"} before you approve.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {approved ? (
            <button className="btn-secondary" disabled={busy} onClick={() => submit(false)}>
              Change it
            </button>
          ) : (
            <>
              <button className="btn" disabled={busy || !text.trim()} onClick={() => submit(true)}>
                {approveLabel}
              </button>
              {save && (
                <button className="btn-secondary" disabled={busy || !text.trim()} onClick={() => submit(false)}>
                  Save draft
                </button>
              )}
            </>
          )}
          {approved && (
            <button className="btn-secondary" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>
              {copied ? "Copied ✓" : "Copy to share"}
            </button>
          )}
          {message && <span role="status" className="text-sm text-muted">{message}</span>}
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">The facts</h2>
        <p className="mb-3 text-sm text-muted">Worked out by First Light from your data. The AI only puts them into words.</p>
        <dl className="space-y-2 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="border-t border-line pt-2 first:border-0">
              <dt className="text-muted">{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
