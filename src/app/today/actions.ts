"use server";

import { redirect } from "next/navigation";
import { sendingIsOn } from "@/lib/notify/channel";
import { sendDaily } from "@/lib/notify/daily";
import { todayInIndia } from "@/lib/shop/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/server";

/** Sends the signed-in seller their own update straight away, once a day at most. */
export async function emailMeNow() {
  const { user } = await requireUser();
  const admin = createAdminClient();
  let outcome = "failed";
  if (admin && sendingIsOn()) {
    try {
      outcome = await sendDaily(admin, user, todayInIndia(), "asked");
    } catch (err) {
      console.error("Sending the update now failed:", err);
    }
  }
  redirect(`/today?email=${outcome === "skipped" ? "failed" : outcome}`);
}
