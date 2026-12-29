import Link from "next/link";
import { rupees } from "@/lib/format";
import { addDays } from "@/lib/shop/dates";
import { campaigns, change, orderDates, periodBefore, salesOverTime, summarise, type Range } from "@/lib/shop/insights";
import { DEFAULT_AD_TARGET } from "@/lib/shop/alerts";
import type { Action } from "@/lib/shop/brief";
import { goalProgress } from "@/lib/shop/growth";
import type { Shop } from "@/lib/shop/types";
import OrdersTable from "./OrdersTable";
import Icon from "../Icon";
import SalesChart from "./SalesChart";
import Stat from "./Stat";
import TodoCards from "./TodoCards";

const PERIODS = { "7": "7 days", "30": "30 days", "90": "90 days", all: "Everything" } as const;
type Period = keyof typeof PERIODS;

/** What to do this week, then all the seller's numbers. Used by the real Today page and the sample shop. */
export default function OverviewView({
  shop,
  today,
  period: wanted,
  base,
  actions,
}: {
  shop: Shop;
  today: string;
  period?: string;
  base: "" | "/demo";
  actions: Action[];
}) {
  const period: Period = wanted && wanted in PERIODS ? (wanted as Period) : "30";
  const range: Range | null = period === "all" ? null : { from: addDays(today, 1 - Number(period)), to: today };
  const now = summarise(shop, range);
  const before = range && summarise(shop, periodBefore(range));
  const chartRange = range ?? orderDates(shop.orders);
  const undated = shop.orders.filter((o) => o.status === "active" && !o.order_date).length;
  const ads = campaigns(shop.ads, range);
  const here = base || "/dashboard";
  const goal = goalProgress(shop, today);
  const target = shop.adTarget ?? DEFAULT_AD_TARGET;
  const back = now.ads.returnOnAds;

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="section-title">Worth doing this week</h2>
          <Link href={`${base}/actions`} className="text-sm font-medium text-brand underline-offset-4 hover:underline">
            See the full list
          </Link>
        </div>
        {actions.length ? (
          <TodoCards actions={actions} base={base} />
        ) : (
          <p className="card text-sm text-muted">Nothing left on this week&apos;s list.</p>
        )}
        <Link
          href={`${base}/today`}
          className="card mt-3.5 flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-white/80 sm:py-3.5"
        >
          <span>
            <span className="font-medium">How yesterday went</span>{" "}
            <span className="text-sm text-muted max-sm:block">and what needs a look, such as low stock</span>
          </span>
          <Icon name="arrow" className="size-5 text-brand" />
        </Link>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h2 className="section-title">Your numbers</h2>
        <nav aria-label="Period" className="flex flex-wrap gap-1.5">
          {(Object.keys(PERIODS) as Period[]).map((p) => (
            <Link
              key={p}
              href={`${here}?period=${p}`}
              scroll={false}
              aria-current={p === period ? "page" : undefined}
              className={`pill max-sm:px-3 ${p === period ? "pill-on" : ""}`}
            >
              {PERIODS[p]}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
        <div className="col-span-2 md:col-span-1">
          <Stat
            label="Sales"
            value={rupees(now.sales)}
            badge={compare(now.sales, before?.sales)}
            note={now.unpaidOrders ? `${rupees(now.unpaidValue)} not paid yet` : now.orders ? "All paid" : undefined}
          />
        </div>
        <Stat
          label="Orders"
          value={String(now.orders)}
          badge={goal ? (goal.orders >= goal.goal ? { text: "Goal met", tone: "good" } : { text: `Goal ${goal.goal}`, tone: "plain" }) : undefined}
          note={goal ? `${goal.orders} so far this month` : now.averageOrder === null ? undefined : `${rupees(now.averageOrder)} on average`}
        />
        {now.ads.spend > 0 ? (
          <Stat
            label="Ads"
            value={back === null ? rupees(now.ads.spend) : `₹${back}`}
            badge={back === null ? undefined : back >= target ? { text: "On target", tone: "good" } : { text: "Below target", tone: "bad" }}
            note={back === null ? "spent, with no sales in the report" : `back per ₹1, ${rupees(now.ads.spend)} spent`}
          />
        ) : (
          <Stat label="Ads" value="—" note={shop.ads.length ? "None in this period" : "Not added yet"} />
        )}
      </div>

      {now.orders === 0 && range && (
        <p className="card text-sm text-muted">
          No orders are dated in this period.{" "}
          <Link href={`${here}?period=all`} className="text-brand underline">
            See everything
          </Link>
        </p>
      )}

      {chartRange && now.orders > 0 && (
        <section className="card">
          <h2 className="section-title mb-2">Sales over time</h2>
          <SalesChart buckets={salesOverTime(shop.orders, chartRange)} />
        </section>
      )}

      {shop.orders.length > 0 && (
        <section className="card pb-2 sm:pb-3">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className="section-title">Latest orders</h2>
            <Link href={`${base}/orders`} className="text-sm font-medium text-brand underline-offset-4 hover:underline">
              See all
            </Link>
          </div>
          <OrdersTable orders={shop.orders.slice(0, 4)} />
        </section>
      )}

      {now.orders > 0 && (
        <div className="grid gap-3.5 md:grid-cols-2">
          <section className="card">
            <h2 className="section-title mb-3">Where sales come from</h2>
            <Rows rows={now.byChannel.slice(0, 6).map((c) => ({ name: c.name, detail: plural(c.orders, "order"), sales: c.sales }))} />
          </section>
          <section className="card">
            <h2 className="section-title mb-3">Best sellers</h2>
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
          <h2 className="section-title">Ads</h2>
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

function compare(now: number, before: number | undefined) {
  const diff = before === undefined ? null : change(now, before);
  if (diff === null) return undefined;
  if (diff === 0) return { text: "No change", tone: "plain" as const };
  return diff > 0 ? { text: `Up ${diff}%`, tone: "good" as const } : { text: `Down ${-diff}%`, tone: "bad" as const };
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
