"use server";

import { revalidatePath } from "next/cache";
import { isDemoAccount } from "@/lib/demo/account";
import { goalFrom } from "@/lib/shop/forms";
import { requireUser } from "@/lib/supabase/server";

/** Sets the monthly order goal. Leaving it empty removes it. */
export async function saveGoal(formData: FormData) {
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) return; // the shared login only looks
  const { error } = await supabase.auth.updateUser({ data: { order_goal: goalFrom(formData) } });
  if (error) throw new Error(`Couldn't save the goal: ${error.message}`);
  revalidatePath("/", "layout");
}
