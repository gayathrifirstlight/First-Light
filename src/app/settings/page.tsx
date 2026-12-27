import Link from "next/link";
import { shopProfile } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { deleteMyData, saveProfile } from "./actions";

export const metadata = { title: "Settings · First Light" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { user } = await requireUser();
  const { category } = shopProfile(user);
  const { saved, deleted, error } = await searchParams;

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      {saved && <p role="status" className="text-sm text-green-700">Saved.</p>}
      {deleted && <p role="status" className="text-sm text-green-700">All your data has been deleted.</p>}
      {error && <p role="alert" className="text-sm text-red-700">That didn&apos;t work. Please try again.</p>}

      <form action={saveProfile} className="card space-y-4">
        <h2 className="text-lg font-semibold">Your business</h2>
        <label className="block text-sm">
          Business name
          <input name="business_name" className="input" maxLength={100} defaultValue={user.user_metadata?.business_name ?? ""} />
        </label>
        <label className="block text-sm">
          What do you sell?
          <input name="category" className="input" maxLength={100} placeholder="e.g. handmade jewellery" defaultValue={category ?? ""} />
        </label>
        <button className="btn">Save</button>
      </form>

      <section className="card space-y-2">
        <h2 className="text-lg font-semibold">Google Sheet</h2>
        <p className="text-sm text-muted">Connect your order sheet once and new orders show up by themselves.</p>
        <Link href="/sheets" className="btn-secondary">
          Google Sheet connection
        </Link>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="text-sm text-muted">
          First Light only shows your data to you.{" "}
          <Link href="/privacy" className="text-brand underline">
            How your data is used
          </Link>
        </p>
        <details>
          <summary className="cursor-pointer text-sm text-red-700">Delete all my data</summary>
          <form action={deleteMyData} className="mt-3 space-y-3">
            <p className="text-sm">
              This removes every order, ad report, weekly list, chat and Google Sheet connection from First Light. It
              can&apos;t be undone. Your own files, Shopify and ads aren&apos;t touched, and your login stays.
            </p>
            <button className="btn-secondary border-red-300 text-red-700">Yes, delete everything</button>
          </form>
        </details>
      </section>
    </div>
  );
}
