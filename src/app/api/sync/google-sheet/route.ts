import { NextResponse } from "next/server";
import { z } from "zod";
import { suggestMapping } from "@/lib/import/aiMapping";
import { detectTable } from "@/lib/import/detectTable";
import type { ColumnMapping } from "@/lib/import/types";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  hashToken,
  n8nItemsToRows,
  sameHeaders,
  toOrderRows,
  tokenFromHeader,
  valuesToRows,
} from "@/lib/sync/googleSheet";

const MAX_BYTES = 8 * 1024 * 1024;

// n8n sends either `rows` (the Google Sheets node's output, one object per row)
// or `values` (the raw grid from the Google Sheets API).
const Body = z.object({
  sheetName: z.string().max(300).nullish(),
  rows: z.array(z.record(z.string(), z.unknown())).max(20000).optional(),
  values: z.array(z.array(z.unknown())).max(20000).optional(),
});

const SavedMapping = z.array(
  z.object({
    columnIndex: z.number().int(),
    header: z.string(),
    target: z.string(),
    confidence: z.enum(["high", "medium", "low"]).default("high"),
    reason: z.string().default(""),
  }),
);

/**
 * Called by n8n every few minutes with the whole Google Sheet.
 * Header: Authorization: Bearer <the seller's connection code from /sheets>.
 * Body: { sheetName, rows } with the Google Sheets node's rows, or { sheetName, values }
 * with the Google Sheets API grid.
 *
 * Every sync replaces this sheet's orders with a fresh copy, so new, edited and
 * deleted rows are all picked up and nothing is counted twice.
 */
export async function POST(request: Request) {
  const token = tokenFromHeader(request.headers.get("authorization"));
  if (!token) return fail(401, "Missing connection code. Add it in n8n as: Authorization = Bearer <your code>.");

  const admin = createAdminClient();
  if (!admin) {
    return fail(500, "First Light isn't set up for sheet syncing yet: SUPABASE_SECRET_KEY is missing. See GOOGLE-SHEETS.md.");
  }

  const { data: conn } = await admin
    .from("sheet_connections")
    .select("id, user_id, headers, column_mapping, mapping_source")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!conn) return fail(401, "That connection code isn't recognised. Copy it again from the Google Sheet page in First Light.");

  const report = async (status: "ok" | "error", message: string, extra: Record<string, unknown> = {}) => {
    await admin
      .from("sheet_connections")
      .update({ last_synced_at: new Date().toISOString(), last_status: status, last_message: message, ...extra })
      .eq("id", conn.id);
  };

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) {
    await report("error", "The sheet is too big to sync (over 8 MB). Try keeping only order rows on the tab.");
    return fail(413, "Sheet too big.");
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    await report("error", "n8n sent something that didn't look like sheet rows. Check the n8n workflow settings.");
    return fail(400, "Expected JSON like { sheetName, rows: [{...}, ...] }.");
  }

  const grid = body.rows ? n8nItemsToRows(body.rows) : valuesToRows(body.values ?? []);
  const table = detectTable(grid);
  if (!table) {
    const message =
      "Couldn't find an order table on that tab. It needs a header row like Date, Name, Product, Amount. " +
      "Check the tab name in n8n, or start from the First Light template.";
    await report("error", message, { sheet_name: body.sheetName ?? null });
    return fail(422, message);
  }

  // Reuse the saved column mapping while the headers stay the same. If the
  // seller added, removed or renamed columns, suggest a fresh mapping.
  let mapping: ColumnMapping[];
  let mappingSource = conn.mapping_source as string | null;
  const saved = SavedMapping.safeParse(conn.column_mapping);
  const headersChanged = !(saved.success && sameHeaders(conn.headers, table.headers));
  if (!headersChanged && saved.success) {
    mapping = saved.data as ColumnMapping[];
  } else {
    const suggestion = await suggestMapping(table.headers, table.dataRows);
    mapping = suggestion.columns;
    mappingSource = suggestion.source;
  }

  const rows = toOrderRows(table, mapping);
  const { data: imported, error } = await admin.rpc("replace_sheet_orders", {
    p_connection_id: conn.id,
    p_orders: rows,
  });
  if (error) {
    console.error("Sheet sync failed:", error);
    await report("error", "Couldn't save the orders. Nothing was changed; the next sync will try again.");
    return fail(500, "Couldn't save the orders.");
  }

  const flagged = rows.filter((r) => r.review_notes.length > 0).length;
  const message =
    `Synced ${imported} order${imported === 1 ? "" : "s"}` +
    (flagged ? `, ${flagged} with a note to check` : "") +
    (headersChanged ? ". Columns were matched again because the headers changed; please check them." : ".");

  await report("ok", message, {
    sheet_name: body.sheetName ?? null,
    headers: table.headers,
    column_mapping: mapping,
    mapping_source: mappingSource,
    last_imported_count: imported,
    last_flagged_count: flagged,
  });

  return NextResponse.json({
    ok: true,
    message,
    imported,
    flagged,
    skippedRows: table.skippedRows.length,
    columnsRematched: headersChanged,
  });
}

function fail(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}
