import Link from "next/link";
import MarketView from "@/components/shop/MarketView";
import { aiIsOn } from "@/lib/ai/client";
import { isDemoAccount } from "@/lib/demo/account";
import { sampleMarket } from "@/lib/demo/sampleMarket";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { MarketReport } from "@/lib/shop/marketReport";
import { requireUser } from "@/lib/supabase/server";
import CheckMarket from "./CheckMarket";

export const metadata = { title: "Market · First Light" };
export const maxDuration = 300; // searching the web can take a few minutes

export default async function MarketPage() {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const demo = isDemoAccount(user);
  const [shop, { data, error }] = await Promise.all([loadShop(supabase, user), supabase.from("market_reports").select("report").maybeSingle()]);
  if (error) console.error("Loading the market report failed:", error); // the rest of the page still works
  const report = demo ? sampleMarket(today) : (MarketReport.safeParse(data?.report).data ?? null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Market</h1>
        <p className="text-muted">What&apos;s happening around your shop, and what it means for you.</p>
      </div>
      <MarketView
        shop={shop}
        today={today}
        base=""
        report={report}
        check={
          demo ? null : !aiIsOn() ? (
            <p className="text-sm">This starts once the AI is switched on.</p>
          ) : shop.category ? (
            <CheckMarket again={!!report} />
          ) : (
            <Link href="/settings" className="btn">
              Say what you sell first
            </Link>
          )
        }
      />
    </div>
  );
}
