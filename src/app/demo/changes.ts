"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EDITS_COOKIE, readEdits, writeEdits, type Edits, type ImportedOrder } from "@/lib/demo/edits";
import { FULL } from "@/lib/demo/errors";
import type { NormalizedOrder } from "@/lib/import/types";
import type { ActionStatus } from "@/lib/shop/brief";
import { todayInIndia } from "@/lib/shop/dates";
import { CompetitorInput, EnquiryChange, goalFrom, NewEnquiry, ProductInput } from "@/lib/shop/forms";

// Changes to the sample shop. They're only kept in the visitor's own browser (see lib/demo/edits.ts).

export async function startAgain() {
  (await cookies()).delete({ name: EDITS_COOKIE, path: "/demo" });
  revalidatePath("/demo", "layout");
}

export async function setActionStatus(id: string, status: ActionStatus | null) {
  await change((e) => {
    if (status) e.actions[id] = status;
    else delete e.actions[id];
  });
}

export async function saveGoal(formData: FormData) {
  await change((e) => {
    e.goal = goalFrom(formData);
  });
}

export async function addEnquiry(formData: FormData) {
  const row = NewEnquiry.safeParse(Object.fromEntries(formData));
  await save("/demo/enquiries", row.success && ((e) => void e.enquiries.unshift({ id: newId(), ...row.data })));
}

export async function updateEnquiry(id: string, formData: FormData) {
  const row = EnquiryChange.safeParse(Object.fromEntries(formData));
  await save("/demo/enquiries", row.success && ((e) => void (e.outcomes[id] = [row.data.status, row.data.lost_reason])));
}

export async function deleteEnquiry(id: string) {
  await save("/demo/enquiries", (e) => {
    if (e.enquiries.some((q) => q.id === id)) e.enquiries = e.enquiries.filter((q) => q.id !== id);
    else e.removed.push(id);
    delete e.outcomes[id];
  });
}

export async function saveProduct(id: string | null, formData: FormData) {
  const row = ProductInput.safeParse(Object.fromEntries(formData));
  await save(
    "/demo/prices",
    row.success &&
      ((e) => {
        const product = { ...row.data, id: id ?? newId(), stock_on: row.data.stock === null ? null : todayInIndia() };
        e.products = [...e.products.filter((p) => p.id !== id), product];
      }),
  );
}

export async function deleteProduct(id: string) {
  await save("/demo/prices", (e) => {
    e.products = e.products.filter((p) => p.id !== id);
    e.prices = e.prices.filter((c) => c.product !== id);
    e.removed.push(id);
  });
}

export async function addCompetitor(product: string, formData: FormData) {
  const row = CompetitorInput.safeParse(Object.fromEntries(formData));
  await save("/demo/prices", row.success && ((e) => void e.prices.push({ product, id: newId(), ...row.data })));
}

export async function deleteCompetitor(id: string) {
  await save("/demo/prices", (e) => {
    if (e.prices.some((c) => c.id === id)) e.prices = e.prices.filter((c) => c.id !== id);
    else e.removed.push(id);
  });
}

/** Adds the sample order sheet to the sample shop. Importing it again replaces it, so nothing counts twice. */
export async function importSheet(orders: NormalizedOrder[]): Promise<{ error?: string; imported?: number }> {
  const short = (s: string | null) => s?.slice(0, 100) ?? null;
  const rows = orders.slice(0, 20).map(
    (o): ImportedOrder => [
      o.order_date, short(o.customer_name), short(o.customer_contact), short(o.channel), short(o.product), o.quantity, o.total_amount,
      o.payment_status, short(o.delivery_status), o.status === "cancelled",
    ],
  );
  const kept = await change((e) => {
    e.orders = rows;
  });
  return kept ? { imported: rows.length } : { error: FULL };
}

const newId = () => `mine-${Date.now().toString(36)}`;

/** Makes a change and keeps it. False when there's no room for it. */
async function change(edit: (e: Edits) => void): Promise<boolean> {
  const jar = await cookies();
  const today = todayInIndia();
  const edits = readEdits(jar.get(EDITS_COOKIE)?.value, today);
  edit(edits);
  const text = writeEdits(edits);
  if (!text) return false;
  jar.set(EDITS_COOKIE, text, { path: "/demo", maxAge: 86400, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  revalidatePath("/demo", "layout");
  return true;
}

async function save(page: string, edit: false | ((e: Edits) => void)): Promise<never> {
  redirect(!edit ? `${page}?error=save` : (await change(edit)) ? page : `${page}?error=full`);
}
