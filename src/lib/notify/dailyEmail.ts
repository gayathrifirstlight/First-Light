import { rupees } from "../format";
import type { DailyUpdate } from "../shop/daily";
import { emailPage, esc } from "./html";

/** The daily update written out as an email. */
export function dailyEmail(update: DailyUpdate, shopName: string, links: { site: string; stop: string }) {
  const { title, headline, details, alerts, action } = update;
  const stake = action?.stake && action.stake.amount > 0 ? `${rupees(action.stake.amount)} ${action.stake.label}` : null;
  const text = [
    `Good morning, ${shopName}.`,
    headline,
    details.map((d) => `- ${d}`).join("\n"),
    alerts.length > 0 && `Worth knowing:\n${alerts.map((a) => `- ${a.title}. ${a.detail}`).join("\n")}`,
    action && `One thing for today: ${action.title}${stake ? ` (${stake})` : ""}\n${action.why}\n${action.how}`,
    `See it in First Light: ${links.site}/today`,
    `Stop these emails: ${links.stop}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const p = (style: string, content: string) => `<p style="margin:0 0 12px;${style}">${content}</p>`;
  const html = emailPage(
    `${p("color:#6b635a", `Good morning, ${esc(shopName)}.`)}
${p("font-size:20px;font-weight:bold", esc(headline))}
${details.length ? `<ul style="margin:0 0 20px;padding-left:20px">${details.map((d) => `<li style="margin-bottom:6px">${esc(d)}</li>`).join("")}</ul>` : ""}
${alerts.length ? `${p("color:#6b635a;font-size:14px", "Worth knowing")}<ul style="margin:0 0 20px;padding-left:20px">${alerts.map((a) => `<li style="margin-bottom:6px"><b>${esc(a.title)}.</b> ${esc(a.detail)}</li>`).join("")}</ul>` : ""}
${action ? `<div style="margin:0 0 20px;padding:16px;background:#f1ede7;border-radius:8px">${p("color:#6b635a;font-size:14px", "One thing for today")}${p("font-weight:bold", esc(action.title))}${stake ? p("", esc(stake)) : ""}${p("", esc(action.why))}<p style="margin:0">${esc(action.how)}</p></div>` : ""}
<a href="${esc(links.site)}/today" style="display:inline-block;padding:10px 18px;background:#c2410c;color:#ffffff;text-decoration:none;border-radius:6px">Open First Light</a>`,
    `<p style="max-width:560px;margin:16px auto 0;font-size:13px;color:#6b635a">These are suggestions. You decide what to do. <a href="${esc(links.stop)}" style="color:#6b635a">Stop these emails</a></p>`,
  );
  return { subject: title, text, html };
}
