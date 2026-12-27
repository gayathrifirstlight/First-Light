import Link from "next/link";
import OrdersView from "@/components/shop/OrdersView";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Orders · First Light" };

export default async function OrdersPage() {
  const { supabase, user } = await requireUser();
  const { orders } = await loadShop(supabase, user);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Link href="/import" className="btn">
          Import more
        </Link>
      </div>
      {orders.length === 0 ? <p className="text-muted">No orders yet. Import a file to get started.</p> : <OrdersView orders={orders} />}
    </div>
  );
}
