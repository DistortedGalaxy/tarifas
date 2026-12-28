// The first passenger of somebody new, who says how things are done: that the arrow shows the way, that they are an AI and answer, that the others answer only with a pass, and that there is more to find. It is one passenger like any other, with a trade and a face, and between these lines there is only what the driver asks.
// Who has this passenger is drawn by the server (lib/tutorial.ts): a trial since 28 Dec 2026. What they know of the game, and what they only hint at, is in lib/talk/roles.ts.
import { open } from './workshop.js';

/** Recorded in every voice that can be the first (LATER in lib/prompts.ts), so none of it says whether a man or a woman speaks. The words are the owner's. */
export const LINES = {
  hello: ['Πρώτη μέρα; Καλώς ήρθατε. Το βέλος δείχνει τον δρόμο.', 'First day? Welcome. The arrow shows the way.'],
  ai: ['Μην τρομάξετε, είμαι τεχνητή νοημοσύνη. Μιλήστε μου, απαντάω.', "Don't be alarmed, I'm an artificial intelligence. Talk to me, I answer."],
  pass: ['Σήμερα κερνάω εγώ την κουβέντα. Οι άλλοι πελάτες απαντούν μόνο με πάσο.', 'Today the talk is on me. The other passengers only answer with a pass.'],
  has: ['Έχετε και πάσο, βλέπω. Θα σας απαντούν όλοι.', 'And you have a pass, I see. They will all answer you.'],
  others: ['Τα άλλα ταξί τα οδηγούν αληθινοί παίκτες.', 'The other taxis are driven by real players.'],
  more: ['Κυκλοφορούν και κάτι παράξενοι πελάτες. Δεν λέω ποιοι, θα τους γνωρίσετε.', "There are some strange passengers about. I won't say who, you will meet them."],
  bye: ['Κρατήστε τα ρέστα. Στον δρόμο πουλάνε διάφορα, θα σας χρειαστούν.', 'Keep the change. They sell all sorts of things on the road, you will need it.'],
};
/** How many of them there are, the most first: the number is rounded down, and with fewer than the last one there is none. Every step is recorded in every voice, so there are few. */
export const COUNTS = [[200, 'Πάνω από διακόσιοι παίζουν τώρα.', 'Over two hundred are playing now.'], [100, 'Πάνω από εκατό παίζουν τώρα.', 'Over a hundred are playing now.'], [50, 'Πάνω από πενήντα παίζουν τώρα.', 'Over fifty are playing now.']];
/** And only to those who have the wireless on and may speak on it: it is for adults, and whoever wants none is not asked again. */
export const RADIO = ['Τους μιλάτε στον ασύρματο.', 'You can talk to them on the wireless.'];
/** What the driver could ask, on the note beside the button to talk. */
export const ASK = [['Ρωτήστε ό,τι θέλετε για το παιχνίδι.', 'Ask anything about the game.'], ['Πώς βγάζω πιο πολλά λεφτά;', 'How do I make more money?']];
const START = 2, SPEAKS = 13, TELLS = 40, OTHERS = 62; // seconds into the ride from which the first four may be said
const GAP = 9, AFTER = 3; // seconds of peace between two of them, and after an answer: the driver may want to ask on
const NEAR = 320, SHORT = 220, END = 90; // metres before the end where the last one is due, up to where the one about the others may still come before it on a short ride, and where nothing new begins

/** ?tutorial and ?tutorial=0 choose, to try it out. */
const wanted = (() => {
  const v = new URLSearchParams(globalThis.location?.search).get('tutorial');
  return v === null ? null : v !== '0';
})();

export class Host {
  constructor(fares, chosen = wanted) {
    this.f = fares;
    this.chosen = chosen;
  }
  /** Somebody gets in. was: the same ride, before the page was closed: then it goes on as it was. */
  board(R, was) {
    const { record } = this.f.g;
    R.host = was ? was.host || null : R.first && !R.p.guest && !R.tourist && (this.chosen ?? record.tutorial === 'on') ? { said: [], at: 0 } : null;
    if (R.host) this.f.g.sound.preload(Object.values(LINES).map((l) => l[0]), R.p.voice);
  }
  /** Whether the driver can be heard at all: not without a microphone, nor when there are no answers left. */
  get hears() {
    const { on, can } = this.f.talk;
    return on && !!can.hear;
  }
  /** What is due now, or undefined. */
  due(R, d) {
    const { said } = R.host, has = (id) => said.includes(id), half = R.left < R.dist / 2, end = R.left < Math.max(NEAR, R.dist * 0.3);
    if (!has('hello')) return 'hello';
    if (this.hears && !has('ai')) return R.t > SPEAKS || half ? 'ai' : undefined;
    if (this.hears && has('ai') && !has('pass') && (R.turns || R.t > TELLS || half)) return 'pass'; // once they have had all their answers the page says it, in talk.js
    if (!has('others') && (!end || d > SHORT) && (R.t > (this.hears ? OTHERS : SPEAKS) || half)) return 'others';
    return !has('more') && end && d > END ? 'more' : undefined;
  }
  update(R, d) {
    const { f } = this, H = R.host;
    if (f.talk.busy || f.hush > 0) return void (H.at = R.t); // since when it has been quiet
    if (R.told || !open(f, R) || R.t < START) return;
    const id = this.due(R, d);
    if (!id || (H.said.length && R.t - H.at < (id === 'pass' && R.turns ? AFTER : GAP))) return;
    this.say(R, id);
  }
  say(R, id) {
    const { hud, record } = this.f.g;
    R.host.said.push(id);
    record.note('tutorial', { line: id, ride: R.key, t: Math.round(R.t) });
    this.f.say(...(id === 'others' ? this.others : LINES[id === 'pass' && this.pass ? 'has' : id]));
    if (id !== 'ai') return;
    R.invited = true;
    if (!R.turns) hud.advice(...ASK);
  }
  /** Whether they have a pass, or keys of their own: then there is nothing to explain about it. */
  get pass() {
    return !this.f.talk.can.tasting;
  }
  /** The other players, how many as far as we know, and the wireless if it is there for this driver. */
  get others() {
    const { record, licence } = this.f.g, { extra, only } = licence || {}, some = COUNTS.find(([n]) => record.drivers > n), all = [LINES.others, ...(some ? [some.slice(1)] : []), ...(extra?.on && !only ? [RADIO] : [])];
    return [0, 1].map((k) => all.map((l) => l[k]).join(' '));
  }
  /** As they pay. */
  bye(R) {
    R.host.said.push('bye');
    this.f.g.record.note('tutorial', { line: 'bye', ride: R.key, t: Math.round(R.t) });
    return LINES.bye;
  }
}
