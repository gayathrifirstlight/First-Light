import OverviewView from "@/components/shop/OverviewView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoPage({ searchParams }: PageProps<"/demo">) {
  const { period } = await searchParams;
  const today = todayInIndia();
  const shop = sampleShop(today);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Hi, {shop.name}</h1>
      <OverviewView shop={shop} today={today} period={typeof period === "string" ? period : undefined} base="/demo" />
    </div>
  );
}
