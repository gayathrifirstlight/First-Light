import { describe, expect, it } from "vitest";
import { sampleShop } from "../demo/sampleShop";
import { dailyEmail } from "../notify/dailyEmail";
import { findActions } from "./brief";
import { dailyUpdate, hasDailyUpdate, type SavedWeek } from "./daily";
import { addDays } from "./dates";
import type { Shop, ShopOrder } from "./types";

const TODAY = "2026-12-29"; // a Tuesday
const order = (o: Partial<ShopOrder>): ShopOrder => ({
  order_date: "2026-12-28", customer_name: "Riya", customer_contact: null, channel: "Instagram", product: "Ring",
  items: null, quantity: 1, total_amount: 1000, payment_status: "paid", delivery_status: "Sent", status: "active",
  review_notes: [], ...o,
});
const shop = (orders: ShopOrder[], ads: Shop["ads"] = []): Shop => ({ name: "Test", category: null, orders, ads, enquiries: [], products: [], adTarget: null, orderGoal: null });
const ad = (date_start: string, date_end: string) => ({ campaign: "A", date_start, date_end, spend: 200, purchases: 1, purchase_value: 500 });

describe("dailyUpdate", () => {
  it("sums up yesterday only, with unpaid orders and ads", () => {
    const u = dailyUpdate(
      shop(
        [order({}), order({ customer_name: "Meera", total_amount: 500, payment_status: "unpaid", channel: "WhatsApp" }),
          order({ status: "cancelled" }), order({ order_date: TODAY }), order({ order_date: "2026-12-20" })],
        [ad("2026-12-28", "2026-12-28"), ad("2026-12-01", "2026-12-31")],
      ),
      TODAY, null,
    );
    expect(u.title).toBe("Yesterday: ₹1,500 from 2 orders");
    expect(u.headline).toBe("You sold ₹1,500 across 2 orders."); // too little history to compare
    expect(u.details).toContain("Still to be paid: 1 order, up to ₹500 (Meera).");
    expect(u.details).toContain("Ads cost ₹200, and Meta counts ₹500 in sales from them (2.5x).");
    expect(u.details).toContain("December so far: ₹2,500 from 3 orders.");
  });

  it("compares with a usual day, counting days without orders", () => {
    const u = dailyUpdate(shop([order({}), order({ order_date: "2026-11-30", total_amount: 2800 })]), TODAY, null);
    expect(u.headline).toBe("You sold ₹1,000 across 1 order, more than your usual ₹100 a day.");
  });

  it("is honest about a day with no orders and pauses when nothing new comes in", () => {
    const quiet = shop([order({ order_date: "2026-12-25" })]);
    const u = dailyUpdate(quiet, TODAY, null);
    expect(u.headline).toBe("No orders are dated yesterday.");
    expect(u.details[0]).toContain("Your latest order is from 25 Dec.");
    expect(hasDailyUpdate(quiet, TODAY)).toBe(true);
    expect(hasDailyUpdate(quiet, "2027-01-02")).toBe(false);
    expect(hasDailyUpdate(shop([order({ order_date: "2027-03-01" })]), TODAY)).toBe(false); // only a future date
    expect(hasDailyUpdate(shop([]), TODAY)).toBe(false);
  });

  it("takes turns through the week's open suggestions and skips finished ones", () => {
    const s = sampleShop(TODAY);
    const top = findActions(s, TODAY).slice(0, 3);
    expect(dailyUpdate(s, TODAY, null).action).toEqual(top[1]); // Tuesday
    const week = (action_status: SavedWeek["action_status"]): SavedWeek => ({ source: "rules", content: { headline: "", changes: [], actions: [] }, action_status });
    expect(dailyUpdate(s, TODAY, week({ [top[1].id]: "done" })).action).toEqual(top[2]);
    expect(dailyUpdate(s, TODAY, week(Object.fromEntries(top.map((a) => [a.id, "dismissed" as const])))).action).toBeNull();
  });

  it("always has a busy yesterday in the sample shop", () => {
    for (let i = 0; i < 60; i++) {
      const today = addDays(TODAY, i);
      expect(dailyUpdate(sampleShop(today), today, null).title).toMatch(/from \d+ orders?$/);
    }
  });
});

describe("dailyEmail", () => {
  it("can't be broken by what's written in a sheet", () => {
    const u = dailyUpdate(shop([order({ customer_name: "<b>x</b>", payment_status: "unpaid" })]), TODAY, null);
    const mail = dailyEmail(u, "A & B", { site: "https://x.test", stop: "https://x.test/stop?u=1&t=2" });
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.html).toContain("A &amp; B");
    expect(mail.text).toContain("https://x.test/today");
  });
});
