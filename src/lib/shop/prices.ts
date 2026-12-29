// Price check and margins, from what the seller typed in.

import { daysBetween } from "./dates";
import type { CompetitorPrice, Product, Shop } from "./types";

/** Within this many percent of the middle competitor price counts as fair. */
export const FAIR_WITHIN = 15;
const OLD_AFTER_DAYS = 30;

export type Verdict = "under" | "fair" | "over";
export type PriceCheck = {
  /** The middle competitor price. */
  middle: number | null;
  lowest: number | null;
  highest: number | null;
  /** How far the seller's price is from the middle, in percent. */
  gap: number | null;
  /** Needs at least two competitors, because one could be the odd one out. */
  verdict: Verdict | null;
  competitors: number;
  old: boolean;
};

/** The newest price from each competitor. */
export function newestPrices(list: CompetitorPrice[]): CompetitorPrice[] {
  const map = new Map<string, CompetitorPrice>();
  for (const c of list) {
    const key = c.competitor.trim().toLowerCase();
    const seen = map.get(key);
    if (!seen || c.checked_on > seen.checked_on) map.set(key, c);
  }
  return [...map.values()].sort((a, b) => a.price - b.price);
}

export function checkPrice(product: Product, today: string): PriceCheck {
  const newest = newestPrices(product.competitors);
  const n = newest.length;
  if (n === 0) return { middle: null, lowest: null, highest: null, gap: null, verdict: null, competitors: 0, old: false };
  const mid = Math.floor(n / 2);
  const middle = n % 2 ? newest[mid].price : (newest[mid - 1].price + newest[mid].price) / 2;
  const gap = product.price && middle > 0 ? Math.round(((product.price - middle) / middle) * 100) : null;
  return {
    middle,
    lowest: newest[0].price,
    highest: newest[n - 1].price,
    gap,
    verdict: gap === null || n < 2 ? null : gap > FAIR_WITHIN ? "over" : gap < -FAIR_WITHIN ? "under" : "fair",
    competitors: n,
    old: newest.some((c) => daysBetween(c.checked_on, today) > OLD_AFTER_DAYS),
  };
}

export type Costs = { making: number; packaging: number; shipping: number; other: number };
export type Margin = { cost: number; profit: number; percent: number };

export const totalCost = (c: Costs) => c.making + c.packaging + c.shipping + c.other;

export function margin(price: number, costs: Costs): Margin | null {
  if (!(price > 0)) return null;
  const cost = totalCost(costs);
  return { cost, profit: price - cost, percent: Math.round(((price - cost) / price) * 100) };
}

/** The price that leaves the wanted margin, rounded up to the rupee. */
export function priceFor(costs: Costs, percent: number): number | null {
  if (!(percent >= 0 && percent < 100)) return null;
  return Math.ceil(Math.round((totalCost(costs) / (1 - percent / 100)) * 100) / 100);
}

/** Null until the seller has filled in what it costs to make. */
export function productMargin(p: Product): Margin | null {
  if (p.price === null || p.making_cost === null) return null;
  return margin(p.price, { making: p.making_cost, packaging: p.packaging_cost, shipping: p.shipping_cost, other: p.other_cost });
}

/** The stock the seller typed in, minus what's been ordered since that day. Null when it isn't tracked. */
export function stockLeft(shop: Pick<Shop, "orders">, p: Product): number | null {
  if (p.stock === null || p.stock_on === null) return null;
  const name = p.name.trim().toLowerCase();
  let sold = 0;
  for (const o of shop.orders) {
    if (o.status !== "active" || !o.order_date || o.order_date <= p.stock_on) continue;
    const lines = o.items?.length ? o.items : o.product ? [{ product: o.product, quantity: o.quantity ?? 1 }] : [];
    for (const l of lines) if (l.product.trim().toLowerCase() === name) sold += l.quantity;
  }
  return Math.max(0, p.stock - sold);
}
