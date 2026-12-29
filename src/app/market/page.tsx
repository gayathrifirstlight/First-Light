import MarketView from "@/components/shop/MarketView";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Market · First Light" };

export default async function MarketPage() {
  const { supabase, user } = await requireUser();
  const shop = await loadShop(supabase, user);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Market</h1>
        <p className="text-muted">What your buyers want, what others charge, and what&apos;s coming up.</p>
      </div>
      <MarketView shop={shop} today={todayInIndia()} base="" />
    </div>
  );
}
