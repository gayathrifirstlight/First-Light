// What a visitor changes in the sample shop. It's kept in a cookie in their own browser,
// so nobody else sees it and there's nothing to store. The sample shop moves with the
// date, so changes last until the end of the day.

import { z } from "zod";
import type { Shop, ShopOrder } from "../shop/types";

export const EDITS_COOKIE = "sample-shop";
const MAX_COOKIE = 3800; // browsers drop cookies over about 4,000 characters

const id = z.string().max(60);
const words = z.string().max(100).nullable();
const amount = z.number().nullable();
const status = z.enum(["open", "ordered", "lost"]);

/** An imported order: date, customer, contact, channel, product, quantity, total, payment, delivery, cancelled. */
const Order = z.tuple([
  z.iso.date().nullable(), words, words, words, words, amount, amount,
  z.enum(["paid", "unpaid", "partial", "unknown"]), words, z.boolean(),
]);

const Edits = z.object({
  day: z.string(),
  goal: z.number().nullable().optional(),
  actions: z.record(id, z.enum(["done", "dismissed"])).default({}),
  enquiries: z.array(z.object({ id, enquiry_date: z.iso.date(), customer_name: words, channel: words, product: words })).default([]),
  outcomes: z.record(id, z.tuple([status, words])).default({}),
  products: z
    .array(
      z.object({
        id, name: z.string().max(100), price: amount, making_cost: amount, packaging_cost: z.number(), shipping_cost: z.number(),
        other_cost: z.number(), stock: amount, stock_on: z.iso.date().nullable(),
      }),
    )
    .default([]),
  prices: z
    .array(z.object({ product: id, id, competitor: z.string().max(100), price: z.number(), checked_on: z.iso.date(), claim: words }))
    .default([]),
  orders: z.array(Order).default([]),
  removed: z.array(id).default([]),
});
export type Edits = z.infer<typeof Edits>;
export type ImportedOrder = z.infer<typeof Order>;

/** The visitor's changes from today, or none. */
export function readEdits(cookie: string | undefined, today: string): Edits {
  try {
    const edits = Edits.parse(JSON.parse(Buffer.from(cookie ?? "", "base64url").toString()));
    if (edits.day === today) return edits;
  } catch {
    // No changes yet, or a cookie that isn't ours.
  }
  return Edits.parse({ day: today });
}

/** The cookie's text, or null when something doesn't fit: a wrong value, or too much for a browser to keep. */
export function writeEdits(edits: Edits): string | null {
  const checked = Edits.safeParse(edits);
  const text = checked.success ? Buffer.from(JSON.stringify(checked.data)).toString("base64url") : null;
  return text && text.length <= MAX_COOKIE ? text : null;
}

export function applyEdits(shop: Shop, e: Edits): Shop {
  const removed = new Set(e.removed);
  const kept = (x: { id: string }) => !removed.has(x.id);
  const newestFirst = (a: string | null, b: string | null) => (b ?? "").localeCompare(a ?? "");

  const added = e.enquiries.map((q) => ({ ...q, status: "open" as const, lost_reason: null }));
  const changed = new Map(e.products.map((p) => [p.id, p]));
  const products = [
    ...shop.products.map((p) => ({ ...p, ...changed.get(p.id) })),
    ...e.products.filter((p) => !shop.products.some((s) => s.id === p.id)).map((p) => ({ ...p, competitors: [] })),
  ];
  return {
    ...shop,
    orderGoal: e.goal === undefined ? shop.orderGoal : e.goal,
    orders: [...e.orders.map(toOrder), ...shop.orders].sort((a, b) => newestFirst(a.order_date, b.order_date)),
    enquiries: [...added, ...shop.enquiries]
      .filter(kept)
      .map((q) => (e.outcomes[q.id] ? { ...q, status: e.outcomes[q.id][0], lost_reason: e.outcomes[q.id][1] } : q))
      .sort((a, b) => newestFirst(a.enquiry_date, b.enquiry_date)),
    products: products
      .filter(kept)
      .map((p) => ({
        ...p,
        competitors: [...p.competitors, ...e.prices.filter((c) => c.product === p.id).map((c) => ({ id: c.id, competitor: c.competitor, price: c.price, checked_on: c.checked_on, claim: c.claim }))].filter(kept),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

function toOrder([order_date, customer_name, customer_contact, channel, product, quantity, total_amount, payment_status, delivery_status, cancelled]: ImportedOrder): ShopOrder {
  return {
    order_date, customer_name, customer_contact, channel, product, items: null, quantity, total_amount, payment_status, delivery_status,
    status: cancelled ? "cancelled" : "active",
    review_notes: [],
  };
}
