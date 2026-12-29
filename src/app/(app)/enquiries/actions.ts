"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemoAccount } from "@/lib/demo/account";
import { EnquiryChange, NewEnquiry } from "@/lib/shop/forms";
import { requireUser } from "@/lib/supabase/server";

export async function addEnquiry(formData: FormData) {
  const { supabase, user } = await editor();
  const row = NewEnquiry.safeParse(Object.fromEntries(formData));
  if (!row.success) redirect("/enquiries?error=1");
  done(await supabase.from("enquiries").insert({ ...row.data, user_id: user.id }));
}

export async function updateEnquiry(id: string, formData: FormData) {
  const { supabase, user } = await editor();
  const change = EnquiryChange.safeParse(Object.fromEntries(formData));
  if (!change.success) redirect("/enquiries?error=1");
  done(
    await supabase
      .from("enquiries")
      .update(change.data)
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
