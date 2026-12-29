import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import type { ShopOrder } from "@/lib/shop/types";
import { Badge, type Tone } from "./Stat";

const PAID: Record<string, [string, Tone]> = {
  paid: ["Paid", "good"],
  unpaid: ["Not paid", "bad"],
  partial: ["Part paid", "bad"],
  unknown: ["Not sure", "plain"],
};

/** Orders as a table, or as short cards on a phone. */
export default function OrdersTable({ orders }: { orders: ShopOrder[] }) {
  const thisYear = orders[0]?.order_date?.slice(0, 4); // the newest comes first
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-muted max-sm:sr-only">
        <tr>
          <th className="py-2 pr-3 font-normal">Date</th>
          <th className="py-2 pr-3 font-normal">Customer</th>
          <th className="py-2 pr-3 font-normal">From</th>
          <th className="py-2 pr-3 font-normal">Product</th>
          <th className="py-2 pr-3 text-right font-normal">Total</th>
          <th className="py-2 text-right font-normal">Payment</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o, i) => {
          const [paid, tone] = PAID[o.payment_status] ?? [o.payment_status, "plain" as const];
          const note = o.review_notes.length ? `Note: ${o.review_notes.join(" ")}` : undefined;
          return (
            <tr
              key={i}
              title={note}
              className={`border-t border-line max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-0.5 max-sm:py-3 sm:[&>td]:py-2.5 ${o.status === "cancelled" ? "text-muted line-through" : ""}`}
            >
              <td className="pr-3 whitespace-nowrap text-muted max-sm:order-5">
                {o.order_date
                  ? `${shortDate(o.order_date)}${o.order_date.startsWith(thisYear ?? "") ? "" : ` ${o.order_date.slice(0, 4)}`}`
                  : "No date"}
              </td>
              <td className="pr-3 font-medium max-sm:order-1">{o.customer_name ?? o.customer_contact ?? "No name"}</td>
              <td className="pr-3 max-sm:order-6 max-sm:pr-0 max-sm:text-right max-sm:text-muted">{o.channel ?? "—"}</td>
              <td className="pr-3 max-sm:order-3">
                {o.product ?? "—"}
                {note && (
                  <span className="ml-1 text-amber-700">
                    <span aria-hidden>•</span>
                    <span className="sr-only">{note}</span>
                  </span>
                )}
              </td>
              <td className="pr-3 text-right tabular-nums max-sm:order-2 max-sm:pr-0 max-sm:font-medium">{rupees(o.total_amount)}</td>
              <td className="text-right max-sm:order-4">
                <Badge tone={tone}>{paid}</Badge>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
