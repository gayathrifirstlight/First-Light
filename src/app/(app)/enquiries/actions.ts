"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemoAccount } from "@/lib/demo/account";
import { ENQUIRY_CHANNELS } from "@/lib/shop/constants";
import { requireUser } from "@/lib/supabase/server";

const text = z.string().trim().max(100).transform((s) => s || null);
const NewEnquiry = z.object({ enquiry_date: z.iso.date(), customer_name: text, product: text, channel: z.enum(ENQUIRY_CHANNELS) });
const Change = z.object({ status: z.enum(["open", "ordered", "lost"]), lost_reason: text });

export async function addEnquiry(formData: FormData) {
  const { supabase, user } = await editor();
  const row = NewEnquiry.safeParse(Object.fromEntries(formData));
  if (!row.success) redirect("/enquiries?error=1");
  done(await supabase.from("enquiries").insert({ ...row.data, user_id: user.id }));
}

export async function updateEnquiry(id: string, formData: FormData) {
  const { supabase, user } = await editor();
  const change = Change.safeParse(Object.fromEntries(formData));
  if (!change.success) redirect("/enquiries?error=1");
  const { status, lost_reason } = change.data;
  done(
    await supabase
      .from("enquiries")
      .update({ status, lost_reason: status === "lost" ? lost_reason : null })
      .eq("id", z.uuid().parse(id))
      .eq("user_id", user.id),
  );
}

export async function deleteEnquiry(id: string) {
  const { supabase, user } = await editor();
  done(await supabase.from("enquiries").delete().eq("id", z.uuid().parse(id)).eq("user_id", user.id));
}

async function editor() {
  const signedIn = await requireUser();
  if (isDemoAccount(signedIn.user)) redirect("/enquiries"); // the shared login only looks
  return signedIn;
}

function done({ error }: { error: { message: string } | null }): never {
  if (error) console.error("Saving an enquiry failed:", error);
  revalidatePath("/", "layout");
  redirect(error ? "/enquiries?error=1" : "/enquiries");
}
