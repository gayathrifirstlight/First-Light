import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import ImportWizard from "./ImportWizard";

export const metadata = { title: "Import orders · First Light" };

export default async function ImportPage() {
  await requireUser();
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Bring in your orders and ads</h1>
      <p className="text-muted">
        Add your order sheet, your Shopify orders and your ad spend, and see them all together.
      </p>
      <div className="pt-4">
        <ImportWizard />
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
