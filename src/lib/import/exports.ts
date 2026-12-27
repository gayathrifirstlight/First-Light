// Reading the two standard files sellers can download without any app approval:
// Shopify's order export and Meta Ads Manager's report. Their columns are always
// the same, so there's nothing for the seller to match up.

import type { PaymentStatus } from "./types";

export type OrderItem = { product: string; variant: string | null; quantity: number; amount: number };

export type ShopifyOrder = {
  external_id: string;
  order_date: string | null;
  customer_name: string | null;
  customer_contact: string | null;
  product: string | null;
  quantity: number | null;
  discount: number | null;
  total_amount: number | null;
  payment_status: PaymentStatus;
  payment_method: string | null;
  delivery_status: string | null;
  status: "active" | "cancelled";
  review_notes: string[];
  items: OrderItem[];
};

export type AdRow = {
  campaign: string;
  date_start: string;
  date_end: string;
  spend: number;
  impressions: number | null;
  clicks: number | null;
  purchases: number | null;
  purchase_value: number | null;
};

export type ExportFile =
  | { kind: "shopify"; orders: ShopifyOrder[] }
  | { kind: "meta_ads"; rows: AdRow[]; daily: boolean };

/** A problem we can explain to the seller in plain words. */
export class ExportError extends Error {}

/** Recognise a Shopify or Meta Ads export by its columns. Returns null for any other sheet. */
export function readExport(allRows: string[][]): ExportFile | null {
  const [headerRow, ...rows] = allRows;
  if (!headerRow) return null;
  const headers = headerRow.map((h) => h.trim());
  // Shopify repeats "Phone", so keep the first column with each name.
  const index = new Map<string, number>();
  headers.forEach((h, i) => {
    if (!index.has(h.toLowerCase())) index.set(h.toLowerCase(), i);
  });

  if (["name", "financial status", "lineitem name", "created at"].every((h) => index.has(h))) {
    return { kind: "shopify", orders: readShopify(index, rows) };
  }
  if (index.has("campaign name") && headers.some((h) => /^amount spent/i.test(h))) {
    return readMetaAds(index, headers, rows);
  }
  return null;
}

type Getter = (row: string[], name: string) => string;

function getter(index: Map<string, number>): Getter {
  return (row, name) => (row[index.get(name) ?? -1] ?? "").trim();
}

function num(s: string): number | null {
  if (!s) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function readShopify(index: Map<string, number>, rows: string[][]): ShopifyOrder[] {
  const get = getter(index);
  const orders = new Map<string, ShopifyOrder>();

  for (const row of rows) {
    const name = get(row, "name");
    if (!name) continue;

    let order = orders.get(name);
    if (!order) {
      // Only the first row of an order carries its totals; extra products follow on their own rows.
      const currency = get(row, "currency");
      if (currency && currency !== "INR") {
        throw new ExportError(`These orders are in ${currency}. First Light only handles rupees (INR) for now.`);
      }
      const financial = get(row, "financial status").toLowerCase();
      const refunded = num(get(row, "refunded amount")) ?? 0;
      const total = num(get(row, "total"));
      const cancelled = get(row, "cancelled at") !== "" || financial === "voided" || financial === "refunded";
      const notes: string[] = [];
      if (cancelled) notes.push(financial === "refunded" ? "Refunded on Shopify." : "Cancelled on Shopify.");
      else if (refunded > 0) notes.push(`₹${refunded} was refunded, and is taken off the total.`);
      const date = get(row, "created at").match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
      if (!date) notes.push("No order date.");
      order = {
        external_id: name,
        order_date: date,
        customer_name: get(row, "billing name") || get(row, "shipping name") || null,
        customer_contact: get(row, "email") || get(row, "phone") || null,
        product: null,
        quantity: null,
        discount: num(get(row, "discount amount")),
        total_amount: total === null ? null : cancelled ? total : round2(total - refunded),
        payment_status: shopifyPayment(financial),
        payment_method: get(row, "payment method") || null,
        delivery_status: shopifyDelivery(get(row, "fulfillment status")),
        status: cancelled ? "cancelled" : "active",
        review_notes: notes,
        items: [],
      };
      orders.set(name, order);
    }

    const itemName = get(row, "lineitem name");
    if (itemName) {
      const quantity = num(get(row, "lineitem quantity")) ?? 1;
      const price = num(get(row, "lineitem price")) ?? 0;
      const { product, variant } = splitVariant(itemName);
      const discount = num(get(row, "lineitem discount")) ?? 0;
      order.items.push({ product, variant, quantity, amount: round2(quantity * price - discount) });
    }
  }

  for (const o of orders.values()) {
    if (o.items.length === 0) continue;
    o.product = [...new Set(o.items.map((i) => i.product))].join(", ");
    o.quantity = o.items.reduce((s, i) => s + i.quantity, 0);
  }
  return [...orders.values()];
}

/** Shopify writes "Product - Variant". */
function splitVariant(name: string): { product: string; variant: string | null } {
  const at = name.lastIndexOf(" - ");
  return at > 0 ? { product: name.slice(0, at), variant: name.slice(at + 3) } : { product: name, variant: null };
}

function shopifyPayment(s: string): PaymentStatus {
  if (["paid", "partially_refunded", "refunded"].includes(s)) return "paid";
  if (s === "partially_paid") return "partial";
  if (["pending", "authorized", "unpaid", "expired"].includes(s)) return "unpaid";
  return "unknown";
}

function shopifyDelivery(s: string): string | null {
  const l = s.toLowerCase();
  if (l === "fulfilled") return "Sent";
  if (l === "partial") return "Partly sent";
  return l === "" || l === "unfulfilled" ? "Not sent" : s;
}

function readMetaAds(index: Map<string, number>, headers: string[], rows: string[][]): ExportFile {
  const get = getter(index);
  const spendHeader = headers.find((h) => /^amount spent/i.test(h))!;
  const currency = spendHeader.match(/\(([A-Z]{3})\)/)?.[1];
  if (currency && currency !== "INR") {
    throw new ExportError(`This ad report is in ${currency}. First Light only handles rupees (INR) for now.`);
  }
  if (!index.has("day") && !(index.has("reporting starts") && index.has("reporting ends"))) {
    throw new ExportError("This ad report has no dates. In Ads Manager, choose Breakdown → By time → Day, then export again.");
  }

  // Meta exports can be per ad set or per ad, so add rows up to one per campaign per date range.
  const byKey = new Map<string, AdRow>();
  const add = (a: number | null, b: number | null) => (a === null && b === null ? null : (a ?? 0) + (b ?? 0));
  for (const row of rows) {
    const campaign = get(row, "campaign name");
    if (!campaign) continue; // Meta's own totals row
    const date_start = metaDate(get(row, "day") || get(row, "reporting starts"));
    const date_end = metaDate(get(row, "day") || get(row, "reporting ends"));
    if (!date_start || !date_end || date_end < date_start) {
      throw new ExportError("Couldn't read the dates in this ad report. Please export it again as a CSV file.");
    }
    const spend = num(get(row, spendHeader.toLowerCase())) ?? 0;
    const roas = num(get(row, "purchase roas (return on ad spend)"));
    const value = num(get(row, "purchases conversion value")) ?? (roas === null ? null : round2(roas * spend));
    const key = `${campaign}|${date_start}|${date_end}`;
    const cur = byKey.get(key);
    byKey.set(key, {
      campaign,
      date_start,
      date_end,
      spend: round2((cur?.spend ?? 0) + spend),
      impressions: add(cur?.impressions ?? null, num(get(row, "impressions"))),
      clicks: add(cur?.clicks ?? null, num(get(row, "link clicks")) ?? num(get(row, "clicks (all)"))),
      purchases: add(cur?.purchases ?? null, num(get(row, "purchases"))),
      purchase_value: add(cur?.purchase_value ?? null, value),
    });
  }
  const result = [...byKey.values()];
  if (result.length === 0) throw new ExportError("This ad report has no campaigns in it.");
  return { kind: "meta_ads", rows: result, daily: result.every((r) => r.date_start === r.date_end) };
}

function metaDate(s: string): string | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}
