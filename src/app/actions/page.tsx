import Link from "next/link";
import BriefView from "@/components/shop/BriefView";
import { aiIsOn } from "@/lib/ai/client";
import { briefFromRules } from "@/lib/shop/brief";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop, loadWeek } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { setActionStatus } from "./actions";
import WriteBrief from "./WriteBrief";

export const metadata = { title: "This week · First Light" };
export const maxDuration = 120; // writing the list with AI can take a while

export default async function ActionsPage() {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const [shop, saved] = await Promise.all([loadShop(supabase, user), loadWeek(supabase, user, today)]);

  const byAi = saved?.source === "ai";
  // The plain-rules version is free to work out, so it always uses the latest orders.
  const brief = byAi ? saved.content : briefFromRules(shop, today);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">This week</h1>
        {aiIsOn() && shop.orders.length > 0 && <WriteBrief auto={!saved} />}
      </div>
      {shop.orders.length === 0 ? (
        <p className="text-muted">
          Your weekly list appears once you&apos;ve{" "}
          <Link href="/import" className="text-brand underline">
            brought in some orders
          </Link>
          .
        </p>
      ) : (
        <BriefView brief={brief} statuses={saved?.action_status} onStatus={setActionStatus} />
      )}
    </div>
  );
}
