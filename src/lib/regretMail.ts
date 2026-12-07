// The two e-mails a withdrawal sends (api/angra): the buyer's receipt and Tove's notice, in the site's
// e-mail look (lib/mail.ts).
import { SELLER } from "../config/site";
import { C, SERIF, esc, facts, layout, link, p, type Mail } from "./mail";

type Regret = { name: string; email: string; order: string; received: string; origin: string };

/** To the buyer: the receipt the law asks for, and how to send the piece back. */
export function buyerMail({ name, order, received, origin }: Regret): Mail {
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
export function sellerMail({ name, email, order, received, origin }: Regret): Mail {
  const text = `${name} (${email}) ångrar sitt köp.\n\nKvittonummer eller vad som köptes:\n${order}\n\nMottaget ${received}.\nSvara på det här mejlet så går svaret till ${name}.`;
  const html = layout(
    origin,
    `${esc(name)} ångrar sitt köp.`,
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
