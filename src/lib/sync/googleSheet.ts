// Turning a Google Sheet that n8n sends us into orders.
//
// n8n reads the sheet with the Google Sheets API ("values" endpoint, unformatted
// values, dates as serial numbers) and posts the grid of cells here. From then on
// it's the same path as an uploaded spreadsheet: find the table, map the columns,
// tidy each row and flag anything unclear.

import { createHash, randomBytes } from "node:crypto";
import { normalizeRows } from "../import/normalize";
import type { Cell, ColumnMapping, DetectedTable, NormalizedOrder } from "../import/types";

export const MAX_SHEET_ROWS = 5000;

/**
 * Google Sheets API values -> our cells. Trailing empty cells are left out by
 * Google, booleans are checkboxes. Date cells arrive as serial numbers, which
 * the importer already reads as dates, so a US- or India-formatted sheet both work.
 */
export function valuesToRows(values: unknown): Cell[][] {
  if (!Array.isArray(values)) return [];
  return values.slice(0, MAX_SHEET_ROWS).map((row) =>
    Array.isArray(row) ? row.map(toCell) : [],
  );
}

function toCell(v: unknown): Cell {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return v ? "yes" : "no";
  const s = String(v).trim();
  return s === "" ? null : s;
}

/**
 * n8n's Google Sheets node ("Get row(s) in sheet") hands us one object per row,
 * keyed by the first filled row of the tab, plus row_number. Rebuild the grid
 * from that so the usual table finder can work. Blank header cells arrive as
 * "col_3" style keys. If the first filled row is a title (like "OCTOBER ORDERS"),
 * the real header row simply arrives as the first data row, which is fine.
 */
export function n8nItemsToRows(items: unknown): Cell[][] {
  if (!Array.isArray(items)) return [];
  const objects = items.filter(
    (i): i is Record<string, unknown> => typeof i === "object" && i !== null && !Array.isArray(i),
  );
  if (objects.length === 0) return [];

  const keys: string[] = [];
  for (const o of objects) for (const k of Object.keys(o)) if (k !== "row_number" && !keys.includes(k)) keys.push(k);

  const numbered = objects
    .map((o, i) => ({ o, n: Number.isInteger(o.row_number) ? (o.row_number as number) : i + 2 }))
    .filter(({ n }) => n >= 2 && n <= MAX_SHEET_ROWS)
    .sort((a, b) => a.n - b.n);
  if (numbered.length === 0) return [];

  // Put every row back at its real row number, so flags say "row 12" like the sheet.
  const last = numbered[numbered.length - 1].n;
  const rows: Cell[][] = Array.from({ length: last }, () => []);
  rows[numbered[0].n - 2] = keys.map((k) => (/^col_\d+$/.test(k) ? null : toCell(k)));
  for (const { o, n } of numbered) rows[n - 1] = keys.map((k) => toCell(o[k]));
  return rows;
}

/** Saved mappings are reused only while the sheet's headers stay the same. */
export function sameHeaders(a: unknown, b: string[]): boolean {
  return (
    Array.isArray(a) &&
    a.length === b.length &&
    a.every((h, i) => String(h).trim().toLowerCase() === b[i].trim().toLowerCase())
  );
}

export type SheetOrderRow = {
  source_row: number;
  order_date: string | null;
  customer_name: string | null;
  customer_contact: string | null;
  channel: string | null;
  product: string | null;
  variant: string | null;
  quantity: number | null;
  unit_price: number | null;
  discount: number | null;
  total_amount: number | null;
  payment_status: NormalizedOrder["payment_status"];
  payment_method: string | null;
  delivery_status: string | null;
  notes: string | null;
  status: NormalizedOrder["status"];
  review_notes: string[];
  raw: Record<string, Cell>;
};

export function toOrderRows(table: DetectedTable, mapping: ColumnMapping[], fallbackYear?: number): SheetOrderRow[] {
  const orders = normalizeRows(table.dataRows, table.headers, mapping, { fallbackYear });
  return orders.map((o) => ({
    source_row: o.rowNumber,
    order_date: o.order_date,
    customer_name: o.customer_name,
    customer_contact: o.customer_contact,
    channel: o.channel,
    product: o.product,
    variant: o.variant,
    quantity: o.quantity,
    unit_price: o.unit_price,
    discount: o.discount,
    total_amount: o.total_amount,
    payment_status: o.payment_status,
    payment_method: o.payment_method,
    delivery_status: o.delivery_status,
    notes: o.notes,
    status: o.status,
    review_notes: o.flags,
    raw: o.raw,
  }));
}


// --- Connection codes -------------------------------------------------------

/** A new secret code for n8n to send with each sync. Shown to the seller once. */
export function newConnectionToken(): string {
  return `fl_${randomBytes(24).toString("base64url")}`;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

/** "Authorization: Bearer fl_..." -> "fl_...". */
export function tokenFromHeader(header: string | null): string | null {
  const m = header?.match(/^Bearer\s+(\S+)\s*$/i);
  return m ? m[1] : null;
}
