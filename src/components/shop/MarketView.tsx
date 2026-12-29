import Link from "next/link";
import { rupees } from "@/lib/format";
import { daysBetween, shortDate } from "@/lib/shop/dates";
import { upcomingFestivals } from "@/lib/shop/festivals";
import { DEMAND_DAYS, gaps, recentDemand, tracker } from "@/lib/shop/market";
import type { Shop } from "@/lib/shop/types";
import { ARTS } from "./Picture";

const cell = "py-2 pr-3";

/** Demand, gaps, competitors and festivals, all from what the seller has noted. */
export default function MarketView({ shop, today, base }: { shop: Shop; today: string; base: "" | "/demo" }) {
  const wanted = recentDemand(shop, today).slice(0, 8);
  const most = wanted[0]?.asked ?? 1;
  const missing = gaps(shop, today).slice(0, 5);
  const rivals = tracker(shop).slice(0, 50);

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-3.5 md:grid-cols-2">
        <section className="card">
          <h2 className="section-title">What people want</h2>
          <p className="mb-3 text-sm text-muted">From your enquiries in the last {DEMAND_DAYS} days.</p>
          {wanted.length === 0 ? (
            <p className="text-sm">
              Log enquiries with a product name on the <Link href={`${base}/enquiries`} className="text-brand underline">Enquiries page</Link>, and
              demand shows up here.
            </p>
          ) : (
            <ul className="space-y-3 text-sm">
              {wanted.map((d) => (
                <li key={d.product} title={`${d.asked} asked, ${d.ordered} ordered`}>
                  <div className="flex justify-between gap-3">
                    <span>{d.product}</span>
                    <span className="text-muted">
                      {d.asked} asked, {d.ordered} ordered
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-full bg-linear-to-r from-[#ffb98f] to-[#e2714f]" style={{ width: `${Math.max(3, (d.asked / most) * 100)}%` }} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">Gaps you could fill</h2>
          <p className="mb-3 text-sm text-muted">Asked for often, but not in your product list, or with few competitors noted.</p>
          {missing.length === 0 ? (
            <p className="text-sm">No clear gap yet. It needs a few enquiries for the same product.</p>
          ) : (
            <ul className="space-y-4 text-sm">
              {missing.map((g, i) => (
                <li key={g.product}>
                  <div className="picture flex h-32 items-end p-3" style={{ backgroundImage: `url(/art/${ARTS[(i + 2) % ARTS.length]}.webp)` }}>
                    <p className="rounded-2xl bg-white/92 px-4 py-2 text-base font-medium">
                      <span className="text-2xl tracking-tight">{g.asked}</span> asked for {g.product}
                    </p>
                  </div>
                  <p className="mt-2 text-muted">
                    {g.listed
                        ? `You've noted only ${g.rivals} ${g.rivals === 1 ? "competitor" : "competitors"}. Check a few more to be sure.`
                      : `It isn't in your product list. Worth adding, or making more of?`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="section-title">Competitor tracker</h2>
        <p className="mb-3 text-sm text-muted">
          Prices {base ? "are made up in this sample shop. In your own, you note them" : "you've noted"} on the{" "}
          <Link href={`${base}/prices`} className="text-brand underline">
            Prices page
          </Link>
          , with the date you checked.
        </p>
        {rivals.length === 0 ? (
          <p className="text-sm">Nothing noted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className={`${cell} font-normal`}>Product</th>
                  <th className={`${cell} font-normal`}>Competitor</th>
                  <th className={`${cell} font-normal`}>Price</th>
                  <th className={`${cell} font-normal`}>What they say</th>
                  <th className="py-2 font-normal">Checked</th>
                </tr>
              </thead>
              <tbody>
                {rivals.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className={cell}>{c.product}</td>
                    <td className={cell}>{c.competitor}</td>
                    <td className={`${cell} whitespace-nowrap`}>
                      {rupees(c.price)}
                      {c.before !== null && (
                        <span className="text-muted">
                          {" "}
                          {c.price < c.before ? "▼" : "▲"} was {rupees(c.before)}
                        </span>
                      )}
                    </td>
                    <td className={cell}>{c.claim ?? "—"}</td>
                    <td className="py-2 whitespace-nowrap">{shortDate(c.checked_on)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="section-title">Festival calendar</h2>
        <p className="mb-3 text-sm text-muted">Some dates move by a day between states or with the moon.</p>
        <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {upcomingFestivals(today, 10).map((f) => (
            <li key={f.date} className="flex justify-between gap-3 border-b border-line pb-2">
              <span>{f.name}</span>
              <span className="whitespace-nowrap text-muted">
                {shortDate(f.date)}, in {daysBetween(today, f.date)} days
              </span>
            </li>
          ))}
        </ul>
        <Link href={`${base}/growth`} className="mt-3 inline-block text-sm text-brand underline">
          Plan for the next ones
        </Link>
      </section>

      <p className="text-sm text-muted">
        Want to know what&apos;s trending beyond your own shop?{" "}
        {base ? "With your own account, Ask searches the web for you." : <Link href="/ask" className="text-brand underline">Ask, and Claude searches the web.</Link>}
      </p>
    </div>
  );
}
