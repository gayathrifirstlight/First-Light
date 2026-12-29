// What the forms accept. Shared by real accounts and the sample shop.

import { z } from "zod";
import { ENQUIRY_CHANNELS } from "./constants";

const MAX = 10_000_000;
const text = z.string().trim().max(100).transform((s) => s || null);
const blankAs = <T>(empty: T) =>
  z.string().trim().transform((s, ctx) => {
    if (s === "") return empty;
    const n = Number(s);
    if (!(n >= 0 && n <= MAX)) ctx.addIssue("Not a sensible number");
    return n;
  });

export const NewEnquiry = z.object({ enquiry_date: z.iso.date(), customer_name: text, product: text, channel: z.enum(ENQUIRY_CHANNELS) });
export const EnquiryChange = z
  .object({ status: z.enum(["open", "ordered", "lost"]), lost_reason: text })
  .transform((c) => ({ status: c.status, lost_reason: c.status === "lost" ? c.lost_reason : null }));

export const ProductInput = z.object({
  name: z.string().trim().min(1).max(100),
  price: blankAs(null),
  making_cost: blankAs(null),
  packaging_cost: blankAs(0),
  shipping_cost: blankAs(0),
  other_cost: blankAs(0),
  stock: blankAs(null).pipe(z.int().nullable()),
});
export const CompetitorInput = z.object({
  competitor: z.string().trim().min(1).max(100),
  price: z.coerce.number().positive().max(MAX),
  checked_on: z.iso.date(),
  claim: text,
});

/** The monthly order goal, or null to have none. */
export function goalFrom(formData: FormData): number | null {
  const goal = Math.round(Number(formData.get("order_goal")));
  return goal > 0 && goal <= 100000 ? goal : null;
}
