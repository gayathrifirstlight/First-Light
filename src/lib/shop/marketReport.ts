// The market beyond the shop: what a report holds, and how it lines up with the seller's own numbers.
// Reports come from Claude's web search, or are made up for the sample shop.

import { z } from "zod";
import { rupees } from "../format";
import { festivalPlans } from "./growth";
import { enquiryStats, lastThirtyDays } from "./enquiries";
import { summarise } from "./insights";
import { tracker } from "./market";
import type { Shop } from "./types";

/** Positions in the report's list of sources, starting at 1. */
const sources = z.array(z.number());

/** What Claude is asked to fill in. Lists are cut to a sensible length by tidyReport. */
export const Findings = z.object({
  headline: z.string(),
  trends: z.array(
    z.object({
      name: z.string(),
      direction: z.enum(["rising", "steady", "fading"]),
      where: z.string(),
      detail: z.string(),
      products: z.array(z.string()),
      sources,
    }),
  ),
  moves: z.array(z.object({ competitor: z.string(), kind: z.enum(["price", "offer", "launch"]), what: z.string(), means: z.string(), sources })),
  reviews: z.array(z.object({ theme: z.string(), liked: z.boolean(), detail: z.string(), idea: z.string(), sources })),
  ranges: z.array(z.object({ measure: z.enum(["conversion", "ad_return", "average_order"]), low: z.number(), high: z.number(), sources })),
  peaks: z.array(z.object({ festival: z.string(), past: z.string(), sells: z.string(), sources })),
});
export type Findings = z.infer<typeof Findings>;

export const MarketReport = Findings.extend({
  /** Null for the sample shop, whose report is made up. */
  checked_on: z.string().nullable(),
  sources: z.array(z.object({ title: z.string(), url: z.url({ protocol: /^https?$/ }) })),
});
export type MarketReport = z.infer<typeof MarketReport>;

/** Keeps only findings that point at a page Claude really read, and products the seller really has. */
export function tidyReport(found: Findings, pages: MarketReport["sources"], shop: Shop, checked_on: string): MarketReport {
  const backed = <T extends { sources: number[] }>(list: T[], max: number) =>
    list
      .map((x) => ({ ...x, sources: [...new Set(x.sources)].filter((n) => pages[n - 1]) }))
      .filter((x) => x.sources.length > 0)
      .slice(0, max);
  return {
    headline: found.headline,
    trends: backed(found.trends, 6).map((t) => ({ ...t, products: ownProducts(shop, t.products) })),
    moves: backed(found.moves, 6),
    reviews: backed(found.reviews, 8),
    ranges: backed(found.ranges, 6).filter((r, i, all) => r.low >= 0 && r.high > r.low && all.findIndex((x) => x.measure === r.measure) === i),
    peaks: backed(found.peaks, 6),
    checked_on,
    sources: pages,
  };
}

/** The names that are in the seller's product list, spelled their way. */
export function ownProducts(shop: Shop, names: string[]): string[] {
  const wanted = new Set(names.map((n) => n.trim().toLowerCase()));
  return shop.products.map((p) => p.name).filter((n) => wanted.has(n.trim().toLowerCase()));
}

export type Move = { competitor: string; kind: "price" | "offer" | "launch"; what: string; means: string; sources: number[]; own: boolean };

/** Price changes in the seller's own notes, then what the report found. */
export function competitorMoves(shop: Shop, report: MarketReport | null): Move[] {
  const prices = new Map(shop.products.map((p) => [p.name, p.price]));
  const noted = tracker(shop)
    .filter((t) => t.before !== null)
    .slice(0, 4)
    .map((t): Move => {
      const mine = prices.get(t.product) ?? null;
      const gap = mine === null ? null : mine - t.price;
      const down = t.price < t.before!;
      return {
        competitor: t.competitor,
        kind: "price",
        what: `${down ? "Dropped" : "Raised"} ${t.product} from ${rupees(t.before)} to ${rupees(t.price)}.`,
        means:
          gap === null
            ? "Add your own price to see how you compare."
            : gap > 0
              ? `You charge ${rupees(gap)} more. You don't have to match it, but show buyers why yours is worth it.`
              : gap < 0
                ? `You're ${rupees(-gap)} cheaper${down ? " even now" : ", so there may be room to charge more"}.`
                : "You now charge the same.",
        sources: [],
        own: true,
      };
    });
  return [...noted, ...(report?.moves ?? []).map((m) => ({ ...m, own: false }))];
}

export type Range = { label: string; low: number; high: number; yours: number | null; verdict: "below" | "within" | "above" | null; show: (n: number) => string; sources: number[] };

/** Typical figures for the category beside the shop's own last 30 days. */
export function rangesWithYours(shop: Shop, today: string, report: MarketReport): Range[] {
  const { now } = lastThirtyDays(today);
  const sales = summarise(shop, now);
  const about = {
    conversion: { label: "Enquiries that become orders", yours: enquiryStats(shop, now).conversion, show: (n: number) => `${n}%` },
    ad_return: { label: "Back for every ₹1 of ads", yours: sales.ads.returnOnAds, show: (n: number) => `₹${n}` },
    average_order: { label: "Average order", yours: sales.averageOrder, show: (n: number) => rupees(n) },
  };
  return report.ranges.map(({ measure, low, high, sources }) => {
    const { yours, ...rest } = about[measure];
    return { ...rest, low, high, sources, yours, verdict: yours === null ? null : yours < low ? "below" : yours > high ? "above" : "within" };
  });
}

export type Peak = { name: string; date: string; prepareBy: string; past: string | null; sells: string | null; sources: number[] };

/** The next festivals, when to start preparing, and what the report says about past ones. */
export function festivalPeaks(today: string, report: MarketReport | null, count = 4): Peak[] {
  return festivalPlans(today, count).map(({ name, date, steps }) => {
    const known = report?.peaks.find((p) => p.festival.trim().toLowerCase() === name.toLowerCase());
    return { name, date, prepareBy: steps[0].by, past: known?.past ?? null, sells: known?.sells ?? null, sources: known?.sources ?? [] };
  });
}
