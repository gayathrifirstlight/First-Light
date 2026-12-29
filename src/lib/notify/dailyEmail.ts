import type { DailyUpdate } from "../shop/daily";

/** The daily update written out as an email. */
export function dailyEmail(update: DailyUpdate, shopName: string, links: { site: string; stop: string }) {
  const { title, headline, details, alerts, action } = update;
  const text = [
    `Good morning, ${shopName}.`,
    headline,
    details.map((d) => `- ${d}`).join("\n"),
    alerts.length > 0 && `Worth knowing:\n${alerts.map((a) => `- ${a.title}. ${a.detail}`).join("\n")}`,
    action && `One thing for today: ${action.title}\n${action.why}\n${action.how}`,
    `See it in First Light: ${links.site}/today`,
    `Stop these emails: ${links.stop}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const p = (style: string, content: string) => `<p style="margin:0 0 12px;${style}">${content}</p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#faf8f5;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f1b16">
<div style="max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e6e0d8;border-radius:12px">
${p("color:#6b635a", `Good morning, ${esc(shopName)}.`)}
${p("font-size:20px;font-weight:bold", esc(headline))}
${details.length ? `<ul style="margin:0 0 20px;padding-left:20px">${details.map((d) => `<li style="margin-bottom:6px">${esc(d)}</li>`).join("")}</ul>` : ""}
${alerts.length ? `${p("color:#6b635a;font-size:14px", "Worth knowing")}<ul style="margin:0 0 20px;padding-left:20px">${alerts.map((a) => `<li style="margin-bottom:6px"><b>${esc(a.title)}.</b> ${esc(a.detail)}</li>`).join("")}</ul>` : ""}
${action ? `<div style="margin:0 0 20px;padding:16px;background:#f1ede7;border-radius:8px">${p("color:#6b635a;font-size:14px", "One thing for today")}${p("font-weight:bold", esc(action.title))}${p("", esc(action.why))}<p style="margin:0">${esc(action.how)}</p></div>` : ""}
<a href="${esc(links.site)}/today" style="display:inline-block;padding:10px 18px;background:#c2410c;color:#ffffff;text-decoration:none;border-radius:6px">Open First Light</a>
</div>
<p style="max-width:560px;margin:16px auto 0;font-size:13px;color:#6b635a">These are suggestions. You decide what to do. <a href="${esc(links.stop)}" style="color:#6b635a">Stop these emails</a></p>
</body></html>`;
  return { subject: title, text, html };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
