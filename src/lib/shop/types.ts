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

/** Someone who asked about something, whether or not they bought. */
export type Enquiry = {
  id: string;
  enquiry_date: string;
  customer_name: string | null;
  /** "Ad" means they came from a paid ad. */
  channel: string | null;
  product: string | null;
  status: "open" | "ordered" | "lost";
  lost_reason: string | null;
};

export type CompetitorPrice = { id: string; competitor: string; price: number; checked_on: string; claim: string | null };

export type Product = {
  id: string;
  name: string;
  price: number | null;
  /** Costs are per piece. Null means the seller hasn't filled it in. */
  making_cost: number | null;
  packaging_cost: number;
  shipping_cost: number;
  other_cost: number;
  /** How many there were at the end of stock_on. Null when stock isn't tracked. */
  stock: number | null;
  stock_on: string | null;
  competitors: CompetitorPrice[];
};

/** Everything First Light knows about one seller. */
export type Shop = {
  name: string;
  /** What they sell, e.g. "handmade jewellery". Used for market questions. */
  category: string | null;
  orders: ShopOrder[];
  ads: AdSpend[];
  enquiries: Enquiry[];
  products: Product[];
  /** ₹ back the seller wants for every ₹1 of ads. Null until they set it. */
  adTarget: number | null;
  /** Orders a month the seller is aiming for. */
  orderGoal: number | null;
};
