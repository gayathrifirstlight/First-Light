import Link from "next/link";
import { connection } from "next/server";
import SetupList, { TemplateLink } from "@/components/shop/SetupList";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";
import { setupSteps } from "@/lib/shop/growth";

export default async function DemoStartPage() {
  await connection();
  const empty = { ...sampleShop(todayInIndia()), category: null, orders: [], ads: [], enquiries: [], products: [], orderGoal: null };
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Setting up your own shop</h1>
        <p className="text-muted">This is the checklist a new founder gets. It ticks itself off as they go.</p>
      </div>
      <SetupList steps={setupSteps(empty, true)} links={false} />
      <TemplateLink />
      <Link href="/signup" className="btn">
        Start with my own data
      </Link>
    </div>
  );
}
