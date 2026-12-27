import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AdSpend, Shop, ShopOrder } from "./types";

const PAGE = 1000; // Supabase returns at most this many rows at a time

/** Everything First Light holds for the signed-in seller. */
export async function loadShop(supabase: SupabaseClient, user: User): Promise<Shop> {
  const [orders, ads] = await Promise.all([
    allRows<ShopOrder>((from, to) =>
      supabase
        .from("orders")
        .select(
          "order_date, customer_name, customer_contact, channel, product, items, quantity, total_amount, payment_status, delivery_status, status, review_notes",
        )
        .order("order_date", { ascending: false, nullsFirst: false })
        .order("id")
        .range(from, to),
    ),
    allRows<AdSpend>((from, to) =>
      supabase
        .from("ad_spend")
        .select("campaign, date_start, date_end, spend, purchases, purchase_value")
        .order("date_start", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  ]);
  return { ...shopProfile(user), orders, ads };
}

export function shopProfile(user: User): Pick<Shop, "name" | "category"> {
  return {
    name: (user.user_metadata?.business_name as string | undefined) || "your business",
    category: (user.user_metadata?.category as string | undefined) || null,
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
