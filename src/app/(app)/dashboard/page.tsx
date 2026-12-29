import Link from "next/link";
import OverviewView from "@/components/shop/OverviewView";
import { TemplateLink } from "@/components/shop/SetupList";
import { wantsDaily } from "@/lib/notify/daily";
import { setupSteps } from "@/lib/shop/growth";
import { actionsLeft } from "@/lib/shop/brief";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop, loadWeek } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Today · First Light" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { supabase, user } = await requireUser();
  const today = todayInIndia();
  const [shop, week, { period }] = await Promise.all([loadShop(supabase, user), loadWeek(supabase, user, today), searchParams]);
  const steps = setupSteps(shop, wantsDaily(user));
  const done = steps.filter((s) => s.done).length;

  return (
    <div className="space-y-6">
      <h1 className="page-title">Today</h1>
      {shop.orders.length === 0 && shop.ads.length === 0 ? (
        <section className="card space-y-4">
          <h2 className="section-title">Let&apos;s bring everything into one place</h2>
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
            <Link href="/start" className="btn-secondary">
              See all the steps
            </Link>
          </div>
          <TemplateLink />
        </section>
      ) : (
        <>
          {done < steps.length && (
            <p className="text-sm">
              <Link href="/start" className="text-brand underline">
                Finish setting up
              </Link>{" "}
              <span className="text-muted">
                ({done} of {steps.length} done)
              </span>
            </p>
          )}
          <OverviewView
            shop={shop}
            today={today}
            period={typeof period === "string" ? period : undefined}
            base=""
            actions={actionsLeft(shop, today, week)}
          />
        </>
      )}
    </div>
  );
}
