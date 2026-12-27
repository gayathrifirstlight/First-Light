import Link from "next/link";
import OverviewView from "@/components/shop/OverviewView";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Overview · First Light" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { supabase, user } = await requireUser();
  const [shop, { period }] = await Promise.all([loadShop(supabase, user), searchParams]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Hi, {shop.name}</h1>
      {shop.orders.length === 0 && shop.ads.length === 0 ? (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">Let&apos;s bring everything into one place</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Add the sheet where you keep your Instagram, WhatsApp and word-of-mouth orders.</li>
            <li>Add your Shopify orders, if you use Shopify.</li>
            <li>Add your ad spend, if you run ads.</li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <Link href="/import" className="btn">
              Add my first file
            </Link>
            <Link href="/demo" className="btn-secondary">
              Look at a sample shop first
            </Link>
          </div>
        </section>
      ) : (
        <OverviewView shop={shop} today={todayInIndia()} period={typeof period === "string" ? period : undefined} base="/dashboard" />
      )}
    </div>
  );
}
