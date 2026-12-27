import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ExportError, readExport, type AdRow, type ShopifyOrder } from "@/lib/import/exports";
import { readAllRows } from "@/lib/import/readSheet";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 5 * 1024 * 1024;
const CHUNK = 500;

/** Saves a Shopify order export or a Meta Ads report, after the seller has seen the summary. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "Please log in again.");

  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return fail(400, "No file uploaded.");
  if (file.size > MAX_BYTES) return fail(400, "That file is over 5 MB. Try exporting a shorter period.");

  try {
    const data = readExport(await readAllRows(file.name, await file.arrayBuffer()));
    if (!data) return fail(400, "This doesn't look like a Shopify or Meta Ads export.");
    const message =
      data.kind === "shopify"
        ? await saveShopify(supabase, user.id, file.name, data.orders)
        : await saveAds(supabase, data.rows);
    return NextResponse.json({ message });
  } catch (err) {
    if (err instanceof ExportError) return fail(400, err.message);
    console.error("Saving an export failed:", err);
    return fail(500, "Couldn't save this file. It's safe to try again. If it keeps happening, check that the latest database step has been run (see SETUP.md).");
  }
}

async function saveShopify(supabase: SupabaseClient, userId: string, fileName: string, orders: ShopifyOrder[]) {
  const { data: imp, error } = await supabase
    .from("imports")
    .insert({
      user_id: userId,
      file_name: fileName.slice(0, 300),
      column_mapping: [],
      mapping_source: "shopify_export",
      imported_count: orders.length,
    })
    .select("id")
    .single();
  if (error) throw error;

  for (let i = 0; i < orders.length; i += CHUNK) {
    const rows = orders
      .slice(i, i + CHUNK)
      .map((o) => ({ ...o, user_id: userId, import_id: imp.id, source: "shopify", channel: "Shopify" }));
    const { error } = await supabase.from("orders").upsert(rows, { onConflict: "user_id,source,external_id" });
    if (error) throw error;
  }
  return `Imported ${orders.length} Shopify ${orders.length === 1 ? "order" : "orders"}`;
}

async function saveAds(supabase: SupabaseClient, rows: AdRow[]) {
  const { error } = await supabase.rpc("replace_ad_spend", {
    p_platform: "meta",
    p_from: rows.map((r) => r.date_start).sort()[0],
    p_to: rows.map((r) => r.date_end).sort().at(-1),
    p_rows: rows,
  });
  if (error) throw error;
  const count = new Set(rows.map((r) => r.campaign)).size;
  return `Added ad spend for ${count} ${count === 1 ? "campaign" : "campaigns"}`;
}

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}
