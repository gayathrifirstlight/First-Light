"use client";

import { useActionState } from "react";
import { createConnection, type CreateState } from "./actions";

export default function NewConnection({ syncUrl }: { syncUrl: string }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createConnection, {});

  if (state.token) {
    return (
      <div className="card space-y-3 border-brand">
        <h2 className="text-lg font-semibold">Your connection code</h2>
        <p className="text-sm text-muted">
          Copy these two things into the <strong>Your settings</strong> box in n8n. The code is shown only once. If you
          lose it, just make a new one.
        </p>
        <label className="block text-sm">
          First Light address
          <input readOnly className="input font-mono" value={syncUrl} onFocus={(e) => e.target.select()} />
        </label>
        <label className="block text-sm">
          Connection code
          <input readOnly className="input font-mono" value={state.token} onFocus={(e) => e.target.select()} />
        </label>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-3">
      <h2 className="text-lg font-semibold">Connect a Google Sheet</h2>
      <p className="text-sm text-muted">
        First Light gives you a connection code. You paste it into n8n, which then copies your sheet into First Light
        every 30 minutes.
      </p>
      <label className="block text-sm">
        A name for this sheet
        <input name="name" className="input" placeholder="e.g. Instagram + WhatsApp orders" maxLength={100} />
      </label>
      <button className="btn" disabled={pending}>
        {pending ? "Creating…" : "Get a connection code"}
      </button>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
