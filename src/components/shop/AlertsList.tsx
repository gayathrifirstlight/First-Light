import type { Alert } from "@/lib/shop/alerts";

const MARK = {
  good: { icon: "✓", style: "bg-green-100 text-green-900" },
  warn: { icon: "!", style: "bg-amber-100 text-amber-900" },
  info: { icon: "i", style: "bg-sky-100 text-sky-900" },
} as const;

export default function AlertsList({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) return null;
  return (
    <section className="card space-y-4">
      <h2 className="text-sm text-muted">Worth knowing</h2>
      <ul className="space-y-4">
        {alerts.map((a) => (
          <li key={a.id} className="flex gap-3">
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${MARK[a.tone].style}`}>
              {MARK[a.tone].icon}
            </span>
            <div>
              <p className="font-semibold">{a.title}</p>
              <p className="text-sm text-muted">{a.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
