import { sameText, stopToken } from "@/lib/notify/daily";
import { createAdminClient } from "@/lib/supabase/admin";

/** Opening the link only asks, because mail programs open links by themselves to check them. */
export async function GET(request: Request) {
  if (!allowed(request)) return page("This link doesn't work. You can stop the emails under Settings in First Light.", 400);
  return page(`<form method="post"><p>Stop the daily update emails?</p><button style="padding:10px 18px;font-size:16px">Yes, stop them</button></form>`);
}

/** The button above, and the "unsubscribe" button in Gmail and others. */
export async function POST(request: Request) {
  const userId = allowed(request);
  const admin = createAdminClient();
  if (!userId || !admin) return page("This link doesn't work. You can stop the emails under Settings in First Light.", 400);
  const { error } = await admin.auth.admin.updateUserById(userId, { user_metadata: { daily_update: false } });
  if (error) {
    console.error("Stopping daily updates failed:", error);
    return page("That didn't work. Please try again in a minute.", 500);
  }
  return page("Done. You won't get the daily update any more. You can switch it back on under Settings in First Light.");
}

function allowed(request: Request): string | null {
  const params = new URL(request.url).searchParams;
  const user = params.get("u") ?? "";
  return process.env.CRON_SECRET && user && sameText(params.get("t") ?? "", stopToken(user)) ? user : null;
}

function page(content: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>First Light</title><body style="max-width:480px;margin:48px auto;padding:0 16px;font-family:Arial,sans-serif;line-height:1.5">${content}</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
