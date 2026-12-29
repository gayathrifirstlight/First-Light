import MarketView from "@/components/shop/MarketView";
import { sampleMarket } from "@/lib/demo/sampleMarket";
import { visitSample } from "@/lib/demo/visit";

export default async function DemoMarketPage() {
  const { today, shop } = await visitSample();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Market</h1>
        <p className="text-muted">What&apos;s happening around your shop, and what it means for you.</p>
      </div>
      <MarketView shop={shop} today={today} base="/demo" report={sampleMarket(today)} />
    </div>
  );
}
