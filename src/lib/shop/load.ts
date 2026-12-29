import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isDemoAccount } from "../demo/account";
import { sampleShop } from "../demo/sampleShop";
import type { SavedWeek } from "./daily";
import { mondayOf, todayInIndia } from "./dates";
import type { AdSpend, Enquiry, Product, Shop, ShopOrder } from "./types";

const PAGE = 1000; // Supabase returns at most this many rows at a time

/** Everything First Light holds for one seller. */
export async function loadShop(supabase: SupabaseClient, user: User): Promise<Shop> {
  if (isDemoAccount(user)) return sampleShop(todayInIndia());
  const [orders, ads, enquiries, products] = await Promise.all([
    allRows<ShopOrder>((from, to) =>
      supabase
        .from("orders")
        .select(
          "order_date, customer_name, customer_contact, channel, product, items, quantity, total_amount, payment_status, delivery_status, status, review_notes",
        )
        .eq("user_id", user.id) // the daily update runs with a key that can see every seller
        .order("order_date", { ascending: false, nullsFirst: false })
        .order("id")
        .range(from, to),
    ),
    allRows<AdSpend>((from, to) =>
      supabase
        .from("ad_spend")
        .select("campaign, date_start, date_end, spend, purchases, purchase_value")
        .eq("user_id", user.id)
        .order("date_start", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    allRows<Enquiry>((from, to) =>
      supabase
        .from("enquiries")
        .select("id, enquiry_date, customer_name, channel, product, status, lost_reason")
        .eq("user_id", user.id)
        .order("enquiry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    allRows<Product>((from, to) =>
      supabase
        .from("products")
        .select(
          "id, name, price, making_cost, packaging_cost, shipping_cost, other_cost, stock, stock_on, competitors:competitor_prices(id, competitor, price, checked_on, claim)",
        )
        .eq("user_id", user.id)
        .order("name")
        .order("id")
        .range(from, to),
    ),
  ]);
  return { ...shopProfile(user), orders, ads, enquiries, products };
}

/** This week's saved list, if there is one. */
export async function loadWeek(supabase: SupabaseClient, user: User, today: string): Promise<SavedWeek | null> {
  const { data, error } = await supabase
    .from("weekly_briefs")
    .select("source, content, action_status")
    .eq("user_id", user.id)
    .eq("week_start", mondayOf(today))
    .maybeSingle<SavedWeek>();
  if (error) throw new Error(`Couldn't load the weekly list: ${error.message}`);
  return data;
}

export function shopProfile(user: User): Pick<Shop, "name" | "category" | "adTarget" | "orderGoal"> {
  if (isDemoAccount(user)) {
    const { name, category, adTarget, orderGoal } = sampleShop(todayInIndia());
    return { name, category, adTarget, orderGoal };
  }
  return {
    name: (user.user_metadata?.business_name as string | undefined) || "your business",
    category: (user.user_metadata?.category as string | undefined) || null,
    adTarget: Number(user.user_metadata?.ad_target) || null,
    orderGoal: Number(user.user_metadata?.order_goal) || null,
  };
}

async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`Couldn't load the shop's data: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}
