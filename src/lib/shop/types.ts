import type { OrderItem } from "../import/exports";
import type { OrderStatus, PaymentStatus } from "../import/types";

/** An order as the overview, action list and chat see it. */
export type ShopOrder = {
  order_date: string | null; // YYYY-MM-DD
  customer_name: string | null;
  customer_contact: string | null;
  channel: string | null;
  product: string | null;
  items: OrderItem[] | null;
  quantity: number | null;
  total_amount: number | null;
  payment_status: PaymentStatus;
  delivery_status: string | null;
  status: OrderStatus;
  review_notes: string[];
};

export type AdSpend = {
  campaign: string;
  date_start: string;
  date_end: string;
  spend: number;
  purchases: number | null;
  purchase_value: number | null;
};

/** Everything First Light knows about one seller. */
export type Shop = {
  name: string;
  /** What they sell, e.g. "handmade jewellery". Used for market questions. */
  category: string | null;
  orders: ShopOrder[];
  ads: AdSpend[];
};
