"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { CompetitorInput, ProductInput } from "@/lib/shop/forms";
import { requireUser } from "@/lib/supabase/server";

export async function saveProduct(id: string | null, formData: FormData) {
  const { supabase, user } = await editor();
  const input = ProductInput.safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/prices?error=save");
  // The form shows today's count, so saving it starts counting again from today.
  const row = { ...input.data, stock_on: input.data.stock === null ? null : todayInIndia() };
  done(
    id === null
      ? await supabase.from("products").insert({ ...row, user_id: user.id })
      : await supabase.from("products").update(row).eq("id", z.uuid().parse(id)).eq("user_id", user.id),
  );
}

export async function deleteProduct(id: string) {
  const { supabase, user } = await editor();
  done(await supabase.from("products").delete().eq("id", z.uuid().parse(id)).eq("user_id", user.id));
}

export async function addCompetitor(productId: string, formData: FormData) {
  const { supabase, user } = await editor();
  const input = CompetitorInput.safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/prices?error=save");
  done(await supabase.from("competitor_prices").insert({ ...input.data, product_id: z.uuid().parse(productId), user_id: user.id }));
}

export async function deleteCompetitor(id: string) {
  const { supabase, user } = await editor();
  done(await supabase.from("competitor_prices").delete().eq("id", z.uuid().parse(id)).eq("user_id", user.id));
}

async function editor() {
  const signedIn = await requireUser();
  if (isDemoAccount(signedIn.user)) redirect("/prices"); // the shared login only looks
  return signedIn;
}

function done({ error }: { error: { message: string; code?: string } | null }): never {
  if (error) console.error("Saving prices failed:", error);
  revalidatePath("/", "layout");
  redirect(error ? `/prices?error=${error.code === "23505" ? "name" : "save"}` : "/prices");
}
