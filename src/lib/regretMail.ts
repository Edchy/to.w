// The two e-mails a withdrawal sends (api/angra): the buyer's receipt and Tove's notice. Each as styled
// HTML and as plain text. E-mail apps know no CSS variables, oklch or web fonts: the tokens below are
// tokens.css's colours in hex, the type falls back to Georgia and the system sans, and the layout is
// tables with inline styles, which is what every mail app (Gmail, Outlook, Apple Mail) renders alike.
import { SELLER } from "../config/site";

const C = {
  paper: "#fcfcfc", // --mono-0
  rule: "#dedede", // --mono-2
  muted: "#696969", // --mono-4
  ink: "#0d0d0d", // --mono-6
  blue: "#003cf8", // --logo-blue
  lime: "#baed3f", // --bg-lime
};
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\n/g, "<br>");

const p = (html: string, muted = false) =>
  `<p style="margin:0 0 16px;font:16px/1.5 ${SANS};color:${muted ? C.muted : C.ink}">${html}</p>`;

const link = (href: string, text: string) => `<a href="${href}" style="color:${C.blue};text-decoration:underline">${text}</a>`;

/** Label and value rows in a hairline box: what the mail is about, at a glance. */
const facts = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border:1px solid ${C.rule};border-radius:8px;border-collapse:separate">
${rows
  .map(
    ([label, value], i) => `<tr><td style="padding:12px 16px;${i ? `border-top:1px solid ${C.rule};` : ""}">
<div style="font:11px/1.4 ${SANS};letter-spacing:.08em;text-transform:uppercase;color:${C.muted}">${label}</div>
<div style="font:16px/1.5 ${SANS};color:${C.ink}">${value}</div></td></tr>`,
  )
  .join("\n")}
</table>`;

function layout(origin: string, preheader: string, heading: string, body: string) {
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

type Regret = { name: string; email: string; order: string; received: string; origin: string };

/** To the buyer: the receipt the law asks for, and how to send the piece back. */
export function buyerMail({ name, order, received, origin }: Regret) {
  const address = SELLER.address.replace(", ", "\n");
  const text = [
    `Hej ${name},`,
    `Jag har tagit emot att du ångrar ditt köp. Mottaget ${received}.`,
    `Det gäller: ${order}`,
    `Skicka tillbaka smycket inom 14 dagar, väl förpackat, till:\n${SELLER.name}\n${address}\n\nReturfrakten betalar du.`,
    "Hämtade du smycket i Järna kan du lämna tillbaka det där också. Svara på mejlet så bestämmer vi var.",
    "Du får tillbaka pengarna inom 14 dagar, när smycket har kommit fram. Har du frågor, svara på det här mejlet.",
    SELLER.name,
  ].join("\n\n");
  const html = layout(
    origin,
    `Mottaget ${received}. Så skickar du tillbaka smycket.`,
    "Du har ångrat ditt köp",
    [
      p(`Hej ${esc(name)}, jag har tagit emot att du ångrar köpet. Här är ditt mottagningsbevis.`),
      facts([
        ["Mottaget", esc(received)],
        ["Det gäller", esc(order)],
      ]),
      `<h2 style="margin:0 0 12px;font:400 22px/1.25 ${SERIF};color:${C.ink}">Så skickar du tillbaka smycket</h2>`,
      p("Skicka det inom 14 dagar, väl förpackat, till:"),
      p(`<strong>${SELLER.name}</strong><br>${esc(address)}`),
      p("Returfrakten betalar du. Hämtade du smycket i Järna kan du lämna tillbaka det där också: svara på mejlet så bestämmer vi var."),
      p("Du får tillbaka pengarna inom 14 dagar, när smycket har kommit fram. Har du frågor, svara på det här mejlet."),
      `<p style="margin:24px 0 0;font:italic 20px/1.3 ${SERIF};color:${C.ink}">Tove</p>`,
    ].join("\n"),
  );
  return { subject: "Mottagningsbevis: du har ångrat ditt köp", text, html };
}

/** To Tove: who, which order, and where to find it. */
export function sellerMail({ name, email, order, received, origin }: Regret) {
  const text = `${name} (${email}) ångrar sitt köp.\n\nKvittonummer eller vad som köptes:\n${order}\n\nMottaget ${received}.\nSvara på det här mejlet så går svaret till ${name}.`;
  const html = layout(
    origin,
    `${name} ångrar sitt köp.`,
    "Ett köp har ångrats",
    [
      facts([
        ["Namn", esc(name)],
        ["E-post", link(`mailto:${esc(email)}`, esc(email))],
        ["Det gäller", esc(order)],
        ["Mottaget", esc(received)],
      ]),
      p(`Svara på det här mejlet så går svaret till ${esc(name)}.`),
      p(
        `Beställningen hittar du i ${link("https://dashboard.stripe.com/payments", "Stripe")}: sök på e-postadressen eller kvittonumret. Mottagningsbeviset har redan skickats till kunden.`,
        true,
      ),
    ].join("\n"),
  );
  return { subject: `Ångrat köp: ${name}`, text, html };
}
