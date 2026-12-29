import OverviewView from "@/components/shop/OverviewView";
import { visitSample } from "@/lib/demo/visit";
import { actionsLeft } from "@/lib/shop/brief";

export default async function DemoPage({ searchParams }: PageProps<"/demo">) {
  const { period } = await searchParams;
  const { today, shop, week } = await visitSample();
  return (
    <div className="space-y-6">
      <h1 className="page-title">Today</h1>
      <OverviewView
        shop={shop}
        today={today}
        period={typeof period === "string" ? period : undefined}
        base="/demo"
        actions={actionsLeft(shop, today, week)}
      />
    </div>
  );
}
