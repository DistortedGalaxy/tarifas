// Greek passengers who speak with a model that we run ourselves, on a graphics card that we rent: Fish Audio Drama 3 (tools/drama). It stands next to ElevenLabs, and a part of the drivers hear it.
// Who does, and where the card is: lib/drama.ts. The page asks for it with another name of the voice (DRAMA in ./voices.ts).
// It looks like a voice of ./services.ts. When it is too slow or fails, ElevenLabs says what has not been said yet, in the voice that this passenger has on every other ride.
import { spelled } from './figures';
import type { Voice } from './services';
import { RATE } from './voices';

/** fell: why ElevenLabs had to say it, or a part of it. rests: it had failed again and again just before, and nobody asked it. full: it had enough to do. */
export type Fell = 'slow' | 'failed' | 'rests' | 'full' | 'off';
export type Speaker = Voice & { fell?: Fell; onfell?: ((why: Fell) => void) | null };
type How = { what?: 'answer' | 'fixed'; other: () => Voice; spent?: (what: string, n: number) => void; slow?: number; stalls?: number; health?: Health };

const SLOW = 1500; // ms until a piece can be heard: ElevenLabs needs about 600
const STALLS = 3000; // ms without anything new in the middle of a piece
const FIRST = 18, MORE = 90; // letters: the first sentence goes by itself, for it can be heard while the rest is still being written. After that whole sentences together, which sound more like one person
/** After so many failures in a row nobody waits for it any more, for so long. */
const FAILS = 3, RESTS = 60e3;
/** The card makes so many pieces side by side, each in half a second. More of them wait for one another, which is still soon enough up to MOST: then the next line is for ElevenLabs. Eight lines that begin in the same moment can all be heard after 0.8 s, of twelve some are too slow (RTX 5090, 27 December 2026). */
const SIDE = 8, MOST = 14;
/** What the model is given for a line. Figures as words (./figures.ts), and an end: it makes 21.5 of its frames for a second of speech, and one line in a hundred it does not know where to stop: it would go on with noises or words of its own for up to 20 seconds. No line needs longer than this. */
export const asked = (text: string) => {
  const input = spelled(text);
  return { input, max_new_tokens: Math.ceil((1.5 + input.length * 0.12) * 21.5) };
};
export class Health {
  /** Pieces that are being made. */
  doing = 0;
  private failed = 0;
  private until = 0;
  get rests() {
    return Date.now() < this.until;
  }
  say(well: boolean) {
    this.failed = well ? 0 : this.failed + 1;
    if (this.failed >= FAILS) (this.until = Date.now() + RESTS), (this.failed = FAILS - 1); // after that one try is enough to send it back
  }
}
const HEALTH = new Health();

/** «https://key@host»: the key goes along as a header, for nobody else may use the card. */
export function where(at: string) {
  const url = new URL(at), key = decodeURIComponent(url.username);
  url.username = url.password = '';
  return { url: url.href.replace(/\/$/, ''), headers: { 'content-type': 'application/json', ...(key && { authorization: 'Bearer ' + key }) } };
}
/** Where a piece can end: after a sentence of which there are at least so many letters. «Ο κ. Παππάς» is none. */
const end = (text: string, least: number) => {
  for (const m of text.matchAll(/(?<!\sκ|π\.χ)[.;!?…]+["»”’)]*(?=\s)/g)) if (m.index >= least) return m.index + m[0].length;
  return 0;
};

/** One line in this voice. It is asked for piece by piece, while Claude is still writing. */
export function drama(at: string, who: string, { what = 'answer', other, spent = () => {}, slow = SLOW, stalls = STALLS, health = HEALTH }: How): Speaker {
  const gone = new AbortController(), { url, headers } = where(at);
  let text = '', given = 0, ended = false, closed = false, backup: Voice | null = null, turn = Promise.resolve(), finish = () => {};
  const over = new Promise<void>((ok) => (finish = ok));
  /** From this letter on ElevenLabs reads. */
  const fall = (from: number, why: Fell) => {
    if (closed || backup) return;
    v.fell = why;
    v.onfell?.(why); // before the other one can be heard: from now on the page takes it for that one
    spent('drama:' + why, 1);
    const b = (backup = other()), rest = text.slice(from);
    b.onaudio = (a) => v.onaudio?.(a);
    if (rest.trim()) void b.write(rest);
    if (ended) void b.end();
    void b.over.then(() => ((v.error = b.error), (v.whole = b.whole), finish()));
  };
  /** One piece of it, from this letter on. Its sound is kept until those before it are over. */
  const piece = (from: number, words: string) => {
    const mine = new AbortController(), kept: Buffer[] = [], t0 = performance.now(), signal = AbortSignal.any([gone.signal, mine.signal]);
    let playing = false, odd: Buffer = Buffer.alloc(0), first = 0, late = false;
    const out = (b: Buffer) => v.onaudio?.(b.toString('base64'));
    let timer = setTimeout(() => ((late = true), mine.abort()), slow);
    const crowded = ++health.doing > SIDE;
    spent('letters:drama', words.length);
    const read = (async () => {
      const r = await fetch(url + '/v1/audio/speech', { method: 'POST', headers, signal, body: JSON.stringify({ ...asked(words), voice: who, stream: true, response_format: 'pcm', sample_rate: RATE }) });
      if (!r.ok || !r.body) throw new Error(`Drama ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
      for await (const bit of r.body as unknown as AsyncIterable<Uint8Array>) {
        clearTimeout(timer);
        timer = setTimeout(() => mine.abort(), stalls);
        const all = Buffer.concat([odd, bit]), even = all.length & ~1; // two bytes are one number, and may come apart
        odd = all.subarray(even);
        if (!even) continue;
        if (!first) (first = performance.now() - t0), spent('drama:pieces', 1), spent('drama:ms', Math.round(first));
        const b = all.subarray(0, even);
        if (playing) out(b);
        else kept.push(b);
      }
      if (!first) throw new Error('Drama: silent');
    })().finally(() => (clearTimeout(timer), health.doing--));
    read.catch(() => {}); // it is looked at when its turn comes
    turn = turn.then(async () => {
      if (backup || closed) return mine.abort();
      playing = true;
      kept.splice(0).forEach(out);
      try {
        await read;
        health.say(true);
      } catch (e) {
        if (closed) return;
        if (!late || !crowded) health.say(false); // slow because of the others is no fault of the card
        if (!late) console.warn('[drama]', (e as Error).message);
        fall(first ? from + words.length : from, late ? 'slow' : 'failed'); // half of a piece has been heard: nobody hears that half twice
      }
    });
  };
  const cut = () => {
    for (let n; !ended && what === 'answer' && (n = end(text.slice(given), given ? MORE : FIRST)); ) piece(given, text.slice(given, (given += n)));
  };
  const v: Speaker = {
    onaudio: null, onfell: null, error: undefined, whole: false, over,
    async write(bit) {
      text += bit;
      if (backup) return backup.write(bit);
      cut();
    },
    async end() {
      if (ended) return;
      ended = true;
      if (backup) return backup.end();
      const rest = text.slice(given);
      if (rest.trim()) piece(given, rest);
      given = text.length;
      void turn.then(() => backup || closed || ((v.whole = true), finish()));
    },
    close() {
      closed = true;
      gone.abort();
      backup?.close();
      finish();
    },
  };
  if (health.rests) fall(0, 'rests');
  else if (health.doing >= MOST) fall(0, 'full');
  return v;
}
