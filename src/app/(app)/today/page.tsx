import Link from "next/link";
import DailyView from "@/components/shop/DailyView";
import { isDemoAccount } from "@/lib/demo/account";
import { DAILY_TIME, sendingIsOn } from "@/lib/notify/channel";
import { wantsDaily } from "@/lib/notify/daily";
import { dailyUpdate } from "@/lib/shop/daily";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop, loadWeek } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { emailMeNow } from "./actions";

export const metadata = { title: "Yesterday · First Light" };

const RESULTS: Record<string, string> = {
  sent: "Sent. It should reach your inbox in a minute or two.",
  already: "You've already had one by email today. The next one comes tomorrow.",
  failed: "The email couldn't be sent just now. Please try again later.",
};

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const [shop, week, { email }] = await Promise.all([loadShop(supabase, user), loadWeek(supabase, user, today), searchParams]);
  const result = typeof email === "string" ? RESULTS[email] : undefined;

  if (shop.orders.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="page-title">How yesterday went</h1>
        <p className="text-muted">
          Your daily update starts once you&apos;ve{" "}
          <Link href="/import" className="text-brand underline">
            brought in some orders
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="page-title">How yesterday went</h1>
      {result && <p role="status" className="card text-sm">{result}</p>}
      <DailyView update={dailyUpdate(shop, today, week)} base="" />
      {sendingIsOn() && !isDemoAccount(user) && (
        <form action={emailMeNow} className="flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
          <p className="text-muted">
            {wantsDaily(user) ? `This also goes to ${user.email} every day ${DAILY_TIME}.` : "The daily email is switched off."}{" "}
            <Link href="/settings" className="text-brand underline">
              Change
            </Link>
          </p>
          <button className="btn-secondary">Email me today&apos;s now</button>
        </form>
      )}
    </div>
  );
}
