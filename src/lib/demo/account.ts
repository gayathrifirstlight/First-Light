import type { User } from "@supabase/supabase-js";

/**
 * A login you can hand to people trying First Light. The account with this email
 * always sees the sample shop with fresh dates, and can use the real Claude chat.
 */
export function isDemoAccount(user: Pick<User, "email">): boolean {
  const email = process.env.DEMO_LOGIN_EMAIL?.trim().toLowerCase();
  return Boolean(email) && user.email?.toLowerCase() === email;
}
