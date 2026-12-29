"use client";

/** Shown when a page can't load, for example when a new database step hasn't been run yet. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="card mx-auto my-6 max-w-xl space-y-3">
      <h1 className="text-2xl font-medium tracking-tight">This page couldn&apos;t load</h1>
      <p className="text-muted">Your data is safe. Please try again in a moment.</p>
      <p className="text-sm text-muted">
        Running First Light yourself? If you&apos;ve just updated it, the newest database step may still need to be run.
        See SETUP.md.
      </p>
      <button className="btn" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
