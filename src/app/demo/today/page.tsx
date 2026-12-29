import DailyView from "@/components/shop/DailyView";
import { visitSample } from "@/lib/demo/visit";
import { DAILY_TIME } from "@/lib/notify/channel";
import { dailyUpdate } from "@/lib/shop/daily";

export default async function DemoTodayPage() {
  const { today, shop, week } = await visitSample();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">How yesterday went</h1>
        <p className="text-muted">With your own shop, this can also come by email every day {DAILY_TIME}.</p>
      </div>
      <DailyView update={dailyUpdate(shop, today, week)} base="/demo" />
    </div>
  );
}
