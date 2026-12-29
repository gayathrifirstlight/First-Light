// The goal tracker, festival planner and setup steps.

import { addDays, daysBetween } from "./dates";
import { upcomingFestivals } from "./festivals";
import { summarise } from "./insights";
import type { Shop } from "./types";

export type GoalProgress = { goal: number; orders: number; percent: number; daysLeft: number; /** Null in the first days of a month, when it would only be a guess. */
  onCourseFor: number | null;
};

export function goalProgress(shop: Shop, today: string): GoalProgress | null {
  if (!shop.orderGoal) return null;
  const from = `${today.slice(0, 8)}01`;
  const nextMonth = `${addDays(from, 31).slice(0, 8)}01`;
  const orders = summarise(shop, { from, to: today }).orders;
  const gone = daysBetween(from, today) + 1;
  const length = daysBetween(from, nextMonth);
  return {
    goal: shop.orderGoal,
    orders,
    percent: Math.min(100, Math.round((orders / shop.orderGoal) * 100)),
    daysLeft: length - gone,
    onCourseFor: gone < 7 ? null : Math.round((orders / gone) * length),
  };
}

export type FestivalPlan = { name: string; date: string; steps: { what: string; by: string }[] };

/** Working back from each festival. The gaps are a rule of thumb, and the page says so. */
export function festivalPlans(today: string, count = 3): FestivalPlan[] {
  return upcomingFestivals(today, count).map(({ name, date }) => ({
    name,
    date,
    steps: [
      { what: "Choose what to feature and order materials", by: addDays(date, -45) },
      { what: "Start posting and ads", by: addDays(date, -21) },
      { what: "Tell buyers the last day to order", by: addDays(date, -10) },
      { what: "Send the last orders out", by: addDays(date, -5) },
    ],
  }));
}

export type SetupStep = { title: string; detail: string; href: string; done: boolean };

export function setupSteps(shop: Shop, seesDaily: boolean): SetupStep[] {
  return [
    { title: "Say what you sell", detail: "It makes market answers useful.", href: "/settings", done: !!shop.category },
    { title: "Bring in your orders", detail: "Upload your sheet or Shopify export, or start from the template.", href: "/import", done: shop.orders.length > 0 },
    { title: "Add your ad spend", detail: "Download a report from Meta Ads Manager. Skip this if you don't run ads.", href: "/import", done: shop.ads.length > 0 },
    { title: "Log your first enquiry", detail: "Add who asked and what about.", href: "/enquiries", done: shop.enquiries.length > 0 },
    { title: "Add a product and two competitor prices", detail: "See if you're priced lower, fair or higher.", href: "/prices", done: shop.products.some((p) => p.competitors.length >= 2) },
    { title: "Set a goal for the month", detail: "Pick how many orders you're aiming for.", href: "/growth", done: !!shop.orderGoal },
    { title: "Check your daily update", detail: "Make sure it's switched on.", href: "/settings", done: seesDaily },
  ];
}
