export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The look every First Light email shares. */
export const emailPage = (card: string, footer = "") => `<!doctype html><html><body style="margin:0;padding:24px;background:#faf8f5;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f1b16">
<div style="max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e6e0d8;border-radius:12px">
${card}
</div>
${footer}</body></html>`;
