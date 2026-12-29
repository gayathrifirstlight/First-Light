import { NextResponse } from "next/server";
import { suggestMapping } from "@/lib/import/aiMapping";
import { detectTable } from "@/lib/import/detectTable";
import { ExportError, readExport, type ExportFile } from "@/lib/import/exports";
import { readAllRows, readSpreadsheet } from "@/lib/import/readSheet";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Step 1 of the import: read the uploaded file, find the order table in the
 * chosen tab and suggest a column mapping. Nothing is saved here.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  const wantedSheet = form.get("sheet");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "That file is over 5 MB. Try exporting just the orders tab." }, { status: 400 });
  }

  let sheets;
  try {
    const bytes = await file.arrayBuffer();
    sheets = await readSpreadsheet(file.name, bytes);
    // Shopify and Meta Ads files need no column matching, so they skip straight to a summary.
    const known = readExport(await readAllRows(file.name, bytes));
    if (known) return NextResponse.json({ export: describe(known) });
  } catch (err) {
    if (!(err instanceof ExportError)) console.error("Reading an upload failed:", err);
    const message = err instanceof Error ? err.message : "Couldn't read that file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const tables = sheets.map((s) => ({ name: s.name, table: detectTable(s.rows) }));
  const usable = tables.filter((t) => t.table && t.table.dataRows.length > 0);
  if (usable.length === 0) {
    return NextResponse.json(
      { error: "Couldn't find an order table in this file. It needs a header row like Date, Name, Product, Amount." },
      { status: 400 },
    );
  }

  const selected = usable.find((t) => t.name === wantedSheet) ?? usable[0];
  const table = selected.table!;
  const suggestion = await suggestMapping(table.headers, table.dataRows);

  return NextResponse.json({
    sheets: usable.map((t) => ({ name: t.name, rowCount: t.table!.dataRows.length })),
    sheetName: selected.name,
    table,
    suggestion,
  });
}

export type ExportSummary = {
  kind: ExportFile["kind"];
  count: number;
  total: number;
  from: string | null;
  to: string | null;
  /** Things worth knowing before importing. */
  notes: string[];
};

function describe(file: ExportFile): ExportSummary {
  const span = (dates: (string | null)[]) => {
    const known = dates.filter((d): d is string => d !== null).sort();
    return { from: known[0] ?? null, to: known[known.length - 1] ?? null };
  };
  if (file.kind === "shopify") {
    const active = file.orders.filter((o) => o.status === "active");
    const cancelled = file.orders.length - active.length;
    return {
      kind: file.kind,
      count: file.orders.length,
      total: active.reduce((s, o) => s + (o.total_amount ?? 0), 0),
      ...span(file.orders.map((o) => o.order_date)),
      notes: cancelled ? [`${cancelled} cancelled or refunded, left out of your sales.`] : [],
    };
  }
  return {
    kind: file.kind,
    count: new Set(file.rows.map((r) => r.campaign)).size,
    total: file.rows.reduce((s, r) => s + r.spend, 0),
    from: span(file.rows.map((r) => r.date_start)).from,
    to: span(file.rows.map((r) => r.date_end)).to,
    notes: [
      ...(file.daily ? [] : ["This report isn't split by day, so spend is spread evenly over its dates. For exact weeks, export it with Breakdown → By time → Day."]),
      ...(file.rows.some((r) => r.purchase_value !== null) ? [] : ["It has no sales figures, so First Light can show spend but not the return. Add the column “Purchases conversion value” in Ads Manager to see it."]),
    ],
  };
}
