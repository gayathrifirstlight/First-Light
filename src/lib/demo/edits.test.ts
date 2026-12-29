import { describe, expect, it } from "vitest";
import { normalizeRows } from "../import/normalize";
import { applyEdits, readEdits, writeEdits } from "./edits";
import { sampleSheet } from "./sampleSheet";
import { sampleShop } from "./sampleShop";

const TODAY = "2027-01-03";
const shop = sampleShop(TODAY);

describe("changes to the sample shop", () => {
  it("changes nothing until the visitor does, and ignores broken or old cookies", () => {
    for (const cookie of [undefined, "", "nonsense", writeEdits({ ...readEdits(undefined, "2027-01-02"), goal: 5 })!]) {
      expect(applyEdits(shop, readEdits(cookie, TODAY))).toEqual(shop);
    }
  });

  it("keeps changes and shows them in the shop", () => {
    const e = readEdits(undefined, TODAY);
    const sample = shop.enquiries[0];
    e.goal = 90;
    e.enquiries.push({ id: "mine-1", enquiry_date: TODAY, customer_name: "मीरा", channel: "Ad", product: "Gift box" });
    e.outcomes["mine-1"] = ["lost", "Price too high"];
    e.removed.push(sample.id);
    e.prices.push({ product: "Gift box", id: "mine-2", competitor: "Shop D", price: 1500, checked_on: TODAY, claim: null });
    const after = applyEdits(shop, readEdits(writeEdits(e)!, TODAY));
    expect(after.orderGoal).toBe(90);
    expect(after.enquiries[0]).toMatchObject({ customer_name: "मीरा", status: "lost", lost_reason: "Price too high" });
    expect(after.enquiries).toHaveLength(shop.enquiries.length);
    expect(after.enquiries).not.toContainEqual(sample);
    expect(after.products.find((p) => p.name === "Gift box")!.competitors.at(-1)).toMatchObject({ competitor: "Shop D", price: 1500 });
  });

  it("says so when there's no more room", () => {
    const e = readEdits(undefined, TODAY);
    for (let i = 0; i < 100; i++) e.enquiries.push({ id: `mine-${i}`, enquiry_date: TODAY, customer_name: "Someone", channel: "Ad", product: "Gift box" });
    expect(writeEdits(e)).toBeNull();
  });
});

describe("sample order sheet", () => {
  // Early January too, when the sheet runs across two years.
  it.each(["2026-12-29", TODAY])("has clean rows and rows to check on %s, and fits in the cookie", (today) => {
    const { table, suggestion } = sampleSheet(today);
    expect(suggestion.columns.map((c) => c.target)).toEqual([
      "order_date", "customer_name", "customer_contact", "product", "quantity", "total_amount", "payment_status", "delivery_status",
    ]);
    const orders = normalizeRows(table.dataRows, table.headers, suggestion.columns);
    expect(orders.filter((o) => o.flags.length === 0)).toHaveLength(6);
    expect(orders.filter((o) => o.flags.length > 0)).toHaveLength(4);
    expect(orders.every((o) => !o.order_date || o.order_date < today)).toBe(true);
    const e = readEdits(undefined, today);
    e.orders = orders.map((o) => [
      o.order_date, o.customer_name, o.customer_contact, o.channel, o.product, o.quantity, o.total_amount, o.payment_status, o.delivery_status, o.status === "cancelled",
    ]);
    expect(writeEdits(e)).not.toBeNull();
    expect(applyEdits(sampleShop(today), e).orders).toHaveLength(sampleShop(today).orders.length + 10);
  });
});
