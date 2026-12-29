import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { repeatCustomers } from "@/lib/shop/customers";
import { addDays, daysBetween, shortDate } from "@/lib/shop/dates";
import { festivalPlans, goalProgress } from "@/lib/shop/growth";
import { summarise } from "@/lib/shop/insights";
import { missYou } from "@/lib/shop/messages";
import { stockLeft } from "@/lib/shop/prices";
import type { Shop } from "@/lib/shop/types";
import { bandTitle, PictureBand } from "./Picture";
import ReadyMessage from "./ReadyMessage";

const QUIET_AFTER = 30;

/** Goal, repeat customers and festival plans. `goalForm` is left out in the sample shop. */
export default function GrowthView({ shop, today, goalForm }: { shop: Shop; today: string; goalForm?: ReactNode }) {
  const goal = goalProgress(shop, today);
  const everyone = repeatCustomers(shop);
  const isQuiet = (last: string) => daysBetween(last, today) > QUIET_AFTER;
  // The ones worth a message come first.
  const regulars = [...everyone.filter((c) => isQuiet(c.last)), ...everyone.filter((c) => !isQuiet(c.last))];
  const sellers = summarise(shop, { from: addDays(today, -59), to: today }).byProduct.slice(0, 3);
  const stock = new Map(shop.products.map((p) => [p.name.trim().toLowerCase(), stockLeft(shop, p)]));

  return (
    <div className="space-y-6">
      <PictureBand art="ember">
        <h2 className="text-sm">This month&apos;s goal</h2>
        {goal ? (
          <>
            <p className={bandTitle}>
              {goal.orders} of {goal.goal} orders
            </p>
            <div
              role="progressbar"
              aria-label="Orders towards your goal"
              aria-valuenow={goal.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-5 overflow-hidden rounded-full border-4 border-white bg-white"
            >
              <div className="h-full rounded-full bg-linear-to-r from-[#ffb26b] to-[#e2603f]" style={{ width: `${goal.percent}%` }} />
            </div>
            <p className="text-sm">
              {goal.orders >= goal.goal
                ? "You've reached it."
                : `${goal.goal - goal.orders} to go, with ${goal.daysLeft === 0 ? "today the last day" : `${goal.daysLeft} ${goal.daysLeft === 1 ? "day" : "days"} left after today`}.${goal.onCourseFor === null ? "" : ` At this pace you'd end the month on about ${goal.onCourseFor}.`}`}
            </p>
          </>
        ) : (
          <p className={bandTitle}>Pick how many orders you&apos;d like in a month, and see how you&apos;re doing against it.</p>
        )}
        {goalForm}
      </PictureBand>

      <section className="card space-y-3">
        <div>
          <h2 className="section-title">Repeat customers</h2>
          <p className="text-sm text-muted">
            {regulars.length === 0
              ? "People who order twice or more will show up here."
              : `${regulars.length} ${regulars.length === 1 ? "person has" : "people have"} ordered twice or more. Anyone quiet for over ${QUIET_AFTER} days comes first, with a message ready.`}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {regulars.slice(0, 12).map((c) => (
            <li key={c.name + c.last + c.total} className="space-y-1 py-3 text-sm">
              <div className="flex flex-wrap justify-between gap-x-4">
                <span className="font-medium">{c.name}</span>
                <span className="text-muted">
                  {c.count} orders, {rupees(c.total)}, last on {shortDate(c.last)}
                </span>
              </div>
              {isQuiet(c.last) && <ReadyMessage message={missYou(c.name)} />}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="section-title">Festival planner</h2>
          <p className="text-sm text-muted">Working back from each date. The gaps are a rule of thumb, so change them to suit how long you take.</p>
        </div>
        <div className="grid gap-3.5 md:grid-cols-2">
          {festivalPlans(today, 4).map((f) => (
            <article key={f.date} className="card space-y-3">
              <h3 className="font-semibold">
                {f.name} <span className="font-normal text-muted">around {shortDate(f.date)}</span>
              </h3>
              <ul className="space-y-2 text-sm">
                {f.steps.map((s) => (
                  <li key={s.what} className="flex justify-between gap-3">
                    <span>{s.what}</span>
                    <span className="whitespace-nowrap text-muted">{s.by < today ? "now" : `by ${shortDate(s.by)}`}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        {sellers.length > 0 && (
          <p className="text-sm">
            To feature, start from what&apos;s selling:{" "}
            {sellers
              .map((p) => {
                const left = stock.get(p.name.toLowerCase());
                return `${p.name} (${p.units} sold in 60 days${left === undefined || left === null ? "" : `, about ${left} left`})`;
              })
              .join(", ")}
            .
          </p>
        )}
      </section>
    </div>
  );
}
