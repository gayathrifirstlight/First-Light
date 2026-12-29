// The daily update: how yesterday went and one thing to do today. Worked out by
// plain rules from the seller's own rows, so it's free to send to everyone.

import { rupees } from "../format";
import { findAlerts, type Alert } from "./alerts";
import { findActions, type Action, type ActionStatus, type Brief } from "./brief";
import { addDays, daysBetween, mondayOf, shortDate } from "./dates";
import { adTotals, isUnpaid, orderDates, summarise } from "./insights";
import type { Shop } from "./types";

export type DailyUpdate = {
  /** Also the email's subject. */
  title: string;
  headline: string;
  details: string[];
  alerts: Alert[];
  action: Action | null;
};

/** The saved weekly list, so the daily update never repeats something the seller has dealt with. */
export type SavedWeek = { source: string; content: Brief; action_status: Record<string, ActionStatus> };

/** After this many days without a new order the update pauses, instead of saying "no orders" every morning. */
export const PAUSE_AFTER_DAYS = 7;
const USUAL_DAYS = 28;

export function dailyUpdate(shop: Shop, today: string, week: SavedWeek | null): DailyUpdate {
  const yesterday = addDays(today, -1);
  const day = summarise(shop, { from: yesterday, to: yesterday });
  const action = actionForToday(shop, today, week);
  const details: string[] = [];

  let title: string;
  let headline: string;
  if (day.orders > 0) {
    title = `Yesterday: ${rupees(day.sales)} from ${plural(day.orders, "order")}`;
    headline = `You sold ${rupees(day.sales)} across ${plural(day.orders, "order")}${versusUsual(shop, yesterday, day.sales)}.`;
    if (day.ordersWithoutAmount > 0) {
      details.push(`${plural(day.ordersWithoutAmount, "order")} had no amount written down, so the real total is higher.`);
    }
    const channels = day.byChannel.filter((c) => c.name !== "Not set");
    if (channels.length > 0) details.push(`Where they came from: ${channels.map((c) => `${c.name} (${c.orders})`).join(", ")}.`);
    if (day.byProduct[0]) details.push(`Best seller: ${day.byProduct[0].name}, ${rupees(day.byProduct[0].sales)}.`);
    if (day.unpaidOrders > 0) {
      const names = shop.orders.filter((o) => o.order_date === yesterday && isUnpaid(o)).map((o) => o.customer_name).filter(Boolean);
      details.push(
        `Still to be paid: ${plural(day.unpaidOrders, "order")}, up to ${rupees(day.unpaidValue)}` +
          `${names.length ? ` (${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""})` : ""}.`,
      );
    }
  } else {
    title = "Yesterday: no orders";
    headline = "No orders are dated yesterday.";
    const last = lastOrderDate(shop, today);
    if (last && daysBetween(last, today) >= 3) {
      details.push(`Your latest order is from ${shortDate(last)}. If you've had more since, add your newest file so this stays right.`);
    }
  }

  // Only day-by-day ad reports can say what was spent yesterday.
  const ads = adTotals(shop.ads.filter((a) => a.date_start === yesterday && a.date_end === yesterday), null);
  if (ads.spend > 0) {
    details.push(
      `Ads cost ${rupees(ads.spend)}` +
        (ads.returnOnAds === null ? "." : `, and Meta counts ${rupees(ads.reportedSales)} in sales from them (${ads.returnOnAds}x).`),
    );
  }

  const month = summarise(shop, { from: `${yesterday.slice(0, 8)}01`, to: yesterday });
  if (month.orders > day.orders) {
    const name = new Date(`${yesterday}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
    details.push(`${name} so far: ${rupees(month.sales)} from ${plural(month.orders, "order")}.`);
  }

  return { title, headline, details, alerts: findAlerts(shop, today), action };
}

/** Whether there's anything to say this morning. */
export function hasDailyUpdate(shop: Shop, today: string): boolean {
  const last = lastOrderDate(shop, today);
  return last !== null && daysBetween(last, today) <= PAUSE_AFTER_DAYS;
}

/** One open suggestion a day. Monday starts with the most useful, and the rest take turns. */
function actionForToday(shop: Shop, today: string, week: SavedWeek | null): Action | null {
  const list = week?.source === "ai" ? week.content.actions : findActions(shop, today).slice(0, 3);
  const open = list.filter((a) => !week?.action_status[a.id]);
  return open.length ? open[daysBetween(mondayOf(today), today) % open.length] : null;
}

/** Compared with the average day over the four weeks before, once there are at least two weeks to go on. */
function versusUsual(shop: Shop, yesterday: string, sales: number): string {
  const first = orderDates(shop.orders)?.from;
  if (!first) return "";
  const days = Math.min(USUAL_DAYS, daysBetween(first, yesterday));
  if (days < 14) return "";
  const usual = summarise(shop, { from: addDays(yesterday, -days), to: addDays(yesterday, -1) }).sales / days;
  if (usual === 0) return "";
  const ratio = sales / usual;
  const word = ratio >= 1.2 ? "more than" : ratio <= 0.8 ? "less than" : "about the same as";
  return `, ${word} your usual ${rupees(usual)} a day`;
}

/** Ignores dates in the future, which are usually typing mistakes or delivery dates. */
function lastOrderDate(shop: Shop, today: string): string | null {
  return orderDates(shop.orders.filter((o) => o.status === "active" && o.order_date !== null && o.order_date <= today))?.to ?? null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
