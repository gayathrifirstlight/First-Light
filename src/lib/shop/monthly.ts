// The monthly brief. Every number is worked out here as a fact. Claude (or the plain
// rules below) only puts the facts into words, and checkNumbers flags anything else.

import { rupees } from "../format";
import { DEFAULT_AD_TARGET } from "./alerts";
import { findActions } from "./brief";
import { addDays, daysBetween, shortDate } from "./dates";
import { demand, enquiryStats, inPeriod, lostReasons } from "./enquiries";
import { nextFestival } from "./festivals";
import { change, summarise, type Range } from "./insights";
import type { Shop } from "./types";

export type Fact = { label: string; value: string };

/** The last month that's completely over. */
export function lastMonth(today: string): Range {
  const to = addDays(`${today.slice(0, 8)}01`, -1);
  return { from: `${to.slice(0, 8)}01`, to };
}

export const monthName = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export function monthlyFacts(shop: Shop, today: string): Fact[] {
  const month = lastMonth(today);
  const earlier = lastMonth(month.from);
  const now = summarise(shop, month);
  const before = summarise(shop, earlier);
  const asked = enquiryStats(shop, month);
  const askedBefore = enquiryStats(shop, earlier);
  const list = inPeriod(shop.enquiries, month);
  const facts: Fact[] = [];
  const add = (label: string, value: string | null | false) => value && facts.push({ label, value });
  const moved = (a: number, b: number) => {
    const diff = change(a, b);
    return diff === null ? null : diff === 0 ? "the same" : `${Math.abs(diff)}% ${diff > 0 ? "up" : "down"}`;
  };
  const earlierName = monthName(earlier.from).split(" ")[0];

  add("Month", monthName(month.from));
  add("Sales", rupees(now.sales));
  add(`Sales in ${earlierName}`, before.orders > 0 && rupees(before.sales));
  add(`Sales against ${earlierName}`, before.orders > 0 && moved(now.sales, before.sales));
  add("Orders", String(now.orders));
  add(`Orders in ${earlierName}`, before.orders > 0 && String(before.orders));
  add("Average order", now.averageOrder !== null && rupees(now.averageOrder));
  add("Best seller", now.byProduct[0] && `${now.byProduct[0].name}, ${rupees(now.byProduct[0].sales)}`);
  const channel = now.byChannel.find((c) => c.name !== "Not set");
  add("Biggest channel", channel ? `${channel.name}, ${rupees(channel.sales)}` : null);
  if (now.ads.spend > 0) {
    add("Ad spend", rupees(now.ads.spend));
    add("Back for every ₹1 of ads", now.ads.returnOnAds !== null && `₹${now.ads.returnOnAds} (Meta's count)`);
    add("Ad target", `₹${shop.adTarget ?? DEFAULT_AD_TARGET} for every ₹1`);
  }
  if (asked.total > 0) {
    add("Enquiries", String(asked.total));
    add("Enquiries that became orders", `${asked.conversion}%`);
    add(`The same in ${earlierName}`, askedBefore.conversion !== null && `${askedBefore.conversion}%`);
    const reason = lostReasons(list).find((r) => r.reason !== "No reason noted");
    add("Main reason people didn't buy", reason ? `${reason.reason} (${reason.count})` : null);
    const wanted = demand(list)[0];
    add("Most asked for", wanted ? `${wanted.product} (${wanted.asked})` : null);
  }
  add("Goal", shop.orderGoal !== null && `${shop.orderGoal} orders a month`);
  const festival = nextFestival(today); // only when it's within 60 days
  add("Next festival", festival && `${festival.name}, around ${shortDate(festival.date)}, ${daysBetween(today, festival.date)} days away`);
  findActions(shop, today)
    .slice(0, 3)
    .forEach((a, i) => add(`Suggestion ${i + 1}`, `${a.title}. ${a.why} ${a.how}`));
  return facts;
}

const value = (facts: Fact[], label: string) => facts.find((f) => f.label === label)?.value;

/** A plain first draft from the same facts, used when Claude isn't switched on. */
export function draftFromRules(facts: Fact[]): string {
  const get = (label: string) => value(facts, label);
  const against = facts.find((f) => f.label.startsWith("Sales against "));
  const happened = [
    `You sold ${get("Sales")} from ${get("Orders")} orders in ${get("Month")}` +
      (against ? `, ${against.value}${against.value === "the same" ? " as" : against.value.endsWith("up") ? " on" : " from"} ${against.label.slice(14)}.` : "."),
    get("Best seller") && `Your best seller was ${get("Best seller")}, and most sales came through ${get("Biggest channel")?.split(",")[0] ?? "channels you haven't noted"}.`,
    get("Enquiries") && `${get("Enquiries")} people asked about something, and ${get("Enquiries that became orders")} of them ordered.`,
  ];
  const back = Number(get("Back for every ₹1 of ads")?.match(/[\d.]+/)?.[0]);
  const target = Number(get("Ad target")?.match(/[\d.]+/)?.[0]);
  const matters = [
    get("Back for every ₹1 of ads") &&
      `Your ads brought back ₹${back} for every ₹1, ${back >= target ? "which meets" : "which is below"} your target of ₹${target}${back >= target ? "." : ", so part of that money could work harder elsewhere."}`,
    get("Main reason people didn't buy") &&
      `The main reason people didn't buy was "${get("Main reason people didn't buy")!.replace(/ \(\d+\)$/, "").toLowerCase()}". These are people who already wanted something from you.`,
    get("Next festival") && `The next festival is ${get("Next festival")}.`,
  ].filter(Boolean);
  const todo = facts.filter((f) => f.label.startsWith("Suggestion ")).map((f) => `- ${f.value}`);
  return brief(happened.filter(Boolean).join(" "), matters.join(" ") || "There isn't enough data yet to say more.", todo.join("\n") || "- Nothing stands out right now.");
}

export const brief = (happened: string, matters: string, todo: string) =>
  `What happened\n${happened}\n\nWhy it matters\n${matters}\n\nWhat to do\n${todo}`;

const FIGURE = /(₹\s?)?(\d(?:[\d,]*\d)?(?:\.\d+)?)\s?(%|x\b)?/g;

function figures(text: string) {
  return [...text.matchAll(FIGURE)].map((m) => ({
    shown: m[0].trim(),
    number: String(Number(m[2].replace(/,/g, ""))),
    kind: m[1] ? "₹" : m[3] === "%" ? "%" : "",
  }));
}

/** Figures in the text that aren't in the facts. A rupee amount must match a rupee amount, and a percentage a percentage. */
export function checkNumbers(text: string, facts: Fact[]): string[] {
  const known = new Set<string>();
  for (const f of facts) {
    for (const x of figures(`${f.label} ${f.value}`)) {
      known.add(x.kind + x.number);
      known.add(x.number);
    }
  }
  return [...new Set(figures(text).filter((x) => !known.has(x.kind + x.number)).map((x) => x.shown))];
}
