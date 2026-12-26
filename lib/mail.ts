// What goes out by email. Resend carries it, and without RESEND_API_KEY nothing here does anything.
// The code of a pass, to whoever has just paid for it: a browser forgets, and the page inside another app is not opened twice. The address is the one they have given to Stripe. It goes from there to Resend, and is neither kept nor logged here.
// And the links into /admin, for those who have an account there: what they say is in lib/accounts.ts.
import * as FINE from '../src/game/fine.js';
import { lasts } from '../src/game/lasts.js';
import { shown } from './codes';
import { count } from './guard';
import { key } from './keys';
import { NAME, SITE } from './site';
import { why } from './why';

const FROM = 'hello@tarifas.cab'; // resend.com/domains has to know the part behind the @
const AGAIN = [0, 5e3, 60e3, 600e3]; // milliseconds before each time we try. After that they still have the code in the menu

export const mails = () => !!key('RESEND_API_KEY');
/** Opens «Έχω κωδικό» with the code in it. Unlike the link in codes.ts it does not take the pass by itself: programs open the links of a letter before people do, and the pass would leave the cab of whoever has just paid. And what stands behind a # is sent to nobody. */
export const link = (code: string) => `${SITE}/#code=${shown(code)}`;

export type Bought = { id: string; code: string; fine: boolean; hours: number; until: Date };
const greek = (o: Intl.DateTimeFormatOptions, t: Date) => t.toLocaleString('el', { timeZone: 'Europe/Athens', ...o });

export type Letter = { subject: string; text: string; html: string };
export const para = (text: string, more = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;${more}">${text}</p>`;
export const button = (to: string, text: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px"><tr><td style="background:#1b1a17"><a href="${to}" style="display:inline-block;padding:14px 22px;color:#f2b008;font-size:17px;font-weight:800;text-decoration:none">${text}</a></td></tr></table>`;
export const FAINT = 'color:#5d594e;font-size:14px';
/** Our paper. Tables, and every look on the thing itself: Outlook knows nothing else. No pictures, which many do not show, and nothing that tells us whether it was read. head: what stands on the yellow. */
export const sheet = (head: string, body: string) => `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${NAME}</title></head>
<body style="margin:0;padding:0;background:#e9e4d6">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#e9e4d6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:480px;background:#fffdf4;color:#1b1a17;font-family:'Avenir Next','Helvetica Neue',Arial,sans-serif;text-align:left">
<tr><td style="padding:14px 24px;background:#1b1a17;color:#f2b008;font-size:22px;font-weight:900">ΤΑΡΙΦΑΣ</td></tr>
<tr><td style="padding:22px 24px;background:#f2b008">${head}</td></tr>
<tr><td style="padding:22px 24px 8px">${body}</td></tr>
</table></td></tr></table></body></html>`;

/** The letter itself. Nothing in it comes from the buyer. */
export function letter({ code, fine, hours, until }: Bought): Letter {
  const it = shown(code), to = link(code), end = `${greek({ day: 'numeric', month: 'long' }, until)}, ${greek({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, until)}`;
  const what = `${fine ? `${FINE.NAME}: ` : ''}${lasts(hours)} με κουβέντα και χωρίς ουρά${fine ? `, ${FINE.BRIEF}` : ''}.`, ends = `Ισχύει ως: ${end} (ώρα Ελλάδας).`;
  const here = 'Εκεί που πληρώσατε παίζετε ήδη και δεν χρειάζεται να κάνετε τίποτα. Ο κωδικός είναι για άλλη συσκευή, ή αν τον ξεχάσει ο browser σας.';
  const one = 'Δουλεύει σε ένα ταξί τη φορά. Αν τον δώσετε στον κουνιάδο σας, οδηγεί εκείνος.', slip = 'Η απόδειξη έρχεται χωριστά, από τη Stripe. Για ό,τι άλλο, απαντήστε σε αυτό το email.';
  return {
    subject: `Ο κωδικός σας: ${it}`,
    text: [NAME, it, `${what}\n${ends}`, here, `Ανοίξτε το παιχνίδι με τον κωδικό:\n${to}`, one, slip].join('\n\n') + '\n',
    html: sheet(`<span style="font-size:14px;font-weight:600">Ο κωδικός σας</span><br><strong style="font-size:38px;line-height:1.2;font-weight:900;white-space:nowrap">${it}</strong>`, `${para(`<strong>${what}</strong><br>${ends}`)}${para(here)}
${button(to, 'Παίξτε σε άλλη συσκευή')}
${para(one)}${para(slip, FAINT)}`),
  };
}

/** Hands a letter to Resend, again and again if it has to be. name: its own, the same every time, letter by letter: by it Resend sees that it has it already, if only its answer got lost. Nothing that goes wrong here is anybody else's trouble. */
export async function carry(to: string, name: string, what: Letter, waits = AGAIN): Promise<'sent' | 'failed'> {
  let wrong = '';
  const ask = { method: 'POST', headers: { authorization: `Bearer ${key('RESEND_API_KEY')}`, 'content-type': 'application/json', 'idempotency-key': name }, body: JSON.stringify({ from: `${NAME} <${FROM}>`, to, ...what }) };
  for (const wait of waits) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait).unref());
    const r = await fetch('https://api.resend.com/emails', { ...ask, signal: AbortSignal.timeout(10_000) }).catch((e: unknown) => why(e));
    if (typeof r !== 'string' && r.ok) return 'sent';
    const said = typeof r === 'string' ? null : await r.json().catch(() => null);
    wrong = typeof r === 'string' ? r : `Resend ${r.status} ${said?.name || ''}: ${String(said?.message || '').slice(0, 200)}`;
    // it was busy, or is still at it. Everything else stays wrong however often we ask, also when the letters of the day are used up
    if (typeof r !== 'string' && r.status < 500 && !/^(rate_limit_exceeded|concurrent_idempotent_requests)$/.test(said?.name)) break;
  }
  mute(wrong);
  return 'failed';
}
/** What went wrong may have the address in it. */
export const mute = (wrong: string) => console.warn('[mail]', wrong.replace(/\S+@\S+/g, '…'));

/** Sends the code. Whoever has paid never waits for this. Should the server stop between two tries, the letter is lost. */
export async function post(to: string | null | undefined, p: Bought, waits = AGAIN) {
  if (!mails()) return;
  try {
    const is = to ? await carry(to, `code/${p.id}`, letter(p), waits) : 'none';
    if (!to) mute('Stripe has no address');
    await count({ [`mail:${is}`]: 1 });
  } catch (e) {
    mute(why(e));
  }
}
