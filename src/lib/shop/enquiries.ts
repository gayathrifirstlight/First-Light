// The sums behind the Enquiries page: who asked, who bought, and what it cost to get them.

import { addDays } from "./dates";
import { adTotals, type Range } from "./insights";
import type { Enquiry, Shop } from "./types";

export type EnquiryStats = {
  total: number;
  ordered: number;
  lost: number;
  open: number;
  /** Percent of all enquiries that became an order. */
  conversion: number | null;
  adSpend: number;
  /** Ad spend divided by the enquiries (and orders) marked as coming from an ad. */
  costPerEnquiry: number | null;
  costPerOrder: number | null;
};

export const inPeriod = (list: Enquiry[], r: Range) => list.filter((e) => e.enquiry_date >= r.from && e.enquiry_date <= r.to);

export function enquiryStats(shop: Pick<Shop, "enquiries" | "ads">, range: Range): EnquiryStats {
  const list = inPeriod(shop.enquiries, range);
  const count = (status: Enquiry["status"], from = list) => from.filter((e) => e.status === status).length;
  const fromAds = list.filter((e) => e.channel === "Ad");
  const spend = adTotals(shop.ads, range).spend;
  const per = (n: number) => (spend > 0 && n > 0 ? Math.round(spend / n) : null);
  return {
    total: list.length,
    ordered: count("ordered"),
    lost: count("lost"),
    open: count("open"),
    conversion: list.length ? Math.round((count("ordered") / list.length) * 100) : null,
    adSpend: spend,
    costPerEnquiry: per(fromAds.length),
    costPerOrder: per(count("ordered", fromAds)),
  };
}

/** This month so far, and the same days of last month, so the two can be compared fairly. */
export function monthToDate(today: string): { now: Range; before: Range } {
  const now = { from: `${today.slice(0, 8)}01`, to: today };
  const lastDay = addDays(now.from, -1);
  const sameDay = `${lastDay.slice(0, 8)}${today.slice(8)}`;
  return { now, before: { from: `${lastDay.slice(0, 8)}01`, to: sameDay < lastDay ? sameDay : lastDay } };
}

export type Demand = { product: string; asked: number; ordered: number; lost: number };

/** What people asked for, most wanted first. */
export function demand(list: Enquiry[]): Demand[] {
  const map = new Map<string, Demand>();
  for (const e of list) {
    const name = e.product?.trim();
    if (!name) continue;
    const d = map.get(name.toLowerCase()) ?? { product: name, asked: 0, ordered: 0, lost: 0 };
    d.asked += 1;
    if (e.status === "ordered") d.ordered += 1;
    if (e.status === "lost") d.lost += 1;
    map.set(name.toLowerCase(), d);
  }
  return [...map.values()].sort((a, b) => b.asked - a.asked);
}

/** Why enquiries were lost, most common first. */
export function lostReasons(list: Enquiry[]): { reason: string; count: number }[] {
  const map = new Map<string, { reason: string; count: number }>();
  for (const e of list) {
    if (e.status !== "lost") continue;
    const reason = e.lost_reason?.trim() || "No reason noted";
    const r = map.get(reason.toLowerCase()) ?? { reason, count: 0 };
    r.count += 1;
    map.set(reason.toLowerCase(), r);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
