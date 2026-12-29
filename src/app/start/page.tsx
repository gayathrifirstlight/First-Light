import SetupList, { TemplateLink } from "@/components/shop/SetupList";
import { wantsDaily } from "@/lib/notify/daily";
import { setupSteps } from "@/lib/shop/growth";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Set up · First Light" };

export default async function StartPage() {
  const { supabase, user } = await requireUser();
  const steps = setupSteps(await loadShop(supabase, user), wantsDaily(user));
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Set up your shop</h1>
        <p className="text-muted">
          {steps.filter((s) => s.done).length} of {steps.length} done. Do them in any order, and skip what you don&apos;t need.
        </p>
      </div>
      <SetupList steps={steps} />
      <TemplateLink />
    </div>
  );
}
