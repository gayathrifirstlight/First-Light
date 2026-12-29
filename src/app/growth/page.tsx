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
        <h1 className="text-2xl font-semibold">Growth</h1>
        <p className="text-muted">Your goal, your best customers, and a plan for the next festivals.</p>
      </div>
      <GrowthView
        shop={shop}
        today={todayInIndia()}
        goalForm={
          !isDemoAccount(user) && (
            <form action={saveGoal} className="flex flex-wrap items-end gap-2 text-sm">
              <label>
                Orders I want each month
                <input key={shop.orderGoal} name="order_goal" type="number" min={1} max={100000} defaultValue={shop.orderGoal ?? ""} className="input w-32" />
              </label>
              <button className="btn-secondary py-1">Save goal</button>
            </form>
          )
        }
      />
    </div>
  );
}
