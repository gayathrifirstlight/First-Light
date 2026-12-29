import Link from "next/link";
import MonthlyEditor from "@/components/shop/MonthlyEditor";
import { aiIsOn } from "@/lib/ai/client";
import { isDemoAccount } from "@/lib/demo/account";
import { sendingIsOn } from "@/lib/notify/channel";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { draftFromRules, lastMonth, monthlyFacts, monthName, type Fact } from "@/lib/shop/monthly";
import { requireUser } from "@/lib/supabase/server";
import { saveMonthly } from "./actions";
import WriteMonthly from "./WriteMonthly";

export const metadata = { title: "Monthly brief · First Light" };
export const maxDuration = 120; // writing with AI can take a while

type Saved = { month: string; source: string; facts: Fact[]; body: string; approved_at: string | null; sent_at: string | null; updated_at: string };

const when = (time: string) => new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function MonthlyPage() {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const month = lastMonth(today).from;
  const [shop, { data, error }] = await Promise.all([
    loadShop(supabase, user),
    supabase
      .from("monthly_briefs")
      .select("month, source, facts, body, approved_at, sent_at, updated_at")
      .order("month", { ascending: false })
      .limit(24)
      .returns<Saved[]>(),
  ]);
  if (error) throw new Error(`Couldn't load the monthly briefs: ${error.message}`);
  const saved = data.find((b) => b.month === month);
  const facts = saved?.facts ?? monthlyFacts(shop, today);
  const demo = isDemoAccount(user);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Monthly brief: {monthName(month)}</h1>
          <p className="text-muted">What happened, why it matters and what to do. Nothing goes out until you approve it.</p>
        </div>
        {shop.orders.length > 0 && !demo && !saved?.approved_at && aiIsOn() && <WriteMonthly again={saved?.source === "ai"} />}
      </div>
      {shop.orders.length === 0 ? (
        <p className="text-muted">
          Your brief appears once you&apos;ve{" "}
          <Link href="/import" className="text-brand underline">
            brought in some orders
          </Link>
          .
        </p>
      ) : (
        <MonthlyEditor
          text={saved?.body ?? draftFromRules(facts)}
          facts={facts}
          approved={!!saved?.approved_at}
          approveLabel={sendingIsOn() && !demo ? "Approve and email it to me" : "Approve"}
          save={demo ? undefined : saveMonthly.bind(null, month)}
        />
      )}
      {data.length > 0 && (
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Log</h2>
          <ul className="divide-y divide-line text-sm">
            {data.map((b) => (
              <li key={b.month} className="flex flex-wrap justify-between gap-3 py-2">
                <span>{monthName(b.month)}</span>
                <span className="text-muted">
                  {b.approved_at ? `Approved ${when(b.approved_at)}` : `Draft, changed ${when(b.updated_at)}`}
                  {b.sent_at ? `, emailed ${when(b.sent_at)}` : ", not emailed"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
