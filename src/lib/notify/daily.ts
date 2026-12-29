import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isDemoAccount } from "../demo/account";
import { dailyUpdate, hasDailyUpdate } from "../shop/daily";
import { loadShop, loadWeek } from "../shop/load";
import { send } from "./channel";
import { dailyEmail } from "./dailyEmail";

const AT_ONCE = 4; // stays under Resend's limit of 10 emails a second

export const wantsDaily = (user: User) => user.user_metadata?.daily_update !== false;

type Outcome = "sent" | "skipped" | "already" | "failed";

/** Sends this morning's update to every seller who has data and hasn't switched it off. */
export async function sendAllDaily(admin: SupabaseClient, today: string): Promise<Record<Outcome, number>> {
  const totals: Record<Outcome, number> = { sent: 0, skipped: 0, already: 0, failed: 0 };
  const queue = await allUsers(admin);
  const worker = async () => {
    for (let user = queue.shift(); user; user = queue.shift()) {
      // One seller's problem must not stop everyone else's update.
      const outcome = await sendDaily(admin, user, today, "morning").catch((err) => {
        console.error("Daily update failed for one seller:", err);
        return "failed" as const;
      });
      totals[outcome] += 1;
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return totals;
}

/** "morning" is the scheduled one; "asked" is when the seller presses the button. Each goes out once a day at most. */
export async function sendDaily(admin: SupabaseClient, user: User, today: string, kind: "morning" | "asked"): Promise<Outcome> {
  if (!user.email || !user.email_confirmed_at || isDemoAccount(user)) return "skipped";
  if (kind === "morning" && !wantsDaily(user)) return "skipped";
  const [shop, week] = await Promise.all([loadShop(admin, user), loadWeek(admin, user, today)]);
  if (shop.orders.length === 0 || (kind === "morning" && !hasDailyUpdate(shop, today))) return "skipped";

  // Note it down first: if the schedule runs twice, only one run gets past this.
  const row = { user_id: user.id, update_date: today, kind };
  const { error } = await admin.from("daily_updates").insert(row);
  if (error?.code === "23505") return "already";
  if (error) throw new Error(`Couldn't note the daily update: ${error.message}`);

  try {
    const site = siteUrl();
    const stop = `${site}/api/daily/stop?u=${user.id}&t=${stopToken(user.id)}`;
    await send({ to: user.email, stop, key: `daily-${kind}-${user.id}-${today}`, ...dailyEmail(dailyUpdate(shop, today, week), shop.name, { site, stop }) });
    return "sent";
  } catch (err) {
    await admin.from("daily_updates").delete().match(row); // so it can be tried again
    throw err;
  }
}

export function siteUrl(): string {
  const url = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";
  return (url.startsWith("http") ? url : `https://${url}`).replace(/\/$/, "");
}

/** Proves a "stop" link came from one of our emails. */
export function stopToken(userId: string): string {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("CRON_SECRET is missing");
  return createHmac("sha256", secret).update(`stop:${userId}`).digest("hex");
}

export function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function allUsers(admin: SupabaseClient): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Couldn't list sellers: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < 200) return users;
  }
}
