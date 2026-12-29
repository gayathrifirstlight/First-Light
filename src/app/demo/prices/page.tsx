import { connection } from "next/server";
import PriceCalculator from "@/components/shop/PriceCalculator";
import PricesView from "@/components/shop/PricesView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoPricesPage() {
  await connection(); // dates are worked out from today
  const today = todayInIndia();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Prices</h1>
        <p className="text-muted">Your price against others, and what each sale leaves you.</p>
      </div>
      <PriceCalculator />
      <PricesView shop={sampleShop(today)} today={today} />
    </div>
  );
}
