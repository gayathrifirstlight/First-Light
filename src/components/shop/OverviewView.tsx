import Link from "next/link";
import { rupees } from "@/lib/format";
import { addDays } from "@/lib/shop/dates";
import { campaigns, change, orderDates, periodBefore, salesOverTime, summarise, type Range } from "@/lib/shop/insights";
import type { Shop } from "@/lib/shop/types";
import SalesChart from "./SalesChart";

const PERIODS = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days", all: "Everything" } as const;
type Period = keyof typeof PERIODS;

/** All the seller's numbers in one place. Used by the real overview and the sample shop. */
export default function OverviewView({ shop, today, period: wanted, base }: { shop: Shop; today: string; period?: string; base: string }) {
  const period: Period = wanted && wanted in PERIODS ? (wanted as Period) : "30";
  const range: Range | null = period === "all" ? null : { from: addDays(today, 1 - Number(period)), to: today };
  const now = summarise(shop, range);
  const before = range && summarise(shop, periodBefore(range));
  const chartRange = range ?? orderDates(shop.orders);
  const undated = shop.orders.filter((o) => o.status === "active" && !o.order_date).length;
  const ads = campaigns(shop.ads, range);

  return (
    <div className="space-y-6">
      <nav aria-label="Period" className="flex flex-wrap gap-2 text-sm">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <Link
            key={p}
            href={`${base}?period=${p}`}
            aria-current={p === period ? "page" : undefined}
            className={`rounded-full px-3 py-1 ${p === period ? "bg-foreground text-background" : "bg-subtle text-muted"}`}
          >
            {PERIODS[p]}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={rupees(now.sales)} note={compare(now.sales, before?.sales)} />
        <Stat
          label="Orders"
          value={String(now.orders)}
          note={now.averageOrder === null ? undefined : `${rupees(now.averageOrder)} on average`}
        />
        <Stat
          label="Waiting for payment"
          value={now.unpaidOrders ? rupees(now.unpaidValue) : "₹0"}
          note={now.unpaidOrders ? `${now.unpaidOrders} unpaid or part paid` : "All paid"}
        />
        {now.ads.spend > 0 ? (
          <Stat
            label="Ad spend"
            value={rupees(now.ads.spend)}
            note={now.ads.returnOnAds === null ? "No sales figures in the report" : `${now.ads.returnOnAds}x back (ROAS)`}
          />
        ) : (
          <Stat label="Ad spend" value="—" note={shop.ads.length ? "None in this period" : "Not added yet"} />
        )}
      </div>

      {now.orders === 0 && range && (
        <p className="card text-sm text-muted">
          No orders are dated in this period.{" "}
          <Link href={`${base}?period=all`} className="text-brand underline">
            See everything
          </Link>
        </p>
      )}

      {chartRange && now.orders > 0 && (
        <section className="card">
          <h2 className="mb-4 text-lg font-semibold">Sales over time</h2>
          <SalesChart buckets={salesOverTime(shop.orders, chartRange)} />
        </section>
      )}

      {now.orders > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Where sales come from</h2>
            <Rows rows={now.byChannel.slice(0, 6).map((c) => ({ name: c.name, detail: plural(c.orders, "order"), sales: c.sales }))} />
          </section>
          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Best sellers</h2>
            {now.byProduct.length ? (
              <Rows rows={now.byProduct.slice(0, 6).map((p) => ({ name: p.name, detail: `${p.units} sold`, sales: p.sales }))} />
            ) : (
              <p className="text-sm text-muted">These orders don&apos;t have product names.</p>
            )}
          </section>
        </div>
      )}

      {ads.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-semibold">Ads</h2>
          <p className="mb-3 text-sm text-muted">
            Sales are Meta&apos;s own count. Below 1x, an ad costs more than it brings in, even before the cost of your products.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className="py-2 pr-3 font-normal">Campaign</th>
                  <th className="py-2 pr-3 text-right font-normal">Spent</th>
                  <th className="py-2 pr-3 text-right font-normal">Sales</th>
                  <th className="py-2 text-right font-normal">Return</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {ads.map((c) => (
                  <tr key={c.campaign} className="border-t border-line">
                    <td className="py-2 pr-3">{c.campaign}</td>
                    <td className="py-2 pr-3 text-right">{rupees(c.spend)}</td>
                    <td className="py-2 pr-3 text-right">{rupees(c.reportedSales)}</td>
                    <td className="py-2 text-right font-medium">{c.returnOnAds === null ? "—" : `${c.returnOnAds}x`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(undated > 0 || now.ordersWithoutAmount > 0) && (
        <p className="text-sm text-muted">
          {undated > 0 && `${plural(undated, "order")} without a date ${undated === 1 ? "is" : "are"} only counted under Everything. `}
          {now.ordersWithoutAmount > 0 &&
            `${plural(now.ordersWithoutAmount, "order")} without an amount ${now.ordersWithoutAmount === 1 ? "isn't" : "aren't"} in the sales total.`}
        </p>
      )}
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function compare(now: number, before: number | undefined): string | undefined {
  if (before === undefined) return undefined;
  const diff = change(now, before);
  if (diff === null) return undefined;
  return diff === 0 ? "Same as the period before" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)}% on the period before`;
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold sm:text-2xl">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Rows({ rows }: { rows: { name: string; detail: string; sales: number }[] }) {
  return (
    <table className="w-full text-sm">
      <tbody className="tabular-nums">
        {rows.map((r) => (
          <tr key={r.name} className="border-t border-line first:border-0">
            <td className="py-2 pr-3">{r.name}</td>
            <td className="py-2 pr-3 text-right whitespace-nowrap text-muted">{r.detail}</td>
            <td className="py-2 text-right font-medium">{rupees(r.sales)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
