import type { Shop } from "./types";

export type RepeatCustomer = { name: string; count: number; total: number; last: string };

/** People who've ordered twice or more, most orders first. */
export function repeatCustomers(shop: Pick<Shop, "orders">): RepeatCustomer[] {
  const seen = new Map<string, RepeatCustomer>();
  for (const o of shop.orders) {
    const key = (o.customer_contact ?? o.customer_name)?.trim().toLowerCase();
    if (!key || !o.order_date || o.status !== "active") continue;
    const c = seen.get(key) ?? { name: o.customer_name ?? o.customer_contact!, count: 0, total: 0, last: "" };
    c.count += 1;
    c.total += o.total_amount ?? 0;
    if (o.order_date > c.last) c.last = o.order_date;
    seen.set(key, c);
  }
  return [...seen.values()].filter((c) => c.count >= 2).sort((a, b) => b.count - a.count || b.total - a.total);
}
