import { NextResponse } from "next/server";
import { sendingIsOn } from "@/lib/notify/channel";
import { sameText, sendAllDaily } from "@/lib/notify/daily";
import { todayInIndia } from "@/lib/shop/dates";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Vercel calls this every morning (see vercel.json) and sends CRON_SECRET along. Safe to run twice. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameText(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin || !sendingIsOn()) {
    return NextResponse.json({ error: "Set SUPABASE_SECRET_KEY and RESEND_API_KEY first (see SETUP.md)." }, { status: 503 });
  }
  const totals = await sendAllDaily(admin, todayInIndia());
  console.log("Daily updates:", totals);
  return NextResponse.json(totals, { status: totals.failed ? 500 : 200 });
}
