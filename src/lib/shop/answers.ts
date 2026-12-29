// Ready-made questions with answers worked out directly from the data, no AI needed.
// The sample shop uses them, and so does the chat when no Claude key is set.

import { rupees } from "../format";
import { findActions } from "./brief";
import { addDays, shortDate } from "./dates";
import { campaigns, change, isUnpaid, periodBefore, summarise } from "./insights";
import type { Shop } from "./types";

export const READY_QUESTIONS = [
  "How are my sales doing this month?",
  "What's selling best, and where?",
  "Are my ads paying off?",
  "Who still owes me money?",
  "What should I focus on next?",
] as const;

/** Answers in simple markdown (bold and "- " lists), or null if it isn't a ready-made question. */
export function readyAnswer(question: string, shop: Shop, today: string): string | null {
  const month = { from: addDays(today, -29), to: today }; // the same 30 days as the overview
  const now = summarise(shop, month);

  switch (question) {
    case READY_QUESTIONS[0]: {
      if (now.orders === 0) return "There are no orders dated in the last 30 days.";
      const diff = change(now.sales, summarise(shop, periodBefore(month)).sales);
      const compared =
        diff === null ? "" : diff === 0 ? ", the same as the 30 days before" : `, ${Math.abs(diff)}% ${diff > 0 ? "more" : "less"} than the 30 days before`;
      return `In the last 30 days you sold **${rupees(now.sales)}** across ${now.orders} orders${compared}. The average order was ${rupees(now.averageOrder)}.`;
    }
    case READY_QUESTIONS[1]: {
      if (now.byProduct.length === 0) return "There are no products on orders from the last 30 days.";
      return [
        "In the last 30 days, your top products were:",
        ...now.byProduct.slice(0, 3).map((p) => `- **${p.name}**: ${rupees(p.sales)} from ${p.units} sold`),
        "",
        `Your biggest channel was **${now.byChannel[0].name}** (${rupees(now.byChannel[0].sales)}).`,
      ].join("\n");
    }
    case READY_QUESTIONS[2]: {
      const list = campaigns(shop.ads, month);
      if (list.length === 0) return "There's no ad spend from the last 30 days yet. You can add a Meta Ads report on the Import page.";
      return [
        `In the last 30 days you spent **${rupees(now.ads.spend)}** on ads:`,
        ...list.map((c) =>
          c.returnOnAds === null
            ? `- **${c.campaign}**: ${rupees(c.spend)} spent, no sales figures in the report`
            : `- **${c.campaign}**: ${rupees(c.spend)} spent, ${rupees(c.reportedSales)} back (${c.returnOnAds}x)`,
        ),
        "",
        "The sales figures are Meta's own count. Below 1x, an ad costs more than it brings in, even before the cost of your products.",
      ].join("\n");
    }
    case READY_QUESTIONS[3]: {
      const unpaid = shop.orders.filter(isUnpaid).sort((a, b) => (a.order_date ?? "").localeCompare(b.order_date ?? ""));
      if (unpaid.length === 0) return "Nobody. Every order is marked as paid.";
      const total = unpaid.reduce((s, o) => s + (o.total_amount ?? 0), 0);
      return [
        `**${unpaid.length} orders** are unpaid or part paid, worth up to **${rupees(total)}**. Oldest first:`,
        ...unpaid
          .slice(0, 8)
          .map((o) => `- ${o.customer_name ?? "No name"}: ${rupees(o.total_amount)} for ${o.product ?? "an order"}${o.order_date ? `, ${shortDate(o.order_date)}` : ""}`),
        ...(unpaid.length > 8 ? [`- and ${unpaid.length - 8} more`] : []),
      ].join("\n");
    }
    case READY_QUESTIONS[4]: {
      const actions = findActions(shop, today).slice(0, 3);
      if (actions.length === 0) return "Nothing stands out right now.";
      return ["Here's what stands out:", ...actions.map((a) => `- **${a.title}.** ${a.why}`), "", "It's your call which of these to do."].join("\n");
    }
    default:
      return null;
  }
}
