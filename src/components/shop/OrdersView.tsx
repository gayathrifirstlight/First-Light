import { rupees } from "@/lib/format";
import type { ShopOrder } from "@/lib/shop/types";

const PAID_LABEL: Record<string, string> = { paid: "Paid", unpaid: "Not paid", partial: "Part paid", unknown: "?" };
const MAX = 500;

/** The order list, newest first. */
export default function OrdersView({ orders }: { orders: ShopOrder[] }) {
  return (
    <div className="space-y-2">
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-subtle text-left text-muted">
            <tr>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Channel</th>
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2">Paid</th>
            </tr>
          </thead>
          <tbody>
            {orders.slice(0, MAX).map((o, i) => (
              <tr
                key={i}
                className={`border-t border-line ${o.status === "cancelled" ? "text-muted line-through" : ""}`}
                title={o.review_notes.length ? `Note: ${o.review_notes.join(" ")}` : undefined}
              >
                <td className="px-3 py-2 whitespace-nowrap">{o.order_date ?? "—"}</td>
                <td className="px-3 py-2">{o.customer_name ?? o.customer_contact ?? "—"}</td>
                <td className="px-3 py-2">{o.channel ?? "—"}</td>
                <td className="px-3 py-2">
                  {o.product}
                  {o.review_notes.length > 0 && <span className="ml-1 text-amber-700">•</span>}
                </td>
                <td className="px-3 py-2 text-right">{rupees(o.total_amount)}</td>
                <td className="px-3 py-2">{PAID_LABEL[o.payment_status] ?? o.payment_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {orders.length > MAX && (
        <p className="text-sm text-muted">
          Showing the newest {MAX} of {orders.length} orders. All of them are counted in your numbers.
        </p>
      )}
    </div>
  );
}
