// The weekly action list: what changed last week and up to three things to do.
// These plain rules always work. When a Claude key is set, src/lib/ai/brief.ts
// writes a richer version from the same facts.

import { rupees } from "../format";
import { addDays, daysBetween, mondayOf, shortDate } from "./dates";
import { campaigns, change, isUnpaid, summarise, type Range } from "./insights";
import * as messages from "./messages";
import { repeatCustomers } from "./customers";
import type { Shop } from "./types";

export type Action = {
  id: string;
  title: string;
  /** The numbers behind it. */
  why: string;
  how: string;
  /** The money involved, always worked out here and never by the AI. */
  stake?: { amount: number; label: string };
  /** A WhatsApp message the seller can copy, change and send themselves. */
  message?: string;
};

export type Brief = { headline: string; changes: string[]; actions: Action[] };

export type ActionStatus = "done" | "dismissed";

/** Last full week, Monday to Sunday. */
export function lastWeek(today: string): Range {
  const monday = mondayOf(today);
  return { from: addDays(monday, -7), to: addDays(monday, -1) };
}

const names = (list: (string | null)[], max = 3) => {
  const known = [...new Set(list.filter((n): n is string => !!n))];
  if (known.length === 0) return "";
  const more = known.length - max;
  return ` (${known.slice(0, max).join(", ")}${more > 0 ? ` and ${more} more` : ""})`;
};

export function briefFromRules(shop: Shop, today: string): Brief {
  const week = lastWeek(today);
  const before = { from: addDays(week.from, -7), to: addDays(week.from, -1) };
  const now = summarise(shop, week);
  const prev = summarise(shop, before);

  const salesChange = change(now.sales, prev.sales);
  const headline =
    now.orders === 0
      ? `No orders are dated last week (${shortDate(week.from)} to ${shortDate(week.to)}).`
      : `Last week you sold ${rupees(now.sales)} across ${now.orders} ${now.orders === 1 ? "order" : "orders"}` +
        (salesChange === null ? "." : salesChange === 0 ? ", the same as the week before." : `, ${Math.abs(salesChange)}% ${salesChange > 0 ? "up on" : "down from"} the week before.`);

  const changes: string[] = [];
  const channelMoves = now.byChannel
    .map((c) => ({ name: c.name, diff: c.sales - (prev.byChannel.find((p) => p.name === c.name)?.sales ?? 0) }))
    .concat(prev.byChannel.filter((p) => !now.byChannel.some((c) => c.name === p.name)).map((p) => ({ name: p.name, diff: -p.sales })))
    .filter((c) => c.name !== "Not set" && c.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  if (prev.orders > 0 && channelMoves[0]) {
    const c = channelMoves[0];
    changes.push(`${c.name} moved the most: ${rupees(Math.abs(c.diff))} ${c.diff > 0 ? "more" : "less"} than the week before.`);
  }
  if (now.byProduct[0]) changes.push(`Best seller: ${now.byProduct[0].name}, ${rupees(now.byProduct[0].sales)}.`);
  if (now.ads.spend > 0) {
    changes.push(
      `You spent ${rupees(now.ads.spend)} on ads` +
        (now.ads.returnOnAds === null ? "." : `, and Meta counts ${rupees(now.ads.reportedSales)} in sales from them (${now.ads.returnOnAds}x).`),
    );
  }

  return { headline, changes, actions: findActions(shop, today).slice(0, 3) };
}

/** The week's suggestions the seller hasn't dealt with yet, from the saved list if Claude wrote one. */
export function actionsLeft(
  shop: Shop,
  today: string,
  week: { source: string; content: Brief; action_status: Record<string, ActionStatus> } | null,
): Action[] {
  const { actions } = week?.source === "ai" ? week.content : briefFromRules(shop, today);
  return actions.filter((a) => !week?.action_status?.[a.id]);
}

/** Everything worth doing, most useful first. */
export function findActions(shop: Shop, today: string): Action[] {
  const actions: Action[] = [];
  const active = shop.orders.filter((o) => o.status === "active");

  const overdue = active.filter((o) => isUnpaid(o) && o.order_date && daysBetween(o.order_date, today) >= 3);
  if (overdue.length > 0) {
    const value = overdue.reduce((s, o) => s + (o.total_amount ?? 0), 0);
    const first = [...overdue].sort((a, b) => a.order_date!.localeCompare(b.order_date!))[0];
    const oldest = first.order_date!;
    actions.push({
      id: "unpaid",
      title: `Follow up on ${overdue.length} unpaid ${overdue.length === 1 ? "order" : "orders"}`,
      why: `Up to ${rupees(value)} is still to come in${names(overdue.map((o) => o.customer_name))}. The oldest is from ${shortDate(oldest)}.`,
      how: "Send a short, friendly reminder with your payment link, oldest order first.",
      stake: { amount: value, label: "still to come in" },
      message: messages.payment(first),
    });
  }

  const recentAds = campaigns(shop.ads, { from: addDays(today, -14), to: addDays(today, -1) }).filter(
    (c) => c.spend >= 500 && c.returnOnAds !== null,
  );
  const worst = [...recentAds].sort((a, b) => a.returnOnAds! - b.returnOnAds!)[0];
  const best = [...recentAds].sort((a, b) => b.returnOnAds! - a.returnOnAds!)[0];
  if (worst && worst.returnOnAds! < 1.5) {
    const better = best !== worst && best.returnOnAds! >= 2 ? best : null;
    actions.push({
      id: "weak-ad",
      title: `Check the "${worst.campaign}" ad`,
      why:
        `In the last 14 days it cost ${rupees(worst.spend)} and Meta counts ${rupees(worst.reportedSales)} in sales, ` +
        `so ${worst.returnOnAds}x back${worst.returnOnAds! < 1 ? ", less than you spent" : ", before the cost of your products"}.` +
        (better ? ` "${better.campaign}" brought back ${better.returnOnAds}x.` : ""),
      how: better
        ? `Consider pausing it, or moving some of its budget to "${better.campaign}", and look again in a week.`
        : "Consider pausing it, or trying a new photo or audience, and look again in a week.",
      stake: { amount: worst.spend, label: "spent on it in 14 days" },
    });
  } else if (best && best.returnOnAds! >= 3) {
    actions.push({
      id: "strong-ad",
      title: `Think about giving "${best.campaign}" more budget`,
      why: `In the last 14 days it cost ${rupees(best.spend)} and Meta counts ${rupees(best.reportedSales)} in sales, so ${best.returnOnAds}x back.`,
      how: "Raise the daily budget a little, about 20%, and check that the return holds for a week.",
      stake: { amount: best.reportedSales ?? 0, label: "in sales from it in 14 days" },
    });
  }

  const waiting = active.filter(
    (o) => o.payment_status === "paid" && /^not sent/i.test(o.delivery_status ?? "") && o.order_date && daysBetween(o.order_date, today) >= 5,
  );
  if (waiting.length > 0) {
    actions.push({
      id: "unsent",
      title: `Send ${waiting.length} paid ${waiting.length === 1 ? "order that hasn't" : "orders that haven't"} gone out`,
      why: `They were paid for 5 or more days ago${names(waiting.map((o) => o.customer_name))}.`,
      how: "Post them, or message the customer with a new date. If they've gone, mark them as sent in your sheet.",
      stake: { amount: waiting.reduce((s, o) => s + (o.total_amount ?? 0), 0), label: "in orders waiting to go out" },
      message: messages.delay(waiting[0]),
    });
  }

  const asked = shop.enquiries.filter((e) => {
    const age = daysBetween(e.enquiry_date, today);
    return e.status !== "ordered" && e.lost_reason !== "Only looking" && age >= 1 && age <= 14;
  });
  if (asked.length > 0) {
    const priceOf = new Map(shop.products.map((p) => [p.name.trim().toLowerCase(), p.price ?? 0]));
    const value = asked.reduce((s, e) => s + (priceOf.get(e.product?.trim().toLowerCase() ?? "") ?? 0), 0);
    const latest = asked.find((e) => e.product) ?? asked[0];
    actions.push({
      id: "asked-not-bought",
      // Enquiries, not people: the same person can ask twice.
      title: `Follow up on ${asked.length} ${asked.length === 1 ? "enquiry that hasn't" : "enquiries that haven't"} become ${asked.length === 1 ? "an order" : "orders"}`,
      why: `They came in over the last two weeks${names(asked.map((e) => e.customer_name))}.`,
      how: "Send each person a short message. If they left over the price, a small bundle can work better than a discount.",
      ...(value > 0 && { stake: { amount: value, label: "if they all bought what they asked about" } }),
      message: messages.followUp(latest),
    });
  }

  const month = { from: addDays(today, -30), to: addDays(today, -1) };
  const monthBefore = { from: addDays(today, -60), to: addDays(today, -31) };
  const productsNow = summarise(shop, month).byProduct;
  const productsBefore = new Map(summarise(shop, monthBefore).byProduct.map((p) => [p.name.toLowerCase(), p]));
  const rising = productsNow
    .map((p) => ({ ...p, before: productsBefore.get(p.name.toLowerCase())?.sales ?? 0 }))
    .filter((p) => p.orders >= 4 && p.before > 0 && p.sales >= p.before * 1.3)
    .sort((a, b) => b.sales - b.before - (a.sales - a.before))[0];
  if (rising) {
    actions.push({
      id: "rising-product",
      title: `Show off ${rising.name} this week`,
      why: `It sold ${rupees(rising.sales)} in the last 30 days, up from ${rupees(rising.before)} in the 30 days before.`,
      how: "Post it in a reel or story, pin it on your profile, and check you have enough stock.",
      stake: { amount: rising.sales, label: "sold in 30 days" },
      message: messages.feature(rising.name),
    });
  }

  const quiet = repeatCustomers(shop).filter((c) => daysBetween(c.last, today) > 45);
  if (quiet.length > 0) {
    actions.push({
      id: "quiet-regulars",
      title: `Say hello to ${quiet.length} repeat ${quiet.length === 1 ? "customer" : "customers"} who've gone quiet`,
      why: `They've each ordered twice or more, but not in the last 45 days${names(quiet.map((c) => c.name))}.`,
      how: "Send a personal message about something new. Past buyers are usually easier to win than new ones.",
      stake: { amount: Math.round(quiet.reduce((s, c) => s + c.total / c.count, 0)), label: "if each placed one more usual order" },
      message: messages.missYou(quiet[0].name),
    });
  }

  if (shop.ads.length === 0) {
    actions.push({
      id: "add-ads",
      title: "Add your ad spend",
      why: "First Light can't tell yet whether your ads are paying off.",
      how: "If you run ads on Instagram or Facebook, download a report from Ads Manager and add it on the Import page.",
    });
  }
  return actions;
}
