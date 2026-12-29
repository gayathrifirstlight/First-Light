import { connection } from "next/server";
import GrowthView from "@/components/shop/GrowthView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoGrowthPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Growth</h1>
        <p className="text-muted">Your goal, your best customers, and a plan for the next festivals.</p>
      </div>
      <GrowthView shop={sampleShop(today)} today={today} />
    </div>
  );
}
