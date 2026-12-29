"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

export async function saveProfile(formData: FormData) {
  const { supabase } = await requireUser();
  const target = Number(formData.get("ad_target"));
  const field = (name: string) => String(formData.get(name) ?? "").trim().slice(0, 100);
  const { error } = await supabase.auth.updateUser({
    data: { business_name: field("business_name"), category: field("category"), ad_target: target > 0 && target <= 100 ? target : null },
  });
  if (error) console.error("Saving settings failed:", error);
  revalidatePath("/", "layout");
  redirect(error ? "/settings?error=1" : "/settings?saved=1");
}

/** Switches the daily update email on or off. */
export async function saveDaily(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ data: { daily_update: formData.get("daily_update") === "on" } });
  if (error) console.error("Saving the daily update setting failed:", error);
  redirect(error ? "/settings?error=1" : "/settings?saved=1");
}

/** Removes everything the seller has put into First Light. The login itself stays. */
export async function deleteMyData() {
  const { supabase, user } = await requireUser();
  let failed = false;
  for (const table of ["orders", "sheet_connections", "imports", "ad_spend", "weekly_briefs", "chat_messages", "enquiries", "products", "monthly_briefs", "market_reports"]) {
    const { error } = await supabase.from(table).delete().eq("user_id", user.id);
    if (error) {
      console.error(`Deleting from ${table} failed:`, error);
      failed = true;
    }
  }
  revalidatePath("/", "layout");
  redirect(failed ? "/settings?error=1" : "/settings?deleted=1");
}
