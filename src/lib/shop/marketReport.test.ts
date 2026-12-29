import { describe, expect, it } from "vitest";
import { sampleMarket } from "../demo/sampleMarket";
import { sampleShop } from "../demo/sampleShop";
import { competitorMoves, festivalPeaks, MarketReport, rangesWithYours, tidyReport, type Findings } from "./marketReport";

const TODAY = "2026-12-29";
const shop = sampleShop(TODAY);
const sample = sampleMarket(TODAY);

describe("market report", () => {
  it("drops findings without a real page, impossible ranges and products the shop doesn't have", () => {
    const pages = [{ title: "A", url: "https://example.com/a" }];
    const trend = { name: "T", direction: "rising" as const, where: "Search", detail: "d", products: ["gift box", "Made up"], sources: [1, 1, 7] };
    const found: Findings = {
      headline: "h",
      trends: [trend, { ...trend, name: "No source", sources: [] }, { ...trend, name: "Wrong source", sources: [9] }],
      moves: [],
      reviews: [],
      ranges: [{ measure: "conversion", low: 5, high: 2, sources: [1] }, { measure: "ad_return", low: 2, high: 4, sources: [1] }],
      peaks: [],
    };
    const report = tidyReport(found, pages, shop, TODAY);
    expect(report.trends).toEqual([{ ...trend, products: ["Gift box"], sources: [1] }]);
    expect(report.ranges.map((r) => r.measure)).toEqual(["ad_return"]);
    expect(MarketReport.parse(report)).toEqual(report);
  });

  it("explains price changes from the seller's own notes", () => {
    const [first] = competitorMoves(shop, null);
    expect(first).toMatchObject({ competitor: "Shop A", kind: "price", own: true });
    expect(first.what).toBe("Dropped Layered necklace from ₹1,549 to ₹1,399.");
    expect(first.means).toContain("You charge ₹100 more");
  });

  it("never gives the sample report a date or a source", () => {
    expect(sample.checked_on).toBeNull();
    expect(sample.sources).toEqual([]);
    expect(MarketReport.parse(sample)).toEqual(sample);
  });

  it("puts the shop's own figures beside the typical ones", () => {
    const ranges = rangesWithYours(shop, TODAY, sample);
    expect(ranges.map((r) => r.verdict)).toEqual(["within", "below", "above"]);
    expect(ranges.every((r) => r.yours !== null)).toBe(true);
  });

  it("says when to prepare, with or without a report", () => {
    expect(festivalPeaks(TODAY, null)[0]).toMatchObject({ name: "Makar Sankranti and Pongal", prepareBy: "2026-11-30", past: null });
    expect(festivalPeaks(TODAY, sample).every((p) => p.past && p.sells)).toBe(true);
    expect(festivalPeaks("2027-01-20", sampleMarket("2027-01-20")).every((p) => p.past)).toBe(true);
  });
});
