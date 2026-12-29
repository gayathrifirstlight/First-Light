"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeMonthly } from "@/lib/ai/monthly";
import { isDemoAccount } from "@/lib/demo/account";
import { send, sendingIsOn } from "@/lib/notify/channel";
import { monthlyEmail } from "@/lib/notify/monthlyEmail";
import { todayInIndia } from "@/lib/shop/dates";
import { loadShop } from "@/lib/shop/load";
import { lastMonth, monthlyFacts, monthName } from "@/lib/shop/monthly";
import { requireUser } from "@/lib/supabase/server";

const WAIT_MINUTES = 10; // between AI rewrites, to keep costs predictable

/** Claude writes a fresh draft from today's facts. It replaces the draft, never an approved brief. */
export async function rewriteMonthly(): Promise<{ message?: string }> {
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) return { message: "The demo login can't change this." };
  const today = todayInIndia();
  const month = lastMonth(today).from;
  const { data: saved } = await supabase.from("monthly_briefs").select("source, approved_at, updated_at").eq("month", month).maybeSingle();
  if (saved?.approved_at) return { message: "It's already approved. Press Change it first." };
  if (saved?.source === "ai" && Date.now() - Date.parse(saved.updated_at) < WAIT_MINUTES * 60000) {
    return { message: `It was just written or changed. You can do this again after ${WAIT_MINUTES} minutes.` };
  }
  const facts = monthlyFacts(await loadShop(supabase, user), today);
  const { source, body } = await writeMonthly(facts);
  const { error } = await supabase
    .from("monthly_briefs")
    .upsert({ user_id: user.id, month, source, facts, body, updated_at: new Date().toISOString() }, { onConflict: "user_id,month" });
  if (error) {
    console.error(error);
    return { message: "Couldn't save it. Please try again." };
  }
  revalidatePath("/monthly");
  return source === "ai" ? {} : { message: "Claude wasn't reachable, so this is the quick version." };
}

/** Saves the seller's wording. Approving also emails it to them, once email is switched on. */
export async function saveMonthly(monthInput: string, textInput: string, approve: boolean): Promise<{ message: string; approved: boolean }> {
  const month = z.iso.date().parse(monthInput);
  const body = z.string().trim().min(1).max(10000).parse(textInput);
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) return { message: "The demo login can't change this.", approved: false };

  const now = new Date().toISOString();
  const { data: saved } = await supabase.from("monthly_briefs").select("id, approved_at").eq("month", month).maybeSingle();
  if (approve && saved?.approved_at) return { message: "It's already approved.", approved: true };
  const change = { body, approved_at: approve ? now : null, updated_at: now };
  let id = saved?.id as string | undefined;
  if (id) {
    const { error } = await supabase.from("monthly_briefs").update(change).eq("id", id);
    if (error) throw new Error(`Couldn't save the brief: ${error.message}`);
  } else {
    const facts = monthlyFacts(await loadShop(supabase, user), todayInIndia());
    const { data, error } = await supabase
      .from("monthly_briefs")
      .insert({ user_id: user.id, month, source: "rules", facts, ...change })
      .select("id")
      .single();
    if (error) throw new Error(`Couldn't save the brief: ${error.message}`);
    id = data.id;
  }

  let message = approve ? "Approved." : "Saved as a draft.";
  if (approve && sendingIsOn() && user.email && user.email_confirmed_at) {
    try {
      await send({ to: user.email, key: `monthly-${id}-${now}`, ...monthlyEmail(monthName(month), body) });
      await supabase.from("monthly_briefs").update({ sent_at: now }).eq("id", id);
      message = "Approved and emailed to you.";
    } catch (err) {
      console.error("Emailing the monthly brief failed:", err);
      message = "Approved, but the email couldn't be sent. You can still copy it.";
    }
  }
  revalidatePath("/monthly");
  return { message, approved: approve };
}
