import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import { checkPrice, newestPrices, productMargin, stockLeft, type PriceCheck } from "@/lib/shop/prices";
import type { Product, Shop } from "@/lib/shop/types";

const FLAG = {
  under: { label: "Lower than others", style: "bg-sky-100 text-sky-900" },
  fair: { label: "Fair", style: "bg-green-100 text-green-900" },
  over: { label: "Higher than others", style: "bg-amber-100 text-amber-900" },
} as const;

/** Each product against its competitors, with its margin. `edit` adds the forms; the sample shop leaves it out. */
export default function PricesView({ shop, today, edit }: { shop: Shop; today: string; edit?: (p: Product) => ReactNode }) {
  return (
    <ul className="space-y-4">
      {shop.products.map((p) => {
        const check = checkPrice(p, today);
        const m = productMargin(p);
        const left = stockLeft(shop, p);
        return (
          <li key={p.id} className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {p.name} <span className="font-normal text-muted">{rupees(p.price)}</span>
              </h2>
              {check.verdict && (
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${FLAG[check.verdict].style}`}>{FLAG[check.verdict].label}</span>
              )}
            </div>
            <p className="text-sm">{sentence(check)}</p>
            <p className="text-sm">
              {m === null
                ? "Fill in your price and what it costs to make to see your margin."
                : m.profit < 0
                  ? `Each one costs you ${rupees(m.cost)}, so you lose ${rupees(-m.profit)} on every sale.`
                  : `Each one costs you ${rupees(m.cost)} and leaves ${rupees(m.profit)}, a ${m.percent}% margin.`}
              {left !== null && ` About ${left} left in stock.`}
            </p>
            {p.competitors.length > 0 && (
              <p className="text-sm text-muted">
                {newestPrices(p.competitors).map((c) => `${c.competitor} ${rupees(c.price)} (${shortDate(c.checked_on)})`).join(" · ")}
              </p>
            )}
            {edit?.(p)}
          </li>
        );
      })}
    </ul>
  );
}

function sentence(c: PriceCheck): string {
  if (c.competitors === 0) return "No competitor prices yet.";
  if (c.gap === null) return "Add your own price to compare it.";
  if (c.verdict === null) return "Add one more competitor price to compare properly.";
  const gap = c.gap === 0 ? "the same as" : `${Math.abs(c.gap)}% ${c.gap > 0 ? "above" : "below"}`;
  const read = {
    under: "There may be room to charge more.",
    fair: "You're in line with the others.",
    over: "Make sure buyers can see why it's worth more.",
  }[c.verdict];
  return (
    `You're ${gap} the middle price of ${c.competitors} competitors, who charge ${rupees(c.lowest)} to ${rupees(c.highest)}. ${read}` +
    (c.old ? " Some of these prices are over a month old, so check them again." : "")
  );
}
