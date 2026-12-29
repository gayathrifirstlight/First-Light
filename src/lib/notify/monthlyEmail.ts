import { emailPage, esc } from "./html";

/** The brief exactly as the seller approved it. */
export function monthlyEmail(month: string, body: string) {
  const parts = body.split("\n").map((line) =>
    ["What happened", "Why it matters", "What to do"].includes(line.trim())
      ? `<p style="margin:16px 0 4px;font-weight:bold">${esc(line)}</p>`
      : line.trim() && `<p style="margin:0 0 8px">${esc(line)}</p>`,
  );
  return {
    subject: `Your brief for ${month}`,
    text: body,
    html: emailPage(`<p style="margin:0;font-size:20px;font-weight:bold">${esc(month)}</p>${parts.join("")}`),
  };
}
