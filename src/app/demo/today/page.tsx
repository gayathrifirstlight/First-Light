import { connection } from "next/server";
import DailyView from "@/components/shop/DailyView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { DAILY_TIME } from "@/lib/notify/channel";
import { dailyUpdate } from "@/lib/shop/daily";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoTodayPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">How yesterday went</h1>
        <p className="text-muted">With your own shop, this can also come by email every day {DAILY_TIME}.</p>
      </div>
      <DailyView update={dailyUpdate(sampleShop(today), today, null)} base="/demo" />
    </div>
  );
}
