import { readFileSync } from "node:fs";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { ExportError, readExport } from "./exports";
import { readAllRows } from "./readSheet";

const fixture = async (name: string) => {
  const file = readFileSync(join(__dirname, "../../../test/fixtures", name));
  return readAllRows(name, new Uint8Array(file).buffer);
};

describe("Shopify order export", () => {
  it("makes one order from several product rows", async () => {
    const file = readExport(await fixture("shopify-orders-export.csv"));
    if (file?.kind !== "shopify") throw new Error("not recognised");
    expect(file.orders).toHaveLength(4);
    expect(file.orders[0]).toMatchObject({
      external_id: "#1004",
      order_date: "2026-12-20",
      customer_name: "Riya Sample",
      product: "Layered necklace, Jhumka earrings",
      quantity: 2,
      total_amount: 2398,
      payment_status: "paid",
      delivery_status: "Not sent",
      items: [
        { product: "Layered necklace", variant: "Gold", quantity: 1, amount: 1499 },
        { product: "Jhumka earrings", variant: null, quantity: 1, amount: 899 },
      ],
    });
  });

  it("understands unpaid, part-refunded and refunded orders", async () => {
    const file = readExport(await fixture("shopify-orders-export.csv"));
    if (file?.kind !== "shopify") throw new Error("not recognised");
    const [, pending, partRefund, refunded] = file.orders;
    expect(pending).toMatchObject({ payment_status: "unpaid", total_amount: 649, status: "active" });
    expect(partRefund).toMatchObject({ payment_status: "paid", total_amount: 899, status: "active", delivery_status: "Sent" });
    expect(refunded).toMatchObject({ status: "cancelled" });
  });

  it("refuses other currencies instead of treating them as rupees", async () => {
    const rows = await fixture("shopify-orders-export.csv");
    const usd = rows.map((r) => r.map((c) => (c === "INR" ? "USD" : c)));
    expect(() => readExport(usd)).toThrow(ExportError);
  });
});

describe("Meta Ads report", () => {
  it("reads spend and sales per campaign per day, without Meta's totals row", async () => {
    const file = readExport(await fixture("meta-ads-by-day.csv"));
    if (file?.kind !== "meta_ads") throw new Error("not recognised");
    expect(file.daily).toBe(true);
    expect(file.rows).toHaveLength(4);
    expect(file.rows.reduce((s, r) => s + r.spend, 0)).toBe(1000);
    expect(file.rows[1]).toMatchObject({ campaign: "Necklace reel", date_start: "2026-12-20", date_end: "2026-12-20", purchase_value: 1400 });
    expect(file.rows[2].purchase_value).toBeNull();
  });

  it("reads the same report saved as Excel", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Report");
    sheet.addRow(["Campaign name", "Day", "Amount spent (INR)", "Purchases conversion value"]);
    sheet.addRow(["Necklace reel", new Date("2026-12-19T00:00:00Z"), 200.5, 700]);
    const file = readExport(await readAllRows("report.xlsx", (await book.xlsx.writeBuffer()) as ArrayBuffer));
    expect(file).toMatchObject({ kind: "meta_ads", rows: [{ date_start: "2026-12-19", spend: 200.5, purchase_value: 700 }] });
  });

  it("adds ads up to their campaign and keeps date ranges", () => {
    const file = readExport([
      ["Campaign name", "Ad name", "Amount spent (INR)", "Reporting starts", "Reporting ends"],
      ["Reel", "Ad 1", "1,000.50", "2026-12-01", "2026-12-10"],
      ["Reel", "Ad 2", "499.50", "2026-12-01", "2026-12-10"],
    ]);
    expect(file).toMatchObject({ kind: "meta_ads", daily: false, rows: [{ spend: 1500, date_start: "2026-12-01", date_end: "2026-12-10" }] });
  });

  it("explains a report with no dates or in another currency", () => {
    expect(() => readExport([["Campaign name", "Amount spent (INR)"], ["Reel", "10"]])).toThrow(/no dates/);
    expect(() => readExport([["Campaign name", "Day", "Amount spent (USD)"], ["Reel", "2026-12-01", "10"]])).toThrow(/USD/);
  });
});

it("leaves an ordinary order sheet to the column matcher", () => {
  expect(readExport([["Date", "Name", "Product", "Amount"], ["1/12", "Riya", "Ring", "500"]])).toBeNull();
});
