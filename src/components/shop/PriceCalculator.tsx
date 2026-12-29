"use client";

import { useState } from "react";
import { rupees } from "@/lib/format";
import { margin, priceFor } from "@/lib/shop/prices";

const FIELDS = [
  ["making", "Making or buying it"],
  ["packaging", "Packaging"],
  ["shipping", "Shipping you pay"],
  ["other", "Your time, content and ads"],
] as const;

/** Works out a price from the costs, or the margin from a price. Nothing is saved. */
export default function PriceCalculator() {
  const [typed, setTyped] = useState<Record<string, string>>({
    making: "300",
    packaging: "30",
    shipping: "70",
    other: "100",
    percent: "50",
    price: "",
  });
  const number = (key: string) => Math.max(0, Number(typed[key]) || 0);
  const costs = { making: number("making"), packaging: number("packaging"), shipping: number("shipping"), other: number("other") };
  const suggested = priceFor(costs, number("percent"));
  const own = margin(number("price"), costs);

  const input = (key: string, label: string) => (
    <label key={key} className="block text-sm">
      {label}
      <input
        type="number"
        min={0}
        inputMode="decimal"
        className="input"
        value={typed[key]}
        onChange={(e) => setTyped({ ...typed, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <section className="picture bg-[url(/art/mint.webp)]">
      <div className="space-y-4 bg-white/75 p-5 sm:p-6">
        <div>
          <h2 className="section-title">What should I charge?</h2>
          <p className="text-sm text-muted">Type in what one piece costs you, in rupees. Nothing here is saved.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{FIELDS.map(([key, label]) => input(key, label))}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-3xl bg-white/80 p-4">
            {input("percent", "Margin I want (%)")}
            <p className="text-sm" role="status">
              {suggested === null ? (
                "Pick a margin below 100%."
              ) : (
                <>
                  Charge at least <strong className="text-lg font-semibold">{rupees(suggested)}</strong>.
                </>
              )}
            </p>
          </div>
          <div className="space-y-2 rounded-3xl bg-white/80 p-4">
            {input("price", "Or a price I have in mind (₹)")}
            <p className="text-sm" role="status">
              {own === null ? (
                "Type a price to see what it leaves you."
              ) : own.profit < 0 ? (
                <>
                  You&apos;d lose <strong className="text-lg font-semibold">{rupees(-own.profit)}</strong> on each one.
                </>
              ) : (
                <>
                  Leaves you <strong className="text-lg font-semibold">{rupees(own.profit)}</strong> each, a {own.percent}% margin.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
