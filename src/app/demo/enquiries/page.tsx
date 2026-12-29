import EnquiriesView from "@/components/shop/EnquiriesView";
import { EnquiryControls, EnquiryForm, LostReasons } from "@/components/shop/EnquiryForms";
import { sampleError } from "@/lib/demo/errors";
import { visitSample } from "@/lib/demo/visit";
import { addEnquiry, deleteEnquiry, updateEnquiry } from "../changes";

export default async function DemoEnquiriesPage({ searchParams }: PageProps<"/demo/enquiries">) {
  const [{ today, shop }, { error }] = await Promise.all([visitSample(), searchParams]);
  const problem = sampleError(error);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Enquiries</h1>
        <p className="text-muted">Everyone who asked, and whether they bought. Add one and watch the numbers change.</p>
      </div>
      {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
      <EnquiryForm shop={shop} today={today} action={addEnquiry} />
      <EnquiriesView shop={shop} today={today} edit={(e) => <EnquiryControls enquiry={e} update={updateEnquiry} remove={deleteEnquiry} />} />
      <LostReasons />
    </div>
  );
}
