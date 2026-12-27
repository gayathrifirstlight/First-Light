// The sums behind the overview, the weekly action list and the chat.
// Everything is worked out here, from the seller's own rows, so the AI only
// ever explains numbers and never has to calculate them.

import { addDays, daysBetween } from "./dates";
import type { AdSpend, Shop, ShopOrder } from "./types";

export type Range = { from: string; to: string }; // both days included

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Group = { name: string; orders: number; sales: number };

export type Summary = {
  orders: number;
  sales: number;
  averageOrder: number | null;
  unpaidOrders: number;
  /** Full value of unpaid and part-paid orders. Part payments aren't known, so this is the most that's owed. */
  unpaidValue: number;
  /** Active orders with no amount written down, so missing from sales. */
  ordersWithoutAmount: number;
  cancelledOrders: number;
  byChannel: Group[];
  /** Orders = number of orders the product was in. */
  byProduct: (Group & { units: number })[];
  ads: AdTotals;
};

export type AdTotals = {
  spend: number;
  /** Sales Meta says its ads brought in. Null when the export didn't include them. */
  reportedSales: number | null;
  /** reportedSales / spend, what Ads Manager calls ROAS. */
  returnOnAds: number | null;
};

export type CampaignTotals = AdTotals & { campaign: string };

const inRange = (o: ShopOrder, r: Range | null) =>
  r === null || (o.order_date !== null && o.order_date >= r.from && o.order_date <= r.to);

export const isUnpaid = (o: ShopOrder) =>
  o.status === "active" && (o.payment_status === "unpaid" || o.payment_status === "partial");

/** Totals for a date range, or for everything (undated orders included) when range is null. */
export function summarise(shop: Pick<Shop, "orders" | "ads">, range: Range | null): Summary {
  const inside = shop.orders.filter((o) => inRange(o, range));
  const active = inside.filter((o) => o.status === "active");
  const withAmount = active.filter((o) => o.total_amount !== null);
  const sales = round2(withAmount.reduce((s, o) => s + o.total_amount!, 0));
  const unpaid = active.filter(isUnpaid);

  return {
    orders: active.length,
    sales,
    averageOrder: withAmount.length ? Math.round(sales / withAmount.length) : null,
    unpaidOrders: unpaid.length,
    unpaidValue: round2(unpaid.reduce((s, o) => s + (o.total_amount ?? 0), 0)),
    ordersWithoutAmount: active.length - withAmount.length,
    cancelledOrders: inside.length - active.length,
    byChannel: groupByChannel(active),
    byProduct: groupByProduct(active),
    ads: adTotals(shop.ads, range),
  };
}

function groupByChannel(orders: ShopOrder[]): Group[] {
  const map = new Map<string, Group>();
  for (const o of orders) {
    const name = o.channel ?? "Not set";
    const g = map.get(name) ?? { name, orders: 0, sales: 0 };
    g.orders += 1;
    g.sales = round2(g.sales + (o.total_amount ?? 0));
    map.set(name, g);
  }
  return [...map.values()].sort((a, b) => b.sales - a.sales);
}

function groupByProduct(orders: ShopOrder[]): Summary["byProduct"] {
  const map = new Map<string, Summary["byProduct"][number]>();
  for (const o of orders) {
    const lines = o.items?.length
      ? o.items
      : o.product
        ? [{ product: o.product, quantity: o.quantity ?? 1, amount: o.total_amount ?? 0 }]
        : [];
    const counted = new Set<string>();
    for (const line of lines) {
      const key = line.product.trim().toLowerCase();
      const g = map.get(key) ?? { name: line.product.trim(), orders: 0, sales: 0, units: 0 };
      if (!counted.has(key)) g.orders += 1;
      counted.add(key);
      g.units += line.quantity;
      g.sales = round2(g.sales + line.amount);
      map.set(key, g);
    }
  }
  return [...map.values()].sort((a, b) => b.sales - a.sales);
}

/** The part of an ad row that falls in the range. Rows covering many days are split evenly by day. */
function shareInRange(ad: AdSpend, range: Range | null): number {
  if (range === null) return 1;
  const from = ad.date_start > range.from ? ad.date_start : range.from;
  const to = ad.date_end < range.to ? ad.date_end : range.to;
  if (from > to) return 0;
  return (daysBetween(from, to) + 1) / (daysBetween(ad.date_start, ad.date_end) + 1);
}

export function adTotals(ads: AdSpend[], range: Range | null): AdTotals {
  let spend = 0;
  let reported: number | null = null;
  for (const ad of ads) {
    const share = shareInRange(ad, range);
    if (share === 0) continue;
    spend += ad.spend * share;
    if (ad.purchase_value !== null) reported = (reported ?? 0) + ad.purchase_value * share;
  }
  return {
    spend: round2(spend),
    reportedSales: reported === null ? null : round2(reported),
    returnOnAds: reported === null || spend === 0 ? null : round2(reported / spend),
  };
}

export function campaigns(ads: AdSpend[], range: Range | null): CampaignTotals[] {
  const byName = new Map<string, AdSpend[]>();
  for (const ad of ads) byName.set(ad.campaign, [...(byName.get(ad.campaign) ?? []), ad]);
  return [...byName.entries()]
    .map(([campaign, rows]) => ({ campaign, ...adTotals(rows, range) }))
    .filter((c) => c.spend > 0)
    .sort((a, b) => b.spend - a.spend);
}

/** The same number of days, just before the range. */
export function periodBefore(range: Range): Range {
  const length = daysBetween(range.from, range.to) + 1;
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}

/** Percentage change, or null when there was nothing to compare with. */
export function change(now: number, before: number): number | null {
  return before === 0 ? null : Math.round(((now - before) / before) * 100);
}

export type Bucket = { from: string; to: string; sales: number; orders: number };

/** Sales over time: one bar a day for up to 31 days, otherwise one a week. */
export function salesOverTime(orders: ShopOrder[], range: Range): Bucket[] {
  const days = daysBetween(range.from, range.to) + 1;
  const step = days <= 31 ? 1 : 7;
  const buckets: Bucket[] = [];
  // Count back from the last day, so the newest bar is always a full one.
  for (let to = range.to; to >= range.from; to = addDays(to, -step)) {
    const from = addDays(to, -(step - 1));
    buckets.unshift({ from: from < range.from ? range.from : from, to, sales: 0, orders: 0 });
  }
  for (const o of orders) {
    if (o.status !== "active" || !inRange(o, range)) continue;
    const b = buckets[buckets.length - 1 - Math.floor(daysBetween(o.order_date!, range.to) / step)];
    b.sales = round2(b.sales + (o.total_amount ?? 0));
    b.orders += 1;
  }
  return buckets;
}

/** The dates the seller's orders cover. */
export function orderDates(orders: ShopOrder[]): Range | null {
  const dates = orders.map((o) => o.order_date).filter((d): d is string => d !== null).sort();
  return dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null;
}
