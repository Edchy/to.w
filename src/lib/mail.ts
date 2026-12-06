// The site's e-mails (the withdrawal in lib/regretMail.ts, the waitlist in lib/waitlistMail.ts): the look
// they share and the sending, through Resend. E-mail apps know no CSS variables, oklch or web fonts: the tokens below are
// tokens.css's colours in hex, the type falls back to Georgia and the system sans, and the layout is
// tables with inline styles, which is what every mail app (Gmail, Outlook, Apple Mail) renders alike.
import { RESEND_API_KEY } from "astro:env/server";
import { SELLER } from "../config/site";

export const C = {
  paper: "#fcfcfc", // --mono-0
  rule: "#dedede", // --mono-2
  muted: "#696969", // --mono-4
  ink: "#0d0d0d", // --mono-6
  blue: "#003cf8", // --logo-blue
  lime: "#baed3f", // --bg-lime
};
export const SERIF = "Georgia, 'Times New Roman', serif";
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\n/g, "<br>");

export const p = (html: string, muted = false) =>
  `<p style="margin:0 0 16px;font:16px/1.5 ${SANS};color:${muted ? C.muted : C.ink}">${html}</p>`;

export const link = (href: string, text: string) => `<a href="${href}" style="color:${C.blue};text-decoration:underline">${text}</a>`;

/** Label and value rows in a hairline box: what the mail is about, at a glance. */
export const facts = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border:1px solid ${C.rule};border-radius:8px;border-collapse:separate">
${rows
  .map(
    ([label, value], i) => `<tr><td style="padding:12px 16px;${i ? `border-top:1px solid ${C.rule};` : ""}">
<div style="font:11px/1.4 ${SANS};letter-spacing:.08em;text-transform:uppercase;color:${C.muted}">${label}</div>
<div style="font:16px/1.5 ${SANS};color:${C.ink}">${value}</div></td></tr>`,
  )
  .join("\n")}
</table>`;

export function layout(origin: string, preheader: string, heading: string, body: string) {
  return `<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="height:8px;background:${C.lime};border-radius:8px 8px 0 0;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:32px 32px 8px;background:#ffffff">
<a href="${origin}/"><img src="${origin}/email/logo.png" width="91" height="32" alt="TO·W" style="display:block;border:0"></a>
</td></tr>
<tr><td style="padding:24px 32px 16px;background:#ffffff">
<h1 style="margin:0 0 24px;font:400 32px/1.15 ${SERIF};color:${C.ink}">${heading}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 32px 32px;background:#ffffff;border-radius:0 0 8px 8px;border-top:1px solid ${C.rule}">
<p style="margin:0;font:12px/1.6 ${SANS};color:${C.muted}">${SELLER.name}, enskild firma · Org.nr ${SELLER.orgNumber}<br>${SELLER.address} · ${link(`${origin}/villkor/`, "Köpvillkor")}</p>
</td></tr>
</table></td></tr></table>
</body></html>`;
}

export type Mail = { subject: string; text: string; html: string };

/** From an address on the domain that only sends: a reply goes to reply_to. */
export async function send(mail: Mail & { to: string; reply_to: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Tove Wätte <butik@tovewatte.se>", ...mail }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

export const canSend = () => Boolean(RESEND_API_KEY);
