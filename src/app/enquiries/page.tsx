import EnquiriesView from "@/components/shop/EnquiriesView";
import { isDemoAccount } from "@/lib/demo/account";
import { ENQUIRY_CHANNELS, LOST_REASONS } from "@/lib/shop/constants";
import { todayInIndia } from "@/lib/shop/dates";
import { demand } from "@/lib/shop/enquiries";
import { loadShop } from "@/lib/shop/load";
import type { Enquiry } from "@/lib/shop/types";
import { requireUser } from "@/lib/supabase/server";
import { addEnquiry, deleteEnquiry, updateEnquiry } from "./actions";

export const metadata = { title: "Enquiries · First Light" };

export default async function EnquiriesPage({ searchParams }: PageProps<"/enquiries">) {
  const { supabase, user } = await requireUser();
  const [shop, { error }] = await Promise.all([loadShop(supabase, user), searchParams]);
  const today = todayInIndia();
  const demo = isDemoAccount(user);
  const products = [...new Set([...shop.products.map((p) => p.name), ...demand(shop.enquiries).map((d) => d.product)])].slice(0, 50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Enquiries</h1>
        <p className="text-muted">Add everyone who asks, even if they don&apos;t buy, to see what you&apos;re missing out on.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">That couldn&apos;t be saved. Please check it and try again.</p>}

      {demo ? (
        <p className="text-sm text-muted">The demo login is shared, so you can look around but not add enquiries.</p>
      ) : (
        <form action={addEnquiry} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <label className="block text-sm">
            Date
            <input type="date" name="enquiry_date" required max={today} defaultValue={today} className="input" />
          </label>
          <label className="block text-sm">
            Who asked?
            <input name="customer_name" maxLength={100} placeholder="Name or handle" className="input" />
          </label>
          <label className="block text-sm">
            About what?
            <input name="product" maxLength={100} list="products" className="input" />
          </label>
          <label className="block text-sm">
            Where from?
            <select name="channel" className="input">
              {ENQUIRY_CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button className="btn">Add enquiry</button>
          <datalist id="products">
            {products.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </form>
      )}

      <EnquiriesView shop={shop} today={today} edit={demo ? undefined : (e) => <EnquiryControls enquiry={e} />} />
      <datalist id="reasons">
        {LOST_REASONS.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      <p className="text-sm text-muted">
        Marking someone as ordered doesn&apos;t add an order. Orders still come from your sheet or Shopify, so nothing is counted twice.
      </p>
    </div>
  );
}

function EnquiryControls({ enquiry: e }: { enquiry: Enquiry }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The key makes the form show the saved values again after each change. */}
      <form key={`${e.status}-${e.lost_reason}`} action={updateEnquiry.bind(null, e.id)} className="flex flex-wrap items-center gap-2">
        <select name="status" defaultValue={e.status} aria-label="What happened" className="input mt-0 w-auto">
          <option value="open">Still open</option>
          <option value="ordered">Ordered</option>
          <option value="lost">Didn&apos;t buy</option>
        </select>
        <input
          name="lost_reason"
          list="reasons"
          maxLength={100}
          defaultValue={e.lost_reason ?? ""}
          placeholder="Why not?"
          aria-label="Why they didn't buy"
          className="input mt-0 w-36"
        />
        <button className="btn-secondary py-1">Save</button>
      </form>
      <form action={deleteEnquiry.bind(null, e.id)}>
        <button className="text-muted underline">Remove</button>
      </form>
    </div>
  );
}
