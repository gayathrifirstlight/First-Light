// What the seller's own enquiries and price notes say about their market.

import { addDays } from "./dates";
import { demand, inPeriod, type Demand } from "./enquiries";
import { newestPrices } from "./prices";
import type { CompetitorPrice, Shop } from "./types";

export const DEMAND_DAYS = 90;
const ENOUGH_ASKED = 3;
const FEW_RIVALS = 2;

export const recentDemand = (shop: Shop, today: string): Demand[] =>
  demand(inPeriod(shop.enquiries, { from: addDays(today, 1 - DEMAND_DAYS), to: today }));

export type Gap = Demand & { listed: boolean; rivals: number };

/** Things people keep asking for that the seller doesn't list, or where few competitors have been noted. */
export function gaps(shop: Shop, today: string): Gap[] {
  const products = new Map(shop.products.map((p) => [p.name.trim().toLowerCase(), p]));
  return recentDemand(shop, today)
    .filter((d) => d.asked >= ENOUGH_ASKED)
    .map((d) => {
      const p = products.get(d.product.toLowerCase());
      return { ...d, listed: !!p, rivals: p ? newestPrices(p.competitors).length : 0 };
    })
    .filter((g) => !g.listed || (g.rivals > 0 && g.rivals <= FEW_RIVALS))
    .sort((a, b) => Number(a.listed) - Number(b.listed) || b.asked - a.asked);
}

export type Tracked = CompetitorPrice & { product: string; before: number | null };

/** The newest price from every competitor, with what it was before if it changed. Newest check first. */
export function tracker(shop: Shop): Tracked[] {
  return shop.products
    .flatMap((p) =>
      newestPrices(p.competitors).map((c) => {
        const earlier = p.competitors
          .filter((o) => o.checked_on < c.checked_on && o.competitor.trim().toLowerCase() === c.competitor.trim().toLowerCase())
          .sort((a, b) => b.checked_on.localeCompare(a.checked_on))[0];
        return { ...c, product: p.name, before: earlier && earlier.price !== c.price ? earlier.price : null };
      }),
    )
    .sort((a, b) => b.checked_on.localeCompare(a.checked_on) || a.product.localeCompare(b.product));
}
