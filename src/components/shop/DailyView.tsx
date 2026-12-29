import Link from "next/link";
import type { DailyUpdate } from "@/lib/shop/daily";
import AlertsList from "./AlertsList";
import ReadyMessage from "./ReadyMessage";
import Stake from "./Stake";

/** The daily update, as it's shown in the app and the sample shop. */
export default function DailyView({ update, base }: { update: DailyUpdate; base: "" | "/demo" }) {
  const { headline, details, alerts, action } = update;
  return (
    <div className="space-y-6">
      <section className="card space-y-3">
        <h2 className="text-sm text-muted">Yesterday</h2>
        <p className="text-lg font-medium">{headline}</p>
        {details.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-muted">
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
      </section>
      <AlertsList alerts={alerts} />
      {action && (
        <section className="card space-y-2">
          <h2 className="text-sm text-muted">One thing for today</h2>
          <p className="font-semibold">{action.title}</p>
          <Stake stake={action.stake} />
          <p className="text-sm">{action.why}</p>
          <p className="text-sm text-muted">{action.how}</p>
          {action.message && <ReadyMessage message={action.message} />}
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href={`${base}/ask`} className="btn">
          Ask about your numbers
        </Link>
        <Link href={`${base}/actions`} className="btn-secondary">
          See this week&apos;s list
        </Link>
      </div>
      <p className="text-sm text-muted">These are suggestions. You decide what to do.</p>
    </div>
  );
}
