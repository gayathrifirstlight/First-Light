import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { detectTable } from "../import/detectTable";
import { readSpreadsheet } from "../import/readSheet";
import { suggestMappingByRules } from "../import/suggestMapping";
import type { Cell } from "../import/types";
import {
  hashToken,
  n8nItemsToRows,
  newConnectionToken,
  sameHeaders,
  toOrderRows,
  tokenFromHeader,
  valuesToRows,
} from "./googleSheet";

const fixture = join(__dirname, "../../../test/fixtures/sample-orders-fake.xlsx");

/**
 * What the Google Sheets API would send n8n for the same tab
 * (valueRenderOption=UNFORMATTED_VALUE, dateTimeRenderOption=SERIAL_NUMBER):
 * dates as serial numbers, blank cells as "", trailing blanks left off.
 */
async function sheetsApiValues(tab: string): Promise<unknown[][]> {
  const buf = readFileSync(fixture);
  const sheets = await readSpreadsheet("sample.xlsx", buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const rows = sheets.find((s) => s.name === tab)!.rows;
  return rows.map((row) => {
    const out: unknown[] = row.map((c: Cell) => {
      if (c === null) return "";
      if (typeof c === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c)) {
        return (Date.parse(`${c}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000;
      }
      return c;
    });
    while (out.length && out[out.length - 1] === "") out.pop();
    return out;
  });
}

/**
 * What n8n's Google Sheets node ("Get row(s)", default settings) outputs for that
 * grid, following n8n-nodes-base's prepareSheetData + structureArrayDataByColumn:
 * empty rows and columns dropped, first filled row used as keys, row_number added.
 */
function n8nNodeItems(values: unknown[][]): Record<string, unknown>[] {
  const width = Math.max(...values.map((r) => r.length));
  const isEmpty = (v: unknown) => v === "" || v === undefined || v === null;
  const keepCols = Array.from({ length: width }, (_, c) => c).filter((c) => values.some((r) => !isEmpty(r[c])));
  const rows = values
    .map((r, i) => ({ n: i + 1, cells: keepCols.map((c) => r[c] ?? "") }))
    .filter((r) => r.cells.some((v) => !isEmpty(v)));
  const [keyRow, ...dataRows] = rows;
  const keys = ["row_number", ...keyRow.cells.map((k, i) => (isEmpty(k) ? `col_${i + 1}` : String(k)))];
  return dataRows.map((r) => {
    const cells = [r.n, ...r.cells];
    while (cells.length > 1 && isEmpty(cells[cells.length - 1])) cells.pop();
    return Object.fromEntries(cells.map((v, i) => [keys[i], v ?? ""]));
  });
}

async function syncTab(tab: string, via: "values" | "n8n" = "values") {
  const values = await sheetsApiValues(tab);
  const grid = via === "n8n" ? n8nItemsToRows(n8nNodeItems(values)) : valuesToRows(values);
  const table = detectTable(grid)!;
  const mapping = suggestMappingByRules(table.headers, table.dataRows).columns;
  return { table, rows: toOrderRows(table, mapping, 2026) };
}

describe("Google Sheet sync", () => {
  it("reads the tidy tab from Sheets API values, dates included", async () => {
    const { rows } = await syncTab("Orders (tidy)");
    expect(rows).toHaveLength(60);
    expect(rows.filter((r) => r.review_notes.length > 0)).toEqual([]);
    expect(rows[0]).toMatchObject({
      order_date: "2026-10-02",
      customer_name: "Zoya",
      channel: "Instagram",
      total_amount: 2998,
      payment_status: "paid",
    });
  });

  it("handles the messy tab the same way as an upload", async () => {
    const { table, rows } = await syncTab("Orders (messy)");
    expect(table.headers).toEqual(["date", "name", "insta", "what", "amt", "paid", "sent?"]);
    expect(rows).toHaveLength(15);
    const flaggedRows = rows.filter((r) => r.review_notes.length > 0).map((r) => r.source_row);
    expect(flaggedRows).toEqual([6, 7, 10, 11, 12]);
    expect(rows.find((r) => r.source_row === 10)?.status).toBe("cancelled");
  });

  it.each(["Orders (tidy)", "Orders (messy)"])("gives the same orders from n8n's Google Sheets node (%s)", async (tab) => {
    const direct = await syncTab(tab, "values");
    const viaN8n = await syncTab(tab, "n8n");
    expect(viaN8n.table.headers).toEqual(direct.table.headers);
    expect(viaN8n.rows).toEqual(direct.rows);
  });

  it("reads real n8n Google Sheets node output (made with n8n-nodes-base's own code)", async () => {
    const saved = JSON.parse(
      readFileSync(join(__dirname, "../../../test/fixtures/n8n-google-sheets-node-output.json"), "utf8"),
    );
    for (const tab of ["Orders (tidy)", "Orders (messy)"]) {
      const direct = await syncTab(tab, "values");
      const table = detectTable(n8nItemsToRows(saved[tab]))!;
      const mapping = suggestMappingByRules(table.headers, table.dataRows).columns;
      expect(toOrderRows(table, mapping, 2026)).toEqual(direct.rows);
    }
  });

  it("finds no order table on the README tab", async () => {
    expect(detectTable(valuesToRows(await sheetsApiValues("README")))).toBeNull();
  });

  it("turns checkboxes and blanks into cells", () => {
    expect(valuesToRows([["a", "", true, false, 5, null]])).toEqual([["a", null, "yes", "no", 5, null]]);
    expect(valuesToRows("nope")).toEqual([]);
  });

  it("only reuses a mapping while the headers are unchanged", () => {
    expect(sameHeaders(["Date", "Name"], ["date", " name"])).toBe(true);
    expect(sameHeaders(["Date", "Name"], ["Date", "Name", "Amount"])).toBe(false);
    expect(sameHeaders(null, ["Date"])).toBe(false);
  });

  it("makes connection codes and reads them back from the header", () => {
    const token = newConnectionToken();
    expect(token).toMatch(/^fl_[\w-]{32}$/);
    expect(tokenFromHeader(`Bearer ${token}`)).toBe(token);
    expect(tokenFromHeader(token)).toBeNull();
    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken(` ${token} `)).toBe(hashToken(token));
  });
});
