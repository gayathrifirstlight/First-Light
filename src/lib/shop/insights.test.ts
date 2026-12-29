import { describe, expect, it } from "vitest";
import { sampleShop } from "../demo/sampleShop";
import { READY_QUESTIONS, readyAnswer } from "./answers";
import { briefFromRules, findActions, lastWeek } from "./brief";
import { addDays, mondayOf, todayInIndia } from "./dates";
import { adTotals, campaigns, periodBefore, salesOverTime, summarise } from "./insights";
import type { Shop, ShopOrder } from "./types";

const TODAY = "2026-12-27"; // a Sunday

const order = (o: Partial<ShopOrder>): ShopOrder => ({
  order_date: "2026-12-20", customer_name: "Riya", customer_contact: null, channel: "Instagram", product: "Ring",
  items: null, quantity: 1, total_amount: 1000, payment_status: "paid", delivery_status: "Sent", status: "active",
  review_notes: [], ...o,
});
const shop = (orders: ShopOrder[], ads: Shop["ads"] = []): Shop => ({ name: "Test", category: null, orders, ads, enquiries: [], products: [], adTarget: null, orderGoal: null });
const december = { from: "2026-12-01", to: "2026-12-31" };

describe("dates", () => {
  it("uses the day in India and weeks that start on Monday", () => {
    expect(todayInIndia(new Date("2026-12-26T19:00:00Z"))).toBe("2026-12-27");
    expect(mondayOf(TODAY)).toBe("2026-12-21");
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(lastWeek(TODAY)).toEqual({ from: "2026-12-14", to: "2026-12-20" });
  });
});

describe("summarise", () => {
  it("leaves out cancelled orders, and undated ones unless looking at everything", () => {
    const s = shop([
      order({}),
      order({ total_amount: 500, payment_status: "partial" }),
      order({ status: "cancelled", payment_status: "unpaid" }),
      order({ order_date: null, total_amount: 300 }),
      order({ total_amount: null }),
    ]);
    expect(summarise(s, december)).toMatchObject({
      orders: 3, sales: 1500, averageOrder: 750, unpaidOrders: 1, unpaidValue: 500, cancelledOrders: 1, ordersWithoutAmount: 1,
    });
    expect(summarise(s, null)).toMatchObject({ orders: 4, sales: 1800 });
  });

  it("splits an order with several products and ignores letter case", () => {
    const { byProduct } = summarise(
      shop([
        order({ product: "Ring, Chain", total_amount: 1500, items: [
          { product: "Ring", variant: null, quantity: 2, amount: 1000 },
          { product: "Chain", variant: null, quantity: 1, amount: 500 },
        ] }),
        order({ product: "ring" }),
      ]),
      december,
    );
    expect(byProduct).toEqual([
      { name: "Ring", orders: 2, sales: 2000, units: 3 },
      { name: "Chain", orders: 1, sales: 500, units: 1 },
    ]);
  });
});

describe("ads", () => {
  const ads = [
    { campaign: "A", date_start: "2026-12-01", date_end: "2026-12-10", spend: 1000, purchases: 5, purchase_value: 3000 },
    { campaign: "B", date_start: "2026-12-05", date_end: "2026-12-05", spend: 200, purchases: null, purchase_value: null },
  ];
  it("counts only the days inside the range", () => {
    expect(adTotals([ads[0]], { from: "2026-12-06", to: "2026-12-31" })).toEqual({ spend: 500, reportedSales: 1500, returnOnAds: 3 });
    expect(adTotals(ads, { from: "2027-01-01", to: "2027-01-31" })).toEqual({ spend: 0, reportedSales: null, returnOnAds: null });
  });
  it("doesn't invent a return when the report had no sales", () => {
    expect(campaigns(ads, null)[1]).toEqual({ campaign: "B", spend: 200, reportedSales: null, returnOnAds: null });
  });
});

describe("sales over time", () => {
  it("adds up to the same total by day and by week", () => {
    const s = sampleShop(TODAY);
    for (const days of [7, 30, 90]) {
      const range = { from: addDays(TODAY, 1 - days), to: TODAY };
      const buckets = salesOverTime(s.orders, range);
      expect(buckets).toHaveLength(days <= 31 ? days : 13);
      expect(buckets[0].from).toBe(range.from);
      expect(buckets.reduce((t, b) => t + b.sales, 0)).toBeCloseTo(summarise(s, range).sales);
    }
  });
  it("compares with the same number of days before", () => {
    expect(periodBefore({ from: "2026-12-08", to: "2026-12-14" })).toEqual({ from: "2026-12-01", to: "2026-12-07" });
  });
});

describe("weekly list", () => {
  it("finds unpaid orders, weak ads, unsent orders and quiet regulars", () => {
    const actions = findActions(
      shop(
        [
          order({ payment_status: "unpaid", total_amount: 700, order_date: "2026-12-10" }),
          order({ payment_status: "unpaid", order_date: "2026-12-26" }), // too recent to chase
          order({ customer_name: "Sana", delivery_status: "Not sent", order_date: "2026-12-15" }),
          order({ customer_name: "Meera", order_date: "2026-10-01" }),
          order({ customer_name: "Meera", order_date: "2026-10-20" }),
        ],
        [{ campaign: "Festive", date_start: "2026-12-20", date_end: "2026-12-20", spend: 1000, purchases: 1, purchase_value: 600 }],
      ),
      TODAY,
    );
    expect(actions.map((a) => a.id)).toEqual(["unpaid", "weak-ad", "unsent", "quiet-regulars"]);
    expect(actions[0].title).toBe("Follow up on 1 unpaid order");
    expect(actions[1].why).toContain("0.6x back, less than you spent");
  });

  it("copes with a shop that has almost nothing", () => {
    expect(briefFromRules(shop([order({ order_date: null })]), TODAY).headline).toMatch(/^No orders are dated last week/);
    for (const q of READY_QUESTIONS) expect(readyAnswer(q, shop([]), TODAY)).toBeTruthy();
  });

  it("gives the sample shop three actions and an answer to every ready-made question, whatever the date", () => {
    for (let i = 0; i < 60; i++) {
      const today = addDays(TODAY, i);
      const s = sampleShop(today);
      expect(briefFromRules(s, today).actions).toHaveLength(3);
      for (const q of READY_QUESTIONS) expect(readyAnswer(q, s, today)).toMatch(/\d/);
    }
  });
});
