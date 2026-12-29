"use server";

import { revalidatePath } from "next/cache";
import { isDemoAccount } from "@/lib/demo/account";
import { requireUser } from "@/lib/supabase/server";

/** Sets the monthly order goal. Leaving it empty removes it. */
export async function saveGoal(formData: FormData) {
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) return; // the shared login only looks
  const goal = Math.round(Number(formData.get("order_goal")));
  const { error } = await supabase.auth.updateUser({ data: { order_goal: goal > 0 && goal <= 100000 ? goal : null } });
  if (error) throw new Error(`Couldn't save the goal: ${error.message}`);
  revalidatePath("/", "layout");
}
