import { connection } from "next/server";
import EnquiriesView from "@/components/shop/EnquiriesView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoEnquiriesPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Enquiries</h1>
        <p className="text-muted">Everyone who asked, and whether they bought. In your own shop you add each one in a few seconds.</p>
      </div>
      <EnquiriesView shop={sampleShop(today)} today={today} />
    </div>
  );
}
