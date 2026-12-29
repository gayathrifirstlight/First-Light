import "server-only";

// How the daily update reaches sellers. To change the channel (WhatsApp, say),
// change what's in this file. The time is the "schedule" line in vercel.json.

/** Shown to sellers. Keep it in step with vercel.json (03:00 UTC is 8:30 in India, and
 *  Vercel's free plan runs it at some point in the hour after that). */
export const DAILY_TIME = "around 9 in the morning";

export type Message = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** A link that stops these messages without logging in, for ones that come by themselves. */
  stop?: string;
  /** The same key never sends twice within a day. */
  key: string;
};

export const sendingIsOn = () => Boolean(process.env.RESEND_API_KEY);

/** Sends one email through Resend. Throws if it wasn't accepted. */
export async function send(message: Message): Promise<void> {
  const response = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      "idempotency-key": message.key,
    },
    body: JSON.stringify({
      // Resend's test address only reaches the email you signed up to Resend with.
      from: process.env.DAILY_FROM_EMAIL || "First Light <onboarding@resend.dev>",
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
      ...(message.stop && {
        headers: { "List-Unsubscribe": `<${message.stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }),
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Resend said ${response.status}: ${(await response.text()).slice(0, 300)}`);
}
