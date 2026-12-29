import Link from "next/link";
import SetupList, { TemplateLink } from "@/components/shop/SetupList";
import { visitSample } from "@/lib/demo/visit";
import { setupSteps } from "@/lib/shop/growth";
import { supabaseConfig } from "@/lib/supabase/config";

export default async function DemoStartPage() {
  const { shop, edits } = await visitSample();
  // As a new founder sees it: only what this visitor has tried is ticked off.
  const fresh = {
    ...shop,
    orders: edits.orders.length ? shop.orders : [],
    enquiries: edits.enquiries.length ? shop.enquiries : [],
    products: edits.products.length || edits.prices.length ? shop.products : [],
    orderGoal: edits.goal ?? null,
  };
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Setting up a shop</h1>
        <p className="text-muted">The checklist a new founder gets. Try a step and it ticks itself off.</p>
      </div>
      <SetupList steps={setupSteps(fresh, true)} base="/demo" />
      <TemplateLink />
      {supabaseConfig() && (
        <Link href="/signup" className="btn">
          Start with my own data
        </Link>
      )}
    </div>
  );
}
