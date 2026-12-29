"use server";

import { revalidatePath } from "next/cache";
import { aiIsOn } from "@/lib/ai/client";
import { researchMarket } from "@/lib/ai/market";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { requireUser } from "@/lib/supabase/server";

const WAIT_HOURS = 24; // between checks, because each one runs several web searches

/** Claude searches the web for this seller's category and saves what it found. */
export async function checkMarket(): Promise<{ message?: string }> {
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) return { message: "The demo login can't change this." };
  if (!aiIsOn()) return { message: "The AI isn't switched on yet." };
  const shop = await loadShop(supabase, user);
  if (!shop.category) return { message: "Say what you sell under Settings first." };

  const { data: saved, error: failed } = await supabase.from("market_reports").select("updated_at").maybeSingle();
  if (failed) {
    console.error(failed);
    return { message: "This isn't set up yet. The latest database step needs to be run (see SETUP.md)." };
  }
  if (saved && Date.now() - Date.parse(saved.updated_at) < WAIT_HOURS * 3600000) return { message: "You can check again once a day." };

  try {
    const report = await researchMarket(shop, todayInIndia());
    const { error } = await supabase.from("market_reports").upsert({ user_id: user.id, report, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  } catch (err) {
    console.error("Checking the market failed:", err);
    return { message: "Couldn't check the market just now. Please try again in a few minutes." };
  }
  revalidatePath("/market");
  return {};
}
