import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import { demand, enquiryStats, inPeriod, lostReasons, lastThirtyDays } from "@/lib/shop/enquiries";
import type { Enquiry, Shop } from "@/lib/shop/types";
import { bandTitle, PictureBand } from "./Picture";
import Stat, { Badge, type Tone } from "./Stat";

const MAX = 100;
const STATUS: Record<Enquiry["status"], [string, Tone]> = { open: ["Still open", "plain"], ordered: ["Ordered", "good"], lost: ["Didn't buy", "bad"] };
const MOST_DOTS = 150;

/** Enquiry numbers and the log. `edit` adds controls to each row; the sample shop leaves it out. */
export default function EnquiriesView({ shop, today, edit }: { shop: Shop; today: string; edit?: (e: Enquiry) => ReactNode }) {
  const { now, before } = lastThirtyDays(today);
  const stats = enquiryStats(shop, now);
  const last = enquiryStats(shop, before);
  const list = inPeriod(shop.enquiries, now);
  const asked = demand(list).slice(0, 8);
  const reasons = lostReasons(list).slice(0, 6);

  return (
    <div className="space-y-6">
      {stats.total > 0 && (
        <PictureBand art="lilac">
          <h2 className={bandTitle}>
            {stats.ordered} of your {stats.total} {stats.total === 1 ? "enquiry" : "enquiries"} became {stats.ordered === 1 ? "an order" : "orders"}
          </h2>
          {stats.total <= MOST_DOTS && (
            <div aria-hidden className="flex flex-wrap gap-1.5 rounded-3xl bg-white/80 p-4">
              {Array.from({ length: stats.total }, (_, i) => (
                <span key={i} className={`size-3 rounded-full ${i < stats.ordered ? "bg-[#d9522a]" : "bg-[#d3c5e3]"}`} />
              ))}
            </div>
          )}
          <p>
            Last 30 days.
            {stats.conversion !== null && ` That's ${stats.conversion}%${last.conversion === null ? "" : `, against ${last.conversion}% in the 30 days before`}.`}
          </p>
        </PictureBand>
      )}
      <section className="space-y-3">
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Stat label="Enquiries" value={String(stats.total)} note={`${last.total} in the 30 days before`} />
          <Stat
            label="Ad cost per enquiry"
            value={rupees(stats.costPerEnquiry)}
            note={stats.costPerEnquiry === null ? adNote(stats.adSpend, "enquiry") : was(last.costPerEnquiry)}
          />
          <Stat
            label="Ad cost per order"
            value={rupees(stats.costPerOrder)}
            note={stats.costPerOrder === null ? adNote(stats.adSpend, "order") : was(last.costPerOrder)}
          />
        </div>
        <p className="text-sm text-muted">Ad costs only count enquiries marked as coming from an ad.</p>
      </section>

      {list.length > 0 && (
        <div className="grid gap-3.5 md:grid-cols-2">
          <section className="card">
            <h2 className="section-title mb-3">What people asked for</h2>
            {asked.length === 0 ? (
              <p className="text-sm text-muted">No products noted yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-normal">Product</th>
                    <th className="py-2 pr-3 text-right font-normal">Asked</th>
                    <th className="py-2 pr-3 text-right font-normal">Ordered</th>
                    <th className="py-2 text-right font-normal">Didn&apos;t buy</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {asked.map((d) => (
                    <tr key={d.product} className="border-t border-line">
                      <td className="py-2 pr-3">{d.product}</td>
                      <td className="py-2 pr-3 text-right">{d.asked}</td>
                      <td className="py-2 pr-3 text-right">{d.ordered}</td>
                      <td className="py-2 text-right">{d.lost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <section className="card">
            <h2 className="section-title mb-3">Why people didn&apos;t buy</h2>
            {reasons.length === 0 ? (
              <p className="text-sm text-muted">Nobody has been marked as lost in this time.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {reasons.map((r, i) => (
                  <li key={r.reason}>
                    <div className="flex justify-between gap-3">
                      <span>{r.reason}</span>
                      <span className="font-medium tabular-nums">{r.count}</span>
                    </div>
                    <div
                      className={`mt-1 h-2.5 rounded-full ${i === 0 ? "bg-linear-to-r from-[#ff9d6a] to-[#e2603f]" : "bg-[#cdb8e8]"}`}
                      style={{ width: `${(r.count / reasons[0].count) * 100}%` }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {shop.enquiries.length > 0 && (
        <section className="space-y-3">
          <h2 className="section-title">Latest enquiries</h2>
          <ul className="card divide-y divide-line p-0 sm:p-0">
            {shop.enquiries.slice(0, MAX).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium">
                    {e.customer_name ?? "No name"}
                    {e.product && <span className="font-normal"> asked about {e.product}</span>}
                  </p>
                  <p className="text-muted">{[shortDate(e.enquiry_date), e.channel].filter(Boolean).join(", ")}</p>
                </div>
                {edit ? edit(e) : (
                  <Badge tone={STATUS[e.status][1]}>
                    {e.status === "lost" && e.lost_reason ? e.lost_reason : STATUS[e.status][0]}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
          {shop.enquiries.length > MAX && (
            <p className="text-sm text-muted">
              Showing the newest {MAX} of {shop.enquiries.length}. All of them are counted.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

const was = (n: number | null) => (n === null ? undefined : `${rupees(n)} before`);
const adNote = (spend: number, what: string) => (spend === 0 ? "No ad spend in this time" : `No ${what} from an ad yet`);
