import { connection } from "next/server";
import OrdersView from "@/components/shop/OrdersView";
import { sampleShop } from "@/lib/demo/sampleShop";
import { todayInIndia } from "@/lib/shop/dates";

export default async function DemoOrdersPage() {
  await connection(); // dates are worked out from today
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Orders</h1>
      <OrdersView orders={sampleShop(todayInIndia()).orders} />
    </div>
  );
}
