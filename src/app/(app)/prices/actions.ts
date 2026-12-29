"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemoAccount } from "@/lib/demo/account";
import { todayInIndia } from "@/lib/shop/dates";
import { requireUser } from "@/lib/supabase/server";

const MAX = 10_000_000;
const blankAs = <T>(empty: T) => z.string().trim().transform((s, ctx) => {
  if (s === "") return empty;
  const n = Number(s);
  if (!(n >= 0 && n <= MAX)) ctx.addIssue("Not a sensible number");
  return n;
});
const ProductInput = z.object({
  name: z.string().trim().min(1).max(100),
  price: blankAs(null),
  making_cost: blankAs(null),
  packaging_cost: blankAs(0),
  shipping_cost: blankAs(0),
  other_cost: blankAs(0),
  stock: blankAs(null).pipe(z.int().nullable()),
});
const CompetitorInput = z.object({
  competitor: z.string().trim().min(1).max(100),
  price: z.coerce.number().positive().max(MAX),
  checked_on: z.iso.date(),
  claim: z.string().trim().max(100).transform((s) => s || null),
});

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
