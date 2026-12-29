"use client";

import { useState } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import type { Bucket } from "@/lib/shop/insights";

const MOST_DOTS = 9;
const label = (b: Bucket) => (b.from === b.to ? shortDate(b.from) : `${shortDate(b.from)} to ${shortDate(b.to)}`);

/** Sales per day or week as columns of dots. Point at, tap or tab to a column for its numbers. */
export default function SalesChart({ buckets }: { buckets: Bucket[] }) {
  const [active, setActive] = useState<number | null>(null);
  const most = Math.max(...buckets.map((b) => b.sales));
  const best = buckets.findIndex((b) => b.sales === most);
  const dot = dotWorth(most);
  const lit = active ?? best;
  const shown = buckets[lit];
  const each = buckets[0].from === buckets[0].to && buckets.length <= 31 ? "day" : "week";

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <p aria-live="polite">
          {active === null && `Best ${each}, `}
          {label(shown)}: <strong className="font-semibold">{rupees(shown.sales)}</strong> from {shown.orders}{" "}
          {shown.orders === 1 ? "order" : "orders"}
        </p>
        <p className="text-muted">One dot is about {rupees(dot)}</p>
      </div>
      <div className="mt-5 flex items-end" onMouseLeave={() => setActive(null)}>
        {buckets.map((b, i) => (
          <button
            key={b.to}
            type="button"
            aria-label={`${label(b)}: ${rupees(b.sales)}, ${b.orders} orders`}
            className="flex min-w-0 flex-1 cursor-default flex-col-reverse items-center gap-[2px] self-stretch rounded-lg px-px sm:gap-[3px]"
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            onBlur={() => setActive(null)}
          >
            {/* A day with any sales always shows, however small. */}
            {Array.from({ length: b.sales > 0 ? Math.max(1, Math.round(b.sales / dot)) : 0 }, (_, k) => (
              <span key={k} className={`aspect-square w-full max-w-4 rounded-full ${i === lit ? "bg-[#d9522a]" : "bg-[#f3b39b]"}`} />
            ))}
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between border-t border-line pt-2 text-[0.8125rem] text-muted">
        <span>{shortDate(buckets[0].from)}</span>
        <span>{shortDate(buckets[buckets.length - 1].to)}</span>
      </div>
    </div>
  );
}

/** A round amount for one dot, so the tallest column has at most MOST_DOTS. */
function dotWorth(most: number): number {
  if (most <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(most / MOST_DOTS));
  return [1, 2, 5, 10].map((m) => m * power).find((v) => most / v <= MOST_DOTS)!;
}
