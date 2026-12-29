import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import { checkPrice, newestPrices, productMargin, stockLeft, type PriceCheck } from "@/lib/shop/prices";
import type { Product, Shop } from "@/lib/shop/types";

const FLAG = {
  under: { label: "Lower than others", style: "bg-[#eae3f7] text-[#4f3b85]" },
  fair: { label: "Fair", style: "bg-[#d3f1e0] text-[#0e5a36]" },
  over: { label: "Higher than others", style: "bg-[#ffe3cf] text-[#8a3a0c]" },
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
              <h2 className="section-title">
                {p.name} <span className="font-normal text-muted">{rupees(p.price)}</span>
              </h2>
              {check.verdict && (
                <span className={`badge ${FLAG[check.verdict].style}`}>{FLAG[check.verdict].label}</span>
              )}
            </div>
            <PriceLine price={p.price} check={check} />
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
                {newestPrices(p.competitors).map((c) => `${c.competitor} ${rupees(c.price)} (${shortDate(c.checked_on)})`).join(", ")}
              </p>
            )}
            {edit?.(p)}
          </li>
        );
      })}
    </ul>
  );
}

/** Where the seller's price sits against the lowest and highest competitor. */
function PriceLine({ price, check }: { price: number | null; check: PriceCheck }) {
  if (!price || check.lowest === null || check.highest === null) return null;
  const low = Math.min(price, check.lowest);
  const high = Math.max(price, check.highest);
  const room = (high - low || high) * 0.12;
  const at = (n: number) => ((n - low + room) / (high - low + 2 * room)) * 100;
  return (
    <div aria-hidden className="relative h-20 text-[0.8125rem]">
      <p className="absolute top-0 -translate-x-1/2 font-medium whitespace-nowrap" style={{ left: `${Math.min(88, Math.max(12, at(price)))}%` }}>
        You, {rupees(price)}
      </p>
      <div className="absolute inset-x-0 top-8 h-3 rounded-full bg-white/90" />
      <div
        className="absolute top-8 h-3 min-w-3 rounded-full bg-linear-to-r from-[#d9c4f0] to-[#f6b9a4]"
        style={{ left: `${at(check.lowest)}%`, width: `${at(check.highest) - at(check.lowest)}%` }}
      />
      <span className="absolute top-[1.625rem] size-6 -translate-x-1/2 rounded-full border-[6px] border-[#d9522a] bg-white" style={{ left: `${at(price)}%` }} />
      <p className="absolute top-14 -translate-x-1/2 whitespace-nowrap text-muted" style={{ left: `${Math.min(78, Math.max(22, (at(check.lowest) + at(check.highest)) / 2))}%` }}>
        Others, {check.lowest === check.highest ? rupees(check.lowest) : `${rupees(check.lowest)} to ${rupees(check.highest)}`}
      </p>
    </div>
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
