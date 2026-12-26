// Whether we may write down how somebody plays and on what kind of machine: the notes of game/record.js. The receipt of a ride asks (ui/ask.js), and /aporrito changes the answer at any time.
// What the game cannot do without needs no yes: the cookie with the number of the player, the shift, the rides, what the browser remembers for them. Greek law 3471/2006, article 4 (5), wants
// one for everything else that comes from somebody's machine, also when it does not say who they are, and a no may cost nobody anything.
const KEY = 'tarifas-log', hears = new Set();
const read = () => {
  try {
    return { yes: true, no: false }[localStorage.getItem(KEY)] ?? null;
  } catch {
    return null;
  }
};
let answer = read();
const tell = (now) => {
  if (now === answer) return;
  answer = now;
  for (const f of hears) f(now);
};
/** true or false once they have answered, or else null. */
export const allowed = () => answer;
export function allow(yes) {
  try {
    localStorage.setItem(KEY, yes ? 'yes' : 'no');
  } catch {} // then it holds for as long as the page is open
  // counts the answers, and after a no the server deletes the notes that it has
  void fetch('/play/allow', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ yes: !!yes }) }).catch(() => {});
  tell(!!yes);
}
/** Calls f with the new answer, also when it was given in another tab. */
export const onAllow = (f) => (hears.add(f), () => hears.delete(f));
globalThis.addEventListener?.('storage', (e) => (e.key === KEY || e.key === null) && tell(read()));
