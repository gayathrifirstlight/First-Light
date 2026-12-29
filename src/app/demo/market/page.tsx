import { connection } from "next/server";
import MarketView from "@/components/shop/MarketView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoMarketPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Market</h1>
        <p className="text-muted">What your buyers want, what others charge, and what&apos;s coming up.</p>
      </div>
      <MarketView shop={sampleShop(today)} today={today} base="/demo" />
    </div>
  );
}
