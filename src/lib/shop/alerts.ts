// Things worth knowing this morning. They're shown on the Today page and in the daily email.

import { rupees } from "../format";
import { addDays, daysBetween, shortDate } from "./dates";
import { inPeriod } from "./enquiries";
import { nextFestival } from "./festivals";
import { adTotals, orderDates } from "./insights";
import { stockLeft } from "./prices";
import type { Shop } from "./types";

export type Alert = { id: string; tone: "good" | "warn" | "info"; title: string; detail: string };

/** ₹ back for every ₹1 spent, until the seller sets their own under Settings. */
export const DEFAULT_AD_TARGET = 2;
const LOW_STOCK = 3;
const SLOW_BELOW = 0.7; // of a usual week
const MIN_USUAL = 4; // a week, or a quiet week says nothing

export function findAlerts(shop: Shop, today: string): Alert[] {
  return [ads(shop, today), slowWeek(shop, today), lowStock(shop), festival(today)].filter((a): a is Alert => a !== null);
}

function ads(shop: Shop, today: string): Alert | null {
  const target = shop.adTarget ?? DEFAULT_AD_TARGET;
  const { spend, reportedSales, returnOnAds } = adTotals(shop.ads, { from: addDays(today, -14), to: addDays(today, -1) });
  if (returnOnAds === null || spend < 500) return null;
  const good = returnOnAds >= target;
  return {
    id: "ads",
    tone: good ? "good" : "warn",
    title: good ? "Your ads are paying back" : "Your ads aren't paying back enough",
    detail:
      `₹${returnOnAds} back for every ₹1 in the last 14 days, against your target of ₹${target}. ` +
      `You spent ${rupees(spend)} and Meta counts ${rupees(reportedSales)} in sales.`,
  };
}

/** Uses the enquiry log once it covers five weeks, and orders until then. */
function slowWeek(shop: Shop, today: string): Alert | null {
  const week = { from: addDays(today, -7), to: addDays(today, -1) };
  const before = { from: addDays(today, -35), to: addDays(today, -8) };
  const firstEnquiry = shop.enquiries.map((e) => e.enquiry_date).sort()[0];
  const useEnquiries = firstEnquiry !== undefined && firstEnquiry <= before.from;
  let now: number;
  let usual: number;
  if (useEnquiries) {
    now = inPeriod(shop.enquiries, week).length;
    usual = inPeriod(shop.enquiries, before).length / 4;
  } else {
    const first = orderDates(shop.orders)?.from;
    if (!first || first > before.from) return null;
    const count = (r: typeof week) =>
      shop.orders.filter((o) => o.status === "active" && o.order_date !== null && o.order_date >= r.from && o.order_date <= r.to).length;
    now = count(week);
    usual = count(before) / 4;
  }
  if (usual < MIN_USUAL || now >= usual * SLOW_BELOW) return null;
  const word = useEnquiries ? "enquiries" : "orders";
  return {
    id: "slow-week",
    tone: "warn",
    title: `A slow week for ${word}`,
    detail: `${now} in the last 7 days, and you usually get about ${Math.round(usual)}. If you haven't missed adding any, a new post or a message to past buyers could help.`,
  };
}

function lowStock(shop: Shop): Alert | null {
  const low = shop.products
    .map((p) => ({ name: p.name, left: stockLeft(shop, p) }))
    .filter((p): p is { name: string; left: number } => p.left !== null && p.left <= LOW_STOCK)
    .sort((a, b) => a.left - b.left);
  if (low.length === 0) return null;
  return {
    id: "low-stock",
    tone: "warn",
    title: low.length === 1 ? `${low[0].name} is running low` : `${low.length} products are running low`,
    detail: `By your stock count and the orders since: ${low.slice(0, 5).map((p) => `${p.name} (${p.left} left)`).join(", ")}${low.length > 5 ? ` and ${low.length - 5} more` : ""}.`,
  };
}

function festival(today: string): Alert | null {
  const next = nextFestival(today);
  if (!next) return null;
  const days = daysBetween(today, next.date);
  return {
    id: "festival",
    tone: "info",
    title: days === 0 ? `Today is ${next.name}` : `${days} ${days === 1 ? "day" : "days"} to ${next.name}`,
    detail:
      days > 21
        ? `It's around ${shortDate(next.date)}. A good time to decide what to feature and check your stock.`
        : days > 7
          ? `It's around ${shortDate(next.date)}. If it matters to your buyers, start posting now and tell them the last date to order.`
          : `It's around ${shortDate(next.date)}. Tell buyers clearly whether an order can still reach them in time.`,
  };
}
