import { describe, expect, it } from "vitest";
import { sampleShop } from "../demo/sampleShop";
import { findAlerts } from "./alerts";
import { addDays } from "./dates";
import { demand, enquiryStats, inPeriod, lostReasons, lastThirtyDays } from "./enquiries";
import { nextFestival } from "./festivals";
import { checkPrice, margin, priceFor, stockLeft } from "./prices";
import type { Enquiry, Product, Shop, ShopOrder } from "./types";

const TODAY = "2026-12-29";
const empty: Shop = { name: "Test", category: null, orders: [], ads: [], enquiries: [], products: [], adTarget: null, orderGoal: null };
const enquiry = (e: Partial<Enquiry>): Enquiry => ({
  id: "1", enquiry_date: "2026-12-10", customer_name: null, channel: "Instagram", product: "Ring", status: "open", lost_reason: null, ...e,
});
const product = (p: Partial<Product>): Product => ({
  id: "1", name: "Ring", price: 1000, making_cost: null, packaging_cost: 0, shipping_cost: 0, other_cost: 0, stock: null, stock_on: null, competitors: [], ...p,
});
const rival = (competitor: string, price: number, checked_on = "2026-12-20") => ({ id: competitor + checked_on, competitor, price, checked_on, claim: null });
const order = (o: Partial<ShopOrder>): ShopOrder => ({
  order_date: "2026-12-20", customer_name: null, customer_contact: null, channel: null, product: "Ring", items: null, quantity: 1,
  total_amount: 1, payment_status: "paid", delivery_status: null, status: "active", review_notes: [], ...o,
});
const ad = { campaign: "A", date_start: "2026-12-20", date_end: "2026-12-20", spend: 600, purchases: 1, purchase_value: 1200 };

describe("enquiries", () => {
  it("works out conversion, and ad cost only from enquiries that came from ads", () => {
    const enquiries = [
      enquiry({ channel: "Ad", status: "ordered" }), enquiry({ channel: "Ad", status: "lost" }), enquiry({ status: "ordered" }),
      enquiry({}), enquiry({ enquiry_date: "2026-11-10" }),
    ];
    expect(enquiryStats({ enquiries, ads: [ad] }, lastThirtyDays(TODAY).now)).toEqual({
      total: 4, ordered: 2, lost: 1, open: 1, conversion: 50, adSpend: 600, costPerEnquiry: 300, costPerOrder: 600,
    });
    expect(enquiryStats({ enquiries: [enquiry({})], ads: [ad] }, lastThirtyDays(TODAY).now)).toMatchObject({ costPerEnquiry: null, costPerOrder: null });
  });

  it("compares with the 30 days before", () => {
    expect(lastThirtyDays(TODAY)).toEqual({ now: { from: "2026-11-30", to: TODAY }, before: { from: "2026-10-31", to: "2026-11-29" } });
  });

  it("groups what was asked for and why it was lost, whatever the letter case", () => {
    const list = [enquiry({ status: "lost", lost_reason: "Price" }), enquiry({ product: "ring ", status: "lost", lost_reason: "price" }), enquiry({ product: null, status: "lost" })];
    expect(demand(list)).toEqual([{ product: "Ring", asked: 2, ordered: 0, lost: 2 }]);
    expect(lostReasons(list)).toEqual([{ reason: "Price", count: 2 }, { reason: "No reason noted", count: 1 }]);
  });
});

describe("prices", () => {
  it("compares with the middle of each competitor's newest price", () => {
    const p = product({ competitors: [rival("A", 700), rival("a", 5000, "2026-11-01"), rival("B", 800), rival("C", 2000)] });
    expect(checkPrice(p, TODAY)).toMatchObject({ middle: 800, lowest: 700, highest: 2000, gap: 25, verdict: "over", competitors: 3, old: false });
    expect(checkPrice(product({ price: 920, competitors: [rival("A", 700), rival("B", 900)] }), TODAY)).toMatchObject({ middle: 800, gap: 15, verdict: "fair" });
    expect(checkPrice(product({ price: 500, competitors: [rival("A", 700, "2026-10-01"), rival("B", 900)] }), TODAY)).toMatchObject({ verdict: "under", old: true });
    expect(checkPrice(product({ competitors: [rival("A", 500)] }), TODAY)).toMatchObject({ gap: 100, verdict: null });
    expect(checkPrice(product({ price: null, competitors: [rival("A", 500), rival("B", 500)] }), TODAY).verdict).toBeNull();
  });

  it("works out margins and the price needed for one", () => {
    const costs = { making: 300, packaging: 30, shipping: 70, other: 100 };
    expect(margin(1000, costs)).toEqual({ cost: 500, profit: 500, percent: 50 });
    expect(margin(400, costs)).toEqual({ cost: 500, profit: -100, percent: -25 });
    expect(margin(0, costs)).toBeNull();
    expect(priceFor(costs, 50)).toBe(1000);
    expect(priceFor(costs, 100)).toBeNull();
  });

  it("takes orders after the count off the stock", () => {
    const p = product({ stock: 5, stock_on: "2026-12-20" });
    const orders = [
      order({}), order({ order_date: "2026-12-21", quantity: 2, product: "RING" }), order({ order_date: "2026-12-22", status: "cancelled" }),
      order({ order_date: "2026-12-22", product: "x", items: [{ product: "Ring", variant: null, quantity: 1, amount: 1 }] }),
    ];
    expect(stockLeft({ orders }, p)).toBe(2);
    expect(stockLeft({ orders }, product({}))).toBeNull();
  });
});

describe("alerts", () => {
  const ids = (s: Shop, today = TODAY) => findAlerts(s, today).map((a) => `${a.id}:${a.tone}`);
  it("holds ads against the seller's own target", () => {
    expect(ids({ ...empty, ads: [ad] })).toEqual(["ads:good", "festival:info"]); // 2x, the starting target
    expect(ids({ ...empty, ads: [ad], adTarget: 3 })).toEqual(["ads:warn", "festival:info"]);
  });

  it("only calls a week slow once there's enough to compare with", () => {
    const daily = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => enquiry({ enquiry_date: addDays(TODAY, i - from) }));
    expect(ids({ ...empty, enquiries: daily(40, 6) })).toContain("slow-week:warn");
    expect(ids({ ...empty, enquiries: daily(40, 1) })).not.toContain("slow-week:warn");
    expect(ids({ ...empty, enquiries: daily(20, 6) })).not.toContain("slow-week:warn");
  });

  it("counts down to the next festival within two months", () => {
    expect(nextFestival(TODAY)?.name).toBe("Makar Sankranti and Pongal");
    expect(nextFestival("2027-05-20")).toBeNull();
    expect(findAlerts(empty, "2027-10-29")[0].title).toBe("Today is Diwali");
  });

  it("has a believable enquiry story in the sample shop, whatever the day", () => {
    for (let i = 0; i < 45; i++) {
      const today = addDays(TODAY, i);
      const s = sampleShop(today);
      const { now, before } = lastThirtyDays(today);
      const [a, b] = [enquiryStats(s, now), enquiryStats(s, before)];
      for (const x of [a, b]) {
        expect(x.conversion).toBeGreaterThan(20);
        expect(x.conversion).toBeLessThan(60);
      }
      expect(a.costPerEnquiry! / b.costPerEnquiry!).toBeLessThan(2.5);
      expect(a.costPerOrder! / b.costPerOrder!).toBeLessThan(3);
      const necklace = demand(inPeriod(s.enquiries, now)).find((d) => d.product === "Layered necklace")!;
      expect(necklace.ordered).toBeGreaterThan(3);
    }
  });

  it("has every kind of alert and price flag in the sample shop, whatever the day", () => {
    for (let i = 0; i < 45; i++) {
      const today = addDays(TODAY, i);
      const s = sampleShop(today);
      expect(ids(s, today)).toEqual(["ads:warn", "slow-week:warn", "low-stock:warn", "festival:info"]);
      expect(new Set(s.products.map((p) => checkPrice(p, today).verdict))).toEqual(new Set(["under", "fair", "over"]));
    }
  });
});
