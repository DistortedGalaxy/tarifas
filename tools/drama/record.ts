// Records with our own model (lib/talk/drama.ts) everything that a Greek passenger says and that has a recording by ElevenLabs, for whoever hears passengers in B: what is in public/voices, and of public/spoken where they want to go and what they say in one city only. All of it goes into public/voices/b, with a list for each city that says how long each one is (loadSecond in src/game/audio.js).
// It asks the card that serve.py runs on, so it costs nothing but the time that the card is rented anyway. usage: [CITY_ID=thessaloniki] AT=https://key@host npx tsx tools/drama/record.ts [--only=anna,stavros] [--max=20] [--at=16]
// The takes are kept in data/drama (or RAW), and one that is there is not made again: delete it for another try. --pack only packs what is there, --list=<file> writes down what there should be, as [{ file, text, who, usual }]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { CITY } from '#here';
import { BROUGHT, ways } from '../../lib/spoken';
import { asked as given, where } from '../../lib/talk/drama';
import { DRAMA } from '../../lib/talk/voices';
import { even } from '../../src/game/cast.js';
import { REACT } from '../../src/game/tales.js';
import { asked } from '../asked';
import { read, said } from '../said';

const run = promisify(execFile), root = fileURLToPath(new URL('../..', import.meta.url)), out = root + 'public/voices/b/', raw = process.env.RAW || root + 'data/drama/', RATE = 44100;
const flag = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3), json = (f: string) => JSON.parse(readFileSync(root + f, 'utf8'));
const book: { lines: Record<string, string[]>; secs: Record<string, Record<string, number[]>> } = json('public/voices/voices.json'), WHO = Object.values(DRAMA);
const places: Record<string, number> = Object.fromEntries(Object.values(json(CITY.files ? `src/cities/${CITY.id}/asked.json` : 'lib/asked-made.json') as Record<string, Record<string, [string, number]>>).flatMap((o) => Object.values(o)));
const GASPS = new Set(REACT.wow.slice(0, 2).map((l: string[]) => l[0])); // as in tools/talk-voices.mjs
/** as: what the voice is given to read. usual: how long ElevenLabs takes for it. small: like the others in public/spoken, which have to be there at once */
type Job = { name: string; who: string; text: string; as: string; usual: number; small: boolean };
const main = WHO.flatMap((who) => Object.entries(book.secs[who]).filter(([set]) => set !== 'out').flatMap(([set, secs]) => secs.flatMap((s, i): Job[] => (s ? [{ name: `${who}-${set}${i}`, who, text: book.lines[set][i], as: (GASPS.has(book.lines[set][i]) ? '[gasps] ' : '') + book.lines[set][i], usual: s, small: false }] : []))));
const plain = (text: string) => read(text).replace(/\[(?!sighs\])[a-z ]+\] /g, ''); // the other moods in brackets are those of ElevenLabs
const twins = new Map([
  ...(await asked()).flatMap(ways).filter((w) => places[w.id]).map((w) => ({ name: w.id, who: w.who, text: w.aloud ?? w.text, as: w.aloud ?? w.text, usual: places[w.id], small: true })),
  ...(CITY.files ? said(CITY.id as 'thessaloniki') : []).flatMap(ways).filter((w) => BROUGHT[w.id]).map((w) => ({ name: w.id, who: w.who, text: w.text, as: plain(w.text), usual: BROUGHT[w.id], small: true })),
].filter((j) => WHO.includes(j.who)).map((j): [string, Job] => [j.name, j]));
const jobs = [...main, ...twins.values()].filter((j) => !flag('only') || flag('only')!.split(',').includes(j.who)), take = (j: Job) => `${raw}${j.name}.wav`;
const each = async (list: Job[], at: number, work: (j: Job) => Promise<void>) => {
  const queue = [...list];
  await Promise.all(Array.from({ length: at }, async () => { for (let j; (j = queue.shift()); ) await work(j).catch((e) => console.log('FAILED', j!.name, (e as Error).message)); }));
};
if (flag('list')) writeFileSync(flag('list')!, JSON.stringify(jobs.map((j) => ({ ...j, as: given(j.as).input, file: `${out}${j.name}.mp3` }))));
mkdirSync(raw, { recursive: true }), mkdirSync(out, { recursive: true });

const missing = process.argv.includes('--pack') ? [] : jobs.filter((j) => !existsSync(take(j))).slice(0, +(flag('max') || Infinity));
console.log(CITY.id, jobs.length, 'lines,', main.length, 'of them for every city,', missing.length, 'to record,', missing.reduce((n, j) => n + j.as.length, 0), 'letters');
if (missing.length && process.env.AT) {
  const { url, headers } = where(process.env.AT), t0 = Date.now();
  let secs = 0;
  await each(missing, +(flag('at') || 8), async (j) => {
    const r = await fetch(url + '/v1/audio/speech', { method: 'POST', headers, signal: AbortSignal.timeout(90_000), body: JSON.stringify({ ...given(j.as), voice: j.who, stream: true, response_format: 'pcm', sample_rate: RATE }) });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    const pcm = Buffer.from(await r.arrayBuffer()), p = run('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-', take(j) + '.part.wav']);
    p.child.stdin!.end(pcm);
    await p;
    renameSync(take(j) + '.part.wav', take(j));
    secs += pcm.length / 2 / RATE;
  });
  console.log(`${Math.round(secs)} s of speech in ${Math.round((Date.now() - t0) / 1000)} s`);
}
/** Silence off both ends, and as loud as the other recordings. What has been packed since it was recorded keeps what it is. */
const file = `${out}${CITY.id}.json`, had: { long: Record<string, number> } = { long: existsSync(raw + 'packed.json') ? JSON.parse(readFileSync(raw + 'packed.json', 'utf8')) : {} };
const there = jobs.filter((j) => existsSync(take(j)));
await each(there.filter((j) => process.argv.includes('--again') || !had.long[j.name] || !existsSync(`${out}${j.name}.mp3`)), 4, async (j) => {
  const rate = j.small ? 24000 : RATE, { stdout } = await run('ffmpeg', ['-v', 'error', '-i', take(j), '-af', 'highpass=f=70', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { encoding: 'buffer', maxBuffer: 1 << 28 });
  const a = even(new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + (stdout.length & ~3))), rate);
  if (!a) throw new Error('silent');
  const p = run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', j.small ? '40k' : '56k', `${out}${j.name}.mp3`]);
  p.child.stdin!.end(Buffer.from(a.buffer));
  await p;
  had.long[j.name] = Math.round((a.length / rate) * 100) / 100;
});
writeFileSync(raw + 'packed.json', JSON.stringify(had.long));
const odd = there.filter((j) => had.long[j.name] > j.usual * 1.9 + 0.6 || had.long[j.name] < j.usual * 0.5 - 0.1);
if (odd.length) console.log('of an odd length:', odd.map((j) => `${j.name} ${had.long[j.name]} s, the usual voice ${j.usual} s «${j.text}»`).join('\n  '));
const secs: Record<string, Record<string, number[]>> = {};
for (const who of WHO) for (const [set, l] of Object.entries(book.secs[who])) if (set !== 'out') (secs[who] ??= {})[set] = l.map((s, i) => (s && had.long[`${who}-${set}${i}`]) || 0);
const long = [...twins.keys()].filter((id) => had.long[id]).sort();
writeFileSync(file, JSON.stringify({ secs, twins: Object.fromEntries(long.map((id) => [id, had.long[id]])) }));
console.log(file, main.filter((j) => had.long[j.name]).length, 'of', main.length, 'and', long.length, 'of', twins.size);
