// A made-up market report for the sample shop. None of this is research, so it has no
// sources, and the page marks every part of it as sample.

import { upcomingFestivals } from "../shop/festivals";
import type { MarketReport } from "../shop/marketReport";

const PEAKS: Record<string, [string, string]> = {
  "Makar Sankranti and Pongal": ["Orders ran at about 1.3 times a usual week", "Traditional jhumkas and small gifts"],
  "Valentine's Day": ["Orders doubled in the last 10 days", "Gift boxes and layered necklaces"],
  "Eid al-Fitr": ["Orders ran at about 1.6 times a usual week", "Statement earrings and matching sets"],
  Holi: ["A quiet week, with orders a little below usual", "Low-cost beaded pieces"],
  "Ugadi and Gudi Padwa": ["Orders ran at about 1.4 times a usual week", "Jhumkas and temple-style pieces"],
  "Akshaya Tritiya": ["Orders ran at about 1.8 times a usual week", "Silver, bought as a good omen"],
  "Raksha Bandhan": ["Orders doubled in the last two weeks", "Bracelets and ready-to-gift boxes"],
};

export function sampleMarket(today: string): MarketReport {
  return {
    checked_on: null,
    sources: [],
    headline: "Layered looks and everyday silver are rising, and you already sell both",
    trends: [
      {
        name: "Layered necklaces", direction: "rising", where: "Instagram and marketplaces", products: ["Layered necklace"], sources: [],
        detail: "Two or three fine chains sold as one set. Short styling reels do better than plain photos.",
      },
      {
        name: "Everyday silver", direction: "rising", where: "Search", products: ["Silver anklet"], sources: [],
        detail: "Buyers want light pieces for work and college, and ask if they tarnish.",
      },
      {
        name: "Bridal sets on a budget", direction: "rising", where: "Marketplaces", products: [], sources: [],
        detail: "Matching sets under ₹5,000 for guests and bridesmaids, not only brides.",
      },
      {
        name: "Statement jhumkas", direction: "steady", where: "Instagram", products: ["Jhumka earrings"], sources: [],
        detail: "Strong all year and strongest before festivals. Oxidised finishes lead.",
      },
      {
        name: "Chunky beads", direction: "fading", where: "Instagram and search", products: ["Beaded bracelet"], sources: [],
        detail: "Interest is moving to thinner, stackable bracelets.",
      },
    ],
    moves: [
      {
        competitor: "Shop B", kind: "launch", what: "Launched a stackable anklet set of three at ₹1,899.", sources: [],
        means: "Your anklet sells alone at ₹1,199. A pair could be an easy way to raise the order value.",
      },
      {
        competitor: "Shop C", kind: "offer", what: "Offers 10% off any two pieces until the end of the month.", sources: [],
        means: "Buyers may ask you for the same. A free gift wrap on two pieces costs less than a discount.",
      },
    ],
    reviews: [
      { theme: "Looks just like the photo", liked: true, detail: "Buyers trust shops that show pieces worn, in daylight.", idea: "Add one worn photo to each product.", sources: [] },
      { theme: "Gift-ready packing", liked: true, detail: "A box and a handwritten note come up again and again.", idea: "Show your gift box in the photos.", sources: [] },
      { theme: "Tarnishes quickly", liked: false, detail: "The top complaint about low-cost silver and plated pieces.", idea: "Say what it's made of, and send a care card.", sources: [] },
      { theme: "No news after paying", liked: false, detail: "Buyers worry when they hear nothing for a few days.", idea: "Message the tracking link on the day you post.", sources: [] },
    ],
    ranges: [
      { measure: "conversion", low: 30, high: 45, sources: [] },
      { measure: "ad_return", low: 2, high: 3.5, sources: [] },
      { measure: "average_order", low: 900, high: 1400, sources: [] },
    ],
    peaks: upcomingFestivals(today, 4).flatMap(({ name }) => {
      const p = PEAKS[name];
      return p ? [{ festival: name, past: p[0], sells: p[1], sources: [] }] : [];
    }),
  };
}
