// Short WhatsApp messages for the seller to copy, change and send themselves.
// First Light never messages a customer. [Square brackets] are for the seller to fill in.

import { rupees } from "../format";
import { shortDate } from "./dates";
import type { Enquiry, ShopOrder } from "./types";

const hi = (name: string | null) => `Hi ${name?.trim() || "there"}`;

export const payment = (o: ShopOrder) =>
  `${hi(o.customer_name)}, thank you for your order${o.product ? ` of the ${o.product}` : ""}${o.order_date ? ` on ${shortDate(o.order_date)}` : ""}! ` +
  `Just a small reminder that ${o.total_amount === null || o.payment_status === "partial" ? "the payment" : rupees(o.total_amount)} is still pending. ` +
  "You can pay here: [your payment link]. Tell me if you need anything.";

export const delay = (o: ShopOrder) =>
  `${hi(o.customer_name)}, a quick update on your ${o.product ?? "order"}: it's taking a little longer than planned, and it will go out on [date]. ` +
  "Sorry for the wait, and thank you for your patience!";

export const followUp = (e: Pick<Enquiry, "customer_name" | "product">) =>
  `${hi(e.customer_name)}, thanks for asking about ${e.product ? `the ${e.product}` : "our pieces"}. Are you still interested? ` +
  "I'm happy to send more photos or answer any questions.";

export const feature = (product: string) =>
  `Hi! Our ${product} has been a favourite this month. Here's a closer look: [photo]. Reply here if you'd like one.`;

export const missYou = (name: string) =>
  `${hi(name)}, it's been a while! We have some new pieces I think you'd like: [photo or link]. Would you like me to keep one aside for you?`;
