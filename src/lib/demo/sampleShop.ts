// A made-up jewellery shop, so anyone can try First Light before adding their own
// data. Dates are worked out from today, and everything else is always the same.

import { addDays, daysBetween } from "../shop/dates";
import type { AdSpend, Enquiry, Product, Shop, ShopOrder } from "../shop/types";

const PRODUCTS = [
  { name: "Jhumka earrings", price: 899, weight: 5 },
  { name: "Layered necklace", price: 1499, weight: 3 },
  { name: "Beaded bracelet", price: 599, weight: 4 },
  { name: "Silver anklet", price: 1199, weight: 2 },
  { name: "Gift box", price: 2299, weight: 1 },
];

const CUSTOMERS = [
  "Ananya", "Riya", "Meera", "Kavya", "Sana", "Priya", "Isha", "Tara", "Neha", "Zoya", "Diya", "Aarti",
  "Pooja", "Sneha", "Nisha", "Lakshmi", "Farah", "Divya", "Anjali", "Ritu", "Maya", "Simran", "Leela", "Asha",
];

const CHANNELS = [
  { name: "Instagram", weight: 5 },
  { name: "Shopify", weight: 4 },
  { name: "WhatsApp", weight: 3 },
  { name: "Word of mouth", weight: 1 },
];

const DAYS = 90;

export function sampleShop(today: string): Shop {
  const random = seeded(7);
  const pick = <T extends { weight: number }>(list: T[], weightOf = (t: T) => t.weight): T => {
    let n = random() * list.reduce((s, t) => s + weightOf(t), 0);
    return list.find((t) => (n -= weightOf(t)) < 0) ?? list[list.length - 1];
  };

  const orders: ShopOrder[] = [];
  for (let ago = DAYS; ago >= 1; ago--) {
    const date = addDays(today, -ago);
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    const usual = Math.floor(random() * 2.4 + (weekend ? 1.2 : 0.3) + (DAYS - ago) / 90);
    const count = ago === 1 ? Math.max(usual, 2) : usual; // so the daily update has something to show
    for (let i = 0; i < count; i++) {
      // Layered necklaces take off in the last month.
      const product = pick(PRODUCTS, (p) => (p.name === "Layered necklace" && ago <= 30 ? p.weight * 2 : p.weight));
      const channel = pick(CHANNELS).name;
      // A few regulars buy often; the first four stop ordering two months in.
      const pool = ago > 50 ? CUSTOMERS : CUSTOMERS.slice(4);
      const customer = pool[Math.floor(random() ** 1.6 * pool.length)];
      const quantity = random() < 0.15 ? 2 : 1;
      const cancelled = random() < 0.03;
      const unpaid = channel !== "Shopify" && !cancelled && (ago <= 21 ? random() < 0.22 : random() < 0.01);
      const sent = ago > 4 && !unpaid && !(ago < 12 && random() < 0.1);
      orders.push({
        order_date: date,
        customer_name: customer,
        customer_contact: `@${customer.toLowerCase()}.sample`,
        channel,
        product: product.name,
        items: null,
        quantity,
        total_amount: product.price * quantity,
        payment_status: unpaid ? "unpaid" : "paid",
        delivery_status: sent ? "Sent" : "Not sent",
        status: cancelled ? "cancelled" : "active",
        review_notes: [],
      });
    }
  }

  const ads: AdSpend[] = [];
  const addAds = (campaign: string, fromAgo: number, perDay: number, back: number) => {
    for (let ago = fromAgo; ago >= 1; ago--) {
      const date = addDays(today, -ago);
      const spend = Math.round(perDay * (0.85 + random() * 0.3));
      const value = Math.round(spend * back * (0.7 + random() * 0.6));
      ads.push({
        campaign,
        date_start: date,
        date_end: date,
        spend,
        purchases: Math.round(value / 1100),
        purchase_value: value,
      });
    }
  };
  addAds("Necklace reel", 92, 180, 3.4);
  addAds("Festive sale", 28, 220, 0.8);

  // Every second Instagram or WhatsApp order of the last week, and all the earlier ones, began
  // as an enquiry. The rest asked and didn't buy. That keeps this page in step with the orders,
  // and makes the last week quiet enough for the slow-week alert.
  const enquiries: Enquiry[] = [];
  const REASONS = ["Price too high", "Stopped replying", "Price too high", "Delivery too slow", "Stopped replying", "Out of stock"];
  // More people come from ads once the second campaign starts.
  const source = (ago: number, otherwise: string) => (random() < (ago <= 28 ? 0.58 : 0.32) ? "Ad" : otherwise);
  const addEnquiry = (ago: number, e: Pick<Enquiry, "customer_name" | "channel" | "product" | "status" | "lost_reason">) =>
    enquiries.push({ id: `sample-${enquiries.length}`, enquiry_date: addDays(today, -ago), ...e });

  orders
    .filter((o) => o.status === "active" && (o.channel === "Instagram" || o.channel === "WhatsApp"))
    .forEach((o, i) => {
      const ago = daysBetween(o.order_date!, today);
      if (ago < 8 && i % 2) return;
      addEnquiry(ago, { customer_name: o.customer_name, channel: source(ago, o.channel!), product: o.product, status: "ordered", lost_reason: null });
    });
  for (let ago = DAYS; ago >= 1; ago--) {
    const count = ago < 8 ? Number(ago % 3 === 0) : 1 + Math.floor(random() * 3);
    for (let i = 0; i < count; i++) {
      const wanted = pick([...PRODUCTS, { name: "Bridal set", price: 0, weight: 3 }]).name;
      const open = ago < 5 || random() < 0.12;
      addEnquiry(ago, {
        customer_name: CUSTOMERS[Math.floor(random() * CUSTOMERS.length)],
        channel: source(ago, random() < 0.6 ? "Instagram" : "WhatsApp"),
        product: wanted,
        status: open ? "open" : "lost",
        lost_reason: open ? null : wanted === "Bridal set" ? "You don't make it yet" : REASONS[Math.floor(random() * REASONS.length)],
      });
    }
  }
  enquiries.sort((a, b) => a.enquiry_date.localeCompare(b.enquiry_date));

  // Stock was "counted" two weeks ago. The necklace is always nearly sold out today.
  const stock_on = addDays(today, -14);
  const soldSince = (name: string) =>
    orders.filter((o) => o.status === "active" && o.product === name && o.order_date! > stock_on).reduce((s, o) => s + o.quantity!, 0);
  const product = (name: string, making: number, packaging: number, shipping: number, other: number, left: number, rivals: number[]): Product => ({
    id: name,
    name,
    price: PRODUCTS.find((p) => p.name === name)!.price,
    making_cost: making,
    packaging_cost: packaging,
    shipping_cost: shipping,
    other_cost: other,
    stock: soldSince(name) + left,
    stock_on,
    competitors: rivals.map((price, i) => ({
      id: `${name}-${i}`,
      competitor: `Shop ${"ABC"[i]}`,
      price,
      checked_on: addDays(today, -4 - i * 3),
      claim: ["Free shipping", "Handmade, 7-day returns", "Cash on delivery"][i],
    })).concat(
      // Shop A dropped its necklace price since the check before.
      name === "Layered necklace" ? [{ id: "older", competitor: "Shop A", price: 1549, checked_on: addDays(today, -40), claim: "Free shipping" }] : [],
    ),
  });

  return {
    enquiries: enquiries.reverse(),
    products: [
      product("Beaded bracelet", 210, 25, 70, 90, 18, [549, 620, 650]),
      product("Gift box", 1240, 90, 120, 180, 9, [1799, 1899, 2100]),
      product("Jhumka earrings", 320, 30, 70, 110, 22, [999, 1150, 1299]),
      product("Layered necklace", 560, 40, 80, 190, 2, [1399, 1550, 1699]),
      product("Silver anklet", 690, 30, 70, 130, 11, [1099, 1250]),
    ],
    adTarget: 2.5,
    orderGoal: 70,
    name: "Marigold Studio",
    category: "handmade jewellery",
    orders: orders.sort((a, b) => daysBetween(a.order_date!, b.order_date!)),
    ads,
  };
}

/** A small repeatable random number generator (mulberry32). */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
