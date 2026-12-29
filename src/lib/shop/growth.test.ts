import { describe, expect, it } from "vitest";
import { sampleShop } from "../demo/sampleShop";
import { findActions } from "./brief";
import { addDays } from "./dates";
import { festivalPlans, goalProgress } from "./growth";
import { gaps, tracker } from "./market";
import { checkNumbers, draftFromRules, lastMonth, monthlyFacts, type Fact } from "./monthly";

const TODAY = "2026-12-29";
const facts: Fact[] = [
  { label: "Sales", value: "₹1,20,500" }, { label: "Orders", value: "60" },
  { label: "Change", value: "12% up" }, { label: "Back for every ₹1 of ads", value: "₹2.04" },
];

describe("monthly brief", () => {
  it("is about the last full month", () => {
    expect(lastMonth(TODAY)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(lastMonth("2027-01-01")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });

  it("flags figures that aren't in the facts, or are the wrong kind", () => {
    expect(checkNumbers("You sold ₹1,20,500 from 60 orders, 12% up, and got ₹2.04 back.", facts)).toEqual([]);
    expect(checkNumbers("₹120500 and ₹ 1,20,500 are the same.", facts)).toEqual([]);
    expect(checkNumbers("You sold ₹1,20,600, 15% up, from 61 orders.", facts)).toEqual(["₹1,20,600", "15%", "61"]);
    expect(checkNumbers("You sold ₹60 and 60%.", facts)).toEqual(["₹60", "60%"]);
  });

  it("writes a sample draft that passes its own check, whatever the date", () => {
    for (let i = 0; i < 90; i++) {
      const today = addDays(TODAY, i);
      const f = monthlyFacts(sampleShop(today), today);
      const text = draftFromRules(f);
      expect(checkNumbers(text, f)).toEqual([]);
      expect(text).not.toMatch(/undefined|null|NaN/);
    }
  });

  it("works for a shop with nothing in it", () => {
    const empty = { ...sampleShop(TODAY), orders: [], ads: [], enquiries: [], products: [], orderGoal: null };
    expect(draftFromRules(monthlyFacts(empty, TODAY))).toMatch(/You sold ₹0 from 0 orders in November 2026\./);
  });
});

describe("market and growth", () => {
  const shop = sampleShop(TODAY);
  it("finds what people ask for that isn't listed, and price changes", () => {
    expect(gaps(shop, TODAY)[0]).toMatchObject({ product: "Bridal set", listed: false });
    expect(tracker(shop).filter((t) => t.before !== null)).toMatchObject([{ product: "Layered necklace", competitor: "Shop A", price: 1399, before: 1549 }]);
  });

  it("tracks the month's goal", () => {
    const orders = shop.orders.slice(0, 1).map((o) => ({ ...o, order_date: "2026-12-02", status: "active" as const }));
    const s = { ...shop, orders: [...orders, ...orders, ...orders], orderGoal: 10 };
    expect(goalProgress(s, "2026-12-10")).toEqual({ goal: 10, orders: 3, percent: 30, daysLeft: 21, onCourseFor: 9 });
    expect(goalProgress({ ...s, orderGoal: null }, TODAY)).toBeNull();
  });

  it("works back from the next festivals", () => {
    const plans = festivalPlans("2027-09-10");
    expect(plans.map((p) => p.name)).toEqual(["Onam", "Navratri", "Dussehra"]);
    expect(plans[1].steps[1].by).toBe("2027-09-09");
  });

  it("gives customer suggestions a ready message and an amount", () => {
    for (let i = 0; i < 60; i++) {
      const today = addDays(TODAY, i);
      for (const a of findActions(sampleShop(today), today)) {
        expect(a.stake!.amount).toBeGreaterThan(0);
        if (["unpaid", "asked-not-bought", "quiet-regulars", "unsent"].includes(a.id)) expect(a.message).toMatch(/^Hi \w+/);
        expect(a.message ?? "").not.toMatch(/undefined|null|NaN/);
      }
    }
  });
});
