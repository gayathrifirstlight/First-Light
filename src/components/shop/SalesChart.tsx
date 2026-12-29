"use client";

import { useState } from "react";
import { rupees } from "@/lib/format";
import { shortDate } from "@/lib/shop/dates";
import type { Bucket } from "@/lib/shop/insights";

const label = (b: Bucket) => (b.from === b.to ? shortDate(b.from) : `${shortDate(b.from)} to ${shortDate(b.to)}`);

/** Sales per day or week as bars. Point at, tap or tab to a bar for its numbers. */
export default function SalesChart({ buckets }: { buckets: Bucket[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = niceTop(Math.max(...buckets.map((b) => b.sales)));
  const shown = active === null ? null : buckets[active];

  return (
    <div>
      <p className="mb-2 h-5 text-sm text-muted" aria-live="polite">
        {shown ? (
          <>
            {label(shown)}: <strong className="text-foreground">{rupees(shown.sales)}</strong> from {shown.orders}{" "}
            {shown.orders === 1 ? "order" : "orders"}
          </>
        ) : (
          `One bar is one ${buckets[0].from === buckets[0].to && buckets.length <= 31 ? "day" : "week"}.`
        )}
      </p>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between text-right text-xs text-muted tabular-nums" aria-hidden>
          <span className="-translate-y-1/2">{rupees(top)}</span>
          <span>{rupees(top / 2)}</span>
          <span className="translate-y-1/2">₹0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44 border-b border-line" onMouseLeave={() => setActive(null)}>
            <div className="absolute inset-x-0 top-0 border-t border-line" />
            <div className="absolute inset-x-0 top-1/2 border-t border-line" />
            <div className="absolute inset-0 flex">
              {buckets.map((b, i) => (
                <button
                  key={b.to}
                  type="button"
                  aria-label={`${label(b)}: ${rupees(b.sales)}, ${b.orders} orders`}
                  className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px outline-none"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <span
                    className={`block w-full max-w-6 rounded-t bg-brand ${active !== null && active !== i ? "opacity-40" : ""}`}
                    style={{ height: `${(b.sales / top) * 100}%` }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{shortDate(buckets[0].from)}</span>
            <span>{shortDate(buckets[buckets.length - 1].to)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Round the top of the scale up to 1, 2 or 5 times a power of ten. */
function niceTop(max: number): number {
  if (max <= 0) return 100;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 5, 10].map((m) => m * power).find((v) => v >= max)!;
}
