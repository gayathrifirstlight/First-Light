import GoalForm from "@/components/shop/GoalForm";
import GrowthView from "@/components/shop/GrowthView";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { saveGoal } from "./actions";

export const metadata = { title: "Growth · First Light" };

export default async function GrowthPage() {
  const { supabase, user } = await requireUser();
  const shop = await loadShop(supabase, user);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Growth</h1>
        <p className="text-muted">Your goal, your best customers, and a plan for the next festivals.</p>
      </div>
      <GrowthView
        shop={shop}
        today={todayInIndia()}
        goalForm={!isDemoAccount(user) && <GoalForm goal={shop.orderGoal} action={saveGoal} />}
      />
    </div>
  );
}
