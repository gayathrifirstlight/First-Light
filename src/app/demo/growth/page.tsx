import GoalForm from "@/components/shop/GoalForm";
import GrowthView from "@/components/shop/GrowthView";
import { visitSample } from "@/lib/demo/visit";

import { saveGoal } from "../changes";

export default async function DemoGrowthPage() {
  const { today, shop } = await visitSample();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Growth</h1>
        <p className="text-muted">Your goal, your best customers, and a plan for the next festivals.</p>
      </div>
      <GrowthView shop={shop} today={today} goalForm={<GoalForm goal={shop.orderGoal} action={saveGoal} />} />
    </div>
  );
}
