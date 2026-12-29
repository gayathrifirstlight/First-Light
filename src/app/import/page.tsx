import Link from "next/link";
import { isDemoAccount } from "@/lib/demo/account";
import { requireUser } from "@/lib/supabase/server";
import { TemplateLink } from "@/components/shop/SetupList";
import ImportWizard from "./ImportWizard";

export const metadata = { title: "Import orders · First Light" };

export default async function ImportPage() {
  const { user } = await requireUser();
  if (isDemoAccount(user)) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Bring in your orders and ads</h1>
        <p className="text-muted">
          The demo login is shared and always shows the sample shop, so you can&apos;t add your own data here. Log out and
          sign up to use your own.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Bring in your orders and ads</h1>
      <p className="text-muted">
        Add your order sheet, your Shopify orders and your ad spend, and see them all together.
      </p>
      <div className="pt-4">
        <ImportWizard />
      </div>
      <div className="pt-2">
        <TemplateLink />
      </div>
      <p className="pt-2 text-sm text-muted">
        Keep your orders in a Google Sheet?{" "}
        <Link href="/sheets" className="text-brand underline">
          Connect it once
        </Link>{" "}
        and new orders show up by themselves.
      </p>
    </div>
  );
}
