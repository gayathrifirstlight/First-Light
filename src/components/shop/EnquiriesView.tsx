import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import { demand, enquiryStats, inPeriod, lostReasons, monthToDate } from "@/lib/shop/enquiries";
import type { Enquiry, Shop } from "@/lib/shop/types";
import Stat from "./Stat";

const MAX = 100;
const STATUS = { open: "Still open", ordered: "Ordered", lost: "Didn't buy" } as const;

/** Enquiry numbers and the log. `edit` adds controls to each row; the sample shop leaves it out. */
export default function EnquiriesView({ shop, today, edit }: { shop: Shop; today: string; edit?: (e: Enquiry) => ReactNode }) {
  const { now, before } = monthToDate(today);
  const stats = enquiryStats(shop, now);
  const last = enquiryStats(shop, before);
  const list = inPeriod(shop.enquiries, now);
  const asked = demand(list).slice(0, 8);
  const reasons = lostReasons(list).slice(0, 6);
  const lastDays = `${shortDate(before.from)} to ${shortDate(before.to)}`;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">This month so far</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Enquiries" value={String(stats.total)} note={`${last.total} from ${lastDays}`} />
          <Stat
            label="Became orders"
            value={stats.conversion === null ? "—" : `${stats.conversion}%`}
            note={`${stats.ordered} ordered${last.conversion === null ? "" : `, ${last.conversion}% last month`}`}
          />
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
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">What people asked for</h2>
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
            <h2 className="mb-3 text-lg font-semibold">Why people didn&apos;t buy</h2>
            {reasons.length === 0 ? (
              <p className="text-sm text-muted">Nobody has been marked as lost this month.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody className="tabular-nums">
                  {reasons.map((r) => (
                    <tr key={r.reason} className="border-t border-line first:border-0">
                      <td className="py-2 pr-3">{r.reason}</td>
                      <td className="py-2 text-right font-medium">{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}

      {shop.enquiries.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Latest enquiries</h2>
          <ul className="card divide-y divide-line p-0">
            {shop.enquiries.slice(0, MAX).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">
                    {e.customer_name ?? "No name"}
                    {e.product && <span className="font-normal"> asked about {e.product}</span>}
                  </p>
                  <p className="text-muted">{[shortDate(e.enquiry_date), e.channel].filter(Boolean).join(" · ")}</p>
                </div>
                {edit ? edit(e) : (
                  <p className="text-muted">
                    {STATUS[e.status]}
                    {e.status === "lost" && e.lost_reason ? `: ${e.lost_reason.toLowerCase()}` : ""}
                  </p>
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

const was = (n: number | null) => (n === null ? undefined : `${rupees(n)} last month`);
const adNote = (spend: number, what: string) => (spend === 0 ? "No ad spend this month" : `No ${what} from an ad yet`);
