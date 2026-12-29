import type { Alert } from "@/lib/shop/alerts";

const MARK = {
  good: { icon: "✓", style: "bg-[#d3f1e0] text-[#0e5a36]" },
  warn: { icon: "!", style: "bg-[#ffe3cf] text-[#8a3a0c]" },
  info: { icon: "i", style: "bg-[#eae3f7] text-[#4f3b85]" },
} as const;

export default function AlertsList({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) return null;
  return (
    <section className="card space-y-4">
      <h2 className="section-title">Worth knowing</h2>
      <ul className="space-y-4">
        {alerts.map((a) => (
          <li key={a.id} className="flex gap-3">
            <span aria-hidden className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${MARK[a.tone].style}`}>
              {MARK[a.tone].icon}
            </span>
            <div>
              <p className="font-medium">{a.title}</p>
              <p className="text-sm text-muted">{a.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
