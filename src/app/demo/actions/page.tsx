import { connection } from "next/server";
import BriefView from "@/components/shop/BriefView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { briefFromRules } from "@/lib/shop/brief";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoActionsPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">This week</h1>
      <BriefView brief={briefFromRules(sampleShop(today), today)} />
    </div>
  );
}
