import EnquiriesView from "@/components/shop/EnquiriesView";
import { EnquiryControls, EnquiryForm, LostReasons } from "@/components/shop/EnquiryForms";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";
import { addEnquiry, deleteEnquiry, updateEnquiry } from "./actions";

export const metadata = { title: "Enquiries · First Light" };

export default async function EnquiriesPage({ searchParams }: PageProps<"/enquiries">) {
  const { supabase, user } = await requireUser();
  const [shop, { error }] = await Promise.all([loadShop(supabase, user), searchParams]);
  const today = todayInIndia();
  const demo = isDemoAccount(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Enquiries</h1>
        <p className="text-muted">Add everyone who asks, even if they don&apos;t buy, to see what you&apos;re missing out on.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">That couldn&apos;t be saved. Please check it and try again.</p>}

      {demo ? (
        <p className="text-sm text-muted">The demo login is shared, so you can look around but not add enquiries.</p>
      ) : (
        <EnquiryForm shop={shop} today={today} action={addEnquiry} />
      )}

      <EnquiriesView shop={shop} today={today} edit={demo ? undefined : (e) => <EnquiryControls enquiry={e} update={updateEnquiry} remove={deleteEnquiry} />} />
      <LostReasons />
      <p className="text-sm text-muted">
        Marking someone as ordered doesn&apos;t add an order. Orders still come from your sheet or Shopify, so nothing is counted twice.
      </p>
    </div>
  );
}
