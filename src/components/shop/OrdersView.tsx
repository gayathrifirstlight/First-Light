import type { ShopOrder } from "@/lib/shop/types";
import OrdersTable from "./OrdersTable";

const MAX = 500;

/** The order list, newest first. */
export default function OrdersView({ orders }: { orders: ShopOrder[] }) {
  return (
    <div className="space-y-3">
      <div className="card py-3 sm:py-4">
        <OrdersTable orders={orders.slice(0, MAX)} />
      </div>
      {orders.length > MAX && (
        <p className="text-sm text-muted">
          Showing the newest {MAX} of {orders.length} orders. All of them are counted in your numbers.
        </p>
      )}
    </div>
  );
}
