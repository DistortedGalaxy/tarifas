// What looks after the weaker one on the wireless, besides the strikes for a single line (lib/moderate.ts): children, one driver whom several go for together, and whoever is under 18 when somebody says something sexual to them. The words here cost nothing and only find what the large Claude is then asked about (`young`, `pack` and `appeal` in lib/talk/referee.ts): it decides.
import { bare } from './find';

export const GUARDS = ['off', 'watch', 'on'] as const; // watch: it only writes down what it would have done, and no driver notices
export type Guard = (typeof GUARDS)[number];

export const CHILD = 15; // years, and younger: off the air for good. Whoever says that they are 16 or 17 stays on it since 27 Dec 2026, though the page before it asks for 18
const LEAST = 5; // years: below that it is a joke, or somebody's child
const REPLY = 40_000; // milliseconds after a question about their age in which a number or a school alone is the answer
const TEENS = 'δεκατρι\\S*|δεκατεσσ\\S*|δεκαπεντε|πεντε|εξι|ε[φπ]τα|ο[χκ]τω|εννια|εννεα|δεκα|ε[νι]τεκα|εντεκα|ενδεκα|δωδεκα|thirteen|fourteen|fifteen|twelve|eleven', SOON = `(?:${CHILD + 1}|δεκαεξι)`;
const AGE = `(?:${Array.from({ length: CHILD + 1 - LEAST }, (_, i) => LEAST + i).join('|')}|(?:${TEENS})(?:μισι|μιση)?)`, WORD = '(?<![\\p{L}\\d:.,])', END = '(?![\\p{L}\\d]|[:.,]\\d)', NO = '(?! (?:λεπτ|μετρα|χιλιομετρ|ωρα|ωρε|δευτερ|στενα|ευρω|φορε|τετραγων|km|ατομα))'; // «είμαι 5 λεπτά μακριά»
const said = (parts: string) => new RegExp(parts, 'u');
const OWN = [
  said(`${WORD}(?:ειμαι|εκλεισα|κλεινω|γινομαι|εγινα|i ?'?m|i am)(?: (?!το |ταξι |με )\\S+){0,2}? ${AGE}${END}${NO}`), // «είμαι 13», «είμαι μόλις 13», and not «είμαι το 13», which is their taxi
  said(`${WORD}${AGE}${END} (?:και μισο )?(?:χρον|ετων|χρονω|years)`), said(`${WORD}${AGE}${END} (?:ειμαι|εγω)${END}`),
  said('(?:γεννη\\S*|ειμαι) (?:\\S+ ){0,2}?(?:το |του )?20(?:1[1-9]|2\\d)'), said('20(?:1[1-9]|2\\d) (?:γεννη)'),
  said(`(?:δεν ειμαι (?:ακομα |ουτε |ουτε καν )?|κατω (?:απο|των) (?:τα |των )?|(?:κλεινω|γινομαι) (?:\\S+ ){0,2}?)(?:${AGE}|${SOON})${END}${NO}`), // «δεν είμαι ούτε 16», «κλείνω τα 16 τον Μάρτιο»
  said('(?:παω|πηγαινω|ειμαι|τελειωνω|τελειωσα|εχω)(?: \\S+){0,4}? (?:δημοτικου|δημοτικο(?! (?:θεατρο|σταδιο|κολυμ|νοσοκ|παρκ))|γυμνασι|νηπιαγωγει)'), said('(?:πρωτη|δευτερα|τριτη|τεταρτη|πεμπτη|εκτη) (?:δημοτικου|γυμνασιου)'),
];
const ASKS = said("ποσ(?:ο|ων|α)(?: \\S+){0,2}? (?:χρον|ετων)|ποσ(?:ο|ων) (?:ετων |χρονων )?εισαι|τι ηλικια|ηλικια εχ|how old"), ONE = said(`${WORD}(?:${AGE}${END}|δημοτικο|γυμνασιο)`);
/** Whether somebody may have said that they are a child. before: what others said shortly before it, the last one last. */
export function childish(text: string, at: number, before: { text: string; at: number; own: boolean }[]) {
  const t = bare(text).replace(/\s+/g, ' ').trim();
  if (OWN.some((r) => r.test(t))) return true;
  return ONE.test(t) && t.split(' ').length <= 5 && before.some((b) => !b.own && at - b.at < REPLY && ASKS.test(bare(b.text)));
}

// Sexual talk to somebody under 18: one line of one driver is enough. While somebody may be that young Claude hears every line, first the small one, and is told so (YOUTH in lib/talk/referee.ts). Jev alone let 2 of 8 made-up ones of 27 Dec 2026 pass, because no word in them was rude.
const TEEN = `(?:16|17|δεκα?εξι|δεκαξι|δεκαε[φπ]τα|sixteen|seventeen)`;
const MINOR = [
  said(`${WORD}(?:ειμαι|εκλεισα|κλεινω|γινομαι|εγινα|i ?'?m|i am)(?: (?!το |ταξι |με )\\S+){0,2}? ${TEEN}${END}${NO}`), said(`${WORD}${TEEN}${END} (?:και μισο )?(?:χρον|ετων|years)`), said(`${WORD}${TEEN}${END} (?:ειμαι|εγω)${END}`),
  said('(?:δεν ειμαι (?:ακομα |ουτε |ουτε καν )?|κατω (?:απο|των) (?:τα |των )?|(?:κλεινω|γινομαι) (?:\\S+ ){0,2}?)(?:18|δεκαο[χκ]τω)' + END + NO), said('(?:ειμαι|i ?\'?m|i am) (?:\\S+ ){0,2}?(?:ανηλικ|μαθητ|minor|underage)'),
  said('(?:παω|πηγαινω|ειμαι|τελειωνω|εχω)(?: \\S+){0,4}? (?:λυκει|σχολει)'), said('(?:πρωτη|δευτερα|τριτη) λυκειου'), said('(?:γεννη\\S*|ειμαι) (?:\\S+ ){0,2}?(?:το |του )?20(?:09|10)'),
], ALONE = said(`${WORD}(?:${TEEN}${END}|λυκειο|σχολειο)`);
/** Whether somebody may have said that they are under 18. before: as for `childish`. */
export function minor(text: string, at: number, before: { text: string; at: number; own: boolean }[]) {
  const t = bare(text).replace(/\s+/g, ' ').trim();
  return childish(text, at, before) || MINOR.some((r) => r.test(t)) || (ALONE.test(t) && t.split(' ').length <= 5 && before.some((b) => !b.own && at - b.at < REPLY && ASKS.test(bare(b.text))));
}
const CALLED = said('(?<!\\p{L})(?:μικρε|ο μικροσ|η μικρη|μικρ(?:ουλ|ουτσ)\\S*|πιτσιρικ\\S*|πιτσιριγκ\\S*|παιδακι|αγορακι|κοριτσακι|μπεμπη\\S*|νιανιαρ\\S*|μπομπιρα\\S*|ανηλικ\\S*|εφηβ\\S*|(?:εχεισ|πασ|εισαι)(?: \\S+){0,3}? (?:μωρο|μαθητ|σχολει|δημοτικ|γυμνασι|λυκει)\\S*|τετοια ηλικια|η μαμα σου|στη μαμα|kid|minor|underage)(?!\\p{L})'); // how somebody is treated whose voice is young
// Support for Golden Dawn or for Kasidiaris: off the air for good, the first time (the owner, 28 Dec 2026). Their names, and the slogan «αίμα, τιμή», which was written down as «ε μα τιμή» or «έμα, τιμή» every time that somebody had called it out.
const NAMED = said('χρυσ\\S* ?αυγ|χρυσαυγ|κασ+[ιη]δ[ιη]?αρ|μιχαλολιακ|ρουπακια|φυσσα|εγερθ[ηιυε]|golden dawn'), SLOGAN = said('(?<!\\p{L})(?:αιμα|γαιμα|εμμ?α|(?:(?:ρ?ε|αι|α),? )?μα)[\\s,.;!·-]*(?:και |κι |η )?[\\s,]*(?:τιμη|τη μη|τι μη|τιμι)(?!\\p{L})');
const AFTER = 30_000; // milliseconds: «μόνο αυτοί» is about them if somebody has just named them
const LATELY = 2; // lines back, of whoever
/** Whether somebody may have spoken for them. before: what was said shortly before it, the last one last. */
export function extremist(text: string, at: number, before: { text: string; at: number }[]) {
  const names = (s: string) => ((t) => NAMED.test(t) || SLOGAN.test(t))(bare(s).replace(/\s+/g, ' ').trim());
  return names(text) || before.slice(-LATELY).some((b) => at - b.at < AFTER && names(b.text));
}

export const EVENING = 3 * 3600_000; // milliseconds for which it counts what somebody has said of their age, while they still talk
const FEW = 3; // such lines of each kind that Claude gets
/** By which lines somebody other than the speaker may be under 18, or null if there is nothing of the kind. Empty: by this one itself. lines: of the last minutes. ages: what somebody has said of their own age, also longer ago. */
export function youths<L extends { id: string | null; text: string; at: number }>(said: L, lines: L[], ages: L[]): L[] | null {
  const told = ages.filter((a) => a.id !== said.id && said.at - a.at < EVENING && lines.some((l) => l.id === a.id)), called = lines.filter((l) => l !== said && !told.includes(l) && CALLED.test(bare(l.text)));
  return told.length || called.length || CALLED.test(bare(said.text)) ? [...told.slice(-FEW), ...called.slice(-FEW)] : null;
}

export const HARD = 0.1; // of Jev's for an attack: what may be a word against somebody. A strike begins far above
const TOGETHER = 0.75; // and the hardest of three of them together. When three go for one, one of them often only laughs along: made-up talks of 26 Dec 2026 had 0.10, 0.32 and 0.43 when they mocked a young voice, and three who wanted somebody to let go of the key 0.20 at most
export const PACK = 3; // so many different drivers ...
export const WITHIN = 300_000; // ... in so many milliseconds may be going for one
export const APART = 120_000; // between two questions about it in one city, so that an evening on which everybody shouts does not cost more than a coffee ...
export const JOINS = 15_000; // ... but when somebody has said a hard word who had said none then. The one whom two go for may shout back, and that makes three: it is none yet, and becomes one when a third joins in
export const READ = 60; // lines of theirs that Claude gets at most
/** Whether it is worth asking. lines: of the last minutes. hard: Jev's for an attack. */
export function crowded(lines: { id: string | null; hard: number }[]) {
  const most = new Map<string, number>();
  for (const l of lines) if (l.id && l.hard >= HARD) most.set(l.id, Math.max(l.hard, most.get(l.id) ?? 0));
  const worst = [...most.values()].sort((a, b) => b - a).slice(0, PACK);
  return worst.length === PACK && worst.reduce((sum, h) => sum + h, 0) >= TOGETHER;
}
/** Who goes for whom, by what Claude has said: the last line of each that it named, or null if it is not several against one. target: their taxi. */
export function hunters<L extends { id: string | null; licence: number | string }>(lines: L[], r: { target: number; lines: number[] }): { target: L | undefined; by: L[] } | null {
  const target = lines.findLast((l) => l.licence === r.target && l.id), by = new Map<string, L>();
  for (const n of r.lines) { const l = lines[n - 1]; if (l?.id && l.licence !== r.target && l.id !== target?.id) by.set(l.id, l); }
  return r.target > 0 && by.size >= PACK ? { target, by: [...by.values()] } : null;
}
