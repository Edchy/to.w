// The two e-mails a waitlist signup sends (api/vantelista), in the site's e-mail look (lib/mail.ts).
// Tove's all share one subject per piece, so a search in her Gmail finds everyone waiting for it.
import { esc, facts, layout, link, p, type Mail } from "./mail";

type Signup = { email: string; title: string; slug: string; received: string; origin: string };

export const waitlistSubject = (title: string) => `Väntelista: ${title}`;

/** To the person: they are on the list, and what for. */
export function signupMail({ title, slug, origin }: Signup): Mail {
  const page = `${origin}/smycken/${slug}/`;
  const text = `Hej!\n\nDu står på väntelistan för ${title}. Jag mejlar dig när det finns igen.\n\nDin e-postadress används bara till det här. Vill du inte längre stå på listan, svara på mejlet så tar jag bort dig.\n\n${page}\n\nTove`;
  const html = layout(
    origin,
    `Jag mejlar dig när ${title} finns igen.`,
    "Du står på väntelistan",
    [
      p(`Hej! Du står på väntelistan för ${link(page, esc(title))}. Jag mejlar dig när det finns igen.`),
      p("Din e-postadress används bara till det här. Vill du inte längre stå på listan, svara på mejlet så tar jag bort dig.", true),
      `<p style="margin:24px 0 0;font:italic 20px/1.3 Georgia, 'Times New Roman', serif">Tove</p>`,
    ].join("\n"),
  );
  return { subject: `Du står på väntelistan för ${title}`, text, html };
}

/** To Tove: who is waiting, for what. */
export function waitlistMail({ email, title, received, origin }: Signup): Mail {
  const text = `${email} vill veta när ${title} finns igen.\n\nMottaget ${received}.\n\nSök på "${waitlistSubject(title)}" i Gmail för att hitta alla på listan.`;
  const html = layout(
    origin,
    `${esc(email)} väntar på ${esc(title)}.`,
    "Någon väntar",
    [
      facts([
        ["Smycke", esc(title)],
        ["E-post", link(`mailto:${esc(email)}`, esc(email))],
        ["Mottaget", esc(received)],
      ]),
      p(`Sök på <strong>${esc(waitlistSubject(title))}</strong> i Gmail för att hitta alla på listan. När smycket finns igen: ett mejl med alla i hemlig kopia (Bcc).`, true),
    ].join("\n"),
  );
  return { subject: waitlistSubject(title), text, html };
}
