import Link from "next/link";
import OrdersView from "@/components/shop/OrdersView";
import { visitSample } from "@/lib/demo/visit";

export default async function DemoOrdersPage() {
  const { shop } = await visitSample();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Orders</h1>
        <Link href="/demo/import" className="btn">
          Import more
        </Link>
      </div>
      <OrdersView orders={shop.orders} />
    </div>
  );
}
