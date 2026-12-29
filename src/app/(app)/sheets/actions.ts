"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ORDER_FIELDS, type MappingTarget } from "@/lib/import/types";
import { requireUser } from "@/lib/supabase/server";
import { hashToken, newConnectionToken } from "@/lib/sync/googleSheet";

export type CreateState = { token?: string; error?: string };

/** Make a new connection code for n8n. The code is shown once and only its fingerprint is stored. */
export async function createConnection(_prev: CreateState, formData: FormData): Promise<CreateState> {
  const { supabase, user } = await requireUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 100) || "My order sheet";
  const token = newConnectionToken();
  const { error } = await supabase.from("sheet_connections").insert({
    user_id: user.id,
    name,
    token_hash: hashToken(token),
    token_hint: token.slice(-4),
  });
  if (error) {
    console.error(error);
    return { error: "Couldn't create the connection. Has the new database step been run? (See GOOGLE-SHEETS.md)" };
  }
  revalidatePath("/sheets");
  return { token };
}

const Target = z.enum([...ORDER_FIELDS, "ignore"]);

/** The seller corrects what a column means. Used from the next sync onwards. */
export async function saveMapping(connectionId: string, formData: FormData) {
  const { supabase } = await requireUser();
  const { data: conn } = await supabase
    .from("sheet_connections")
    .select("column_mapping")
    .eq("id", connectionId)
    .single();
  if (!conn || !Array.isArray(conn.column_mapping)) return;

  const used = new Set<MappingTarget>();
  const mapping = (conn.column_mapping as { columnIndex: number; header: string }[]).map((c) => {
    const parsed = Target.safeParse(formData.get(`col-${c.columnIndex}`));
    let target: MappingTarget = parsed.success ? parsed.data : "ignore";
    if (target !== "ignore" && used.has(target)) target = "ignore"; // each field once
    if (target !== "ignore") used.add(target);
    return { columnIndex: c.columnIndex, header: c.header, target, confidence: "high", reason: "Chosen by you." };
  });

  await supabase
    .from("sheet_connections")
    .update({
      column_mapping: mapping,
      mapping_source: "seller",
      last_message: "Column choices saved. They'll be used from the next sync (within 30 minutes).",
    })
    .eq("id", connectionId);
  revalidatePath("/sheets");
}

/** Disconnect a sheet. Its synced orders are removed too, so nothing is left half-updated. */
export async function deleteConnection(connectionId: string) {
  const { supabase } = await requireUser();
  await supabase.from("sheet_connections").delete().eq("id", connectionId);
  revalidatePath("/sheets");
  revalidatePath("/orders");
  revalidatePath("/dashboard");
}
