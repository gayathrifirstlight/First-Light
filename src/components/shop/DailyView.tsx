import Link from "next/link";
import type { DailyUpdate } from "@/lib/shop/daily";
import AlertsList from "./AlertsList";
import { bandTitle, PictureBand } from "./Picture";
import ReadyMessage from "./ReadyMessage";
import Stake from "./Stake";

/** The daily update, as it's shown in the app and the sample shop. */
export default function DailyView({ update, base }: { update: DailyUpdate; base: "" | "/demo" }) {
  const { headline, details, alerts, action } = update;
  return (
    <div className="space-y-6">
      <PictureBand art="lilac">
        <p className={bandTitle}>{headline}</p>
        {details.length > 0 && (
          <ul className="max-w-xl list-disc space-y-1 pl-5">
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
      </PictureBand>
      <AlertsList alerts={alerts} />
      {action && (
        <section className="card overflow-hidden p-0 sm:grid sm:grid-cols-[13rem_1fr] sm:p-0">
          <div className="flex min-h-32 items-center justify-center bg-[url(/art/rose.webp)] bg-cover bg-center p-4">
            <Stake stake={action.stake} />
          </div>
          <div className="space-y-2 p-5">
            <h2 className="text-sm text-muted">One thing for today</h2>
            <p className="text-lg leading-snug font-medium">{action.title}</p>
            <p className="text-sm">{action.why}</p>
            <p className="text-sm text-muted">{action.how}</p>
            {action.message && <ReadyMessage message={action.message} />}
          </div>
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
