// A made-up, slightly messy order sheet, so anyone can see an import without a file of their own.

import { detectTable } from "../import/detectTable";
import { suggestMappingByRules } from "../import/suggestMapping";
import type { Cell } from "../import/types";
import { addDays } from "../shop/dates";

export const SHEET_FILE = "marigold-orders.xlsx";

export function sampleSheet(today: string) {
  const day = (ago: number) => {
    const [y, m, d] = addDays(today, -ago).split("-");
    return `${Number(d)}/${Number(m)}/${y}`;
  };
  const rows: Cell[][] = [
    ["Date", "Customer", "Insta / phone", "Item", "Qty", "Amount", "Paid?", "Sent?"],
    [day(9), "Ira", "@ira.sample", "Jhumka earrings", 1, "₹899", "yes", "yes"],
    [day(9), "Tanvi (whatsapp)", null, "Beaded bracelet", 2, "Rs 1,198", "gpay", "yes"],
    [day(8), "Reema", "@reema.sample", "Layered necklace", 1, "1499/-", "paid", "yes"],
    [day(7), "Charu", "@charu.sample", "Gift box", 1, 2299, "advance 1000", "no"],
    [day(6), "Bhavna (whatsapp)", null, "Silver anklet", 1, 1199, "no", "no"],
    [day(5), "Esha", "@esha.sample", "Layered necklace", 1, "about 1.4k", "yes", "yes"],
    [day(4), "Juhi", "@juhi.sample", "Jhumka earrings", 2, "1,798", "upi", "yes"],
    [null, "Mitali", "@mitali.sample", "Beaded bracelet", 1, 599, "yes", "no"],
    [day(3), "Payal (whatsapp)", null, "Gift box", 1, 2299, "yes", "no"],
    [day(2), "Vani", "@vani.sample", "Silver anklet", 1, 1199, "cancelled", "no"],
    ["TOTAL", null, null, null, null, 14389, null, null],
  ];
  const table = detectTable(rows)!;
  return {
    sheets: [{ name: "Orders", rowCount: table.dataRows.length }],
    sheetName: "Orders",
    table,
    suggestion: suggestMappingByRules(table.headers, table.dataRows),
  };
}
