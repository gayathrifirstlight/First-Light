import OverviewView from "@/components/shop/OverviewView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { actionsLeft } from "@/lib/shop/brief";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoPage({ searchParams }: PageProps<"/demo">) {
  const { period } = await searchParams;
  const today = todayInIndia();
  const shop = sampleShop(today);
  return (
    <div className="space-y-6">
      <h1 className="page-title">Today</h1>
      <OverviewView
        shop={shop}
        today={today}
        period={typeof period === "string" ? period : undefined}
        base="/demo"
        actions={actionsLeft(shop, today, null)}
      />
    </div>
  );
}
