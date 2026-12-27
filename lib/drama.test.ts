// Our own model for the passengers' voices: a graphics card that answers in pieces, too late, not at all or with nonsense, who hears it, and what is counted of it afterwards.
import assert from 'node:assert/strict';
import { createServer, type ServerResponse } from 'node:http';
import { after, afterEach, before, test } from 'node:test';
import type { Note } from '../db/schema';
import type { Voice } from './talk/services';

Object.assign(process.env, { LOCAL_DB: 'memory://', DATABASE_URL: '' });
const { db } = await import('./db'), { answers, logs, passes, players, rides, sessions } = await import('../db/schema'), { At, apart, compared, runs, sideOf, trial, tryOn } = await import('./drama'), { Health, drama, where } = await import('./talk/drama');
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, ago = (minutes: number) => new Date(Date.now() - minutes * 6e4), wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

// ---- the card
type Asked = { input: string; voice: string; sample_rate: number; response_format: string; stream: boolean; max_new_tokens: number };
let says: (q: Asked, res: ServerResponse, n: number) => unknown = () => {}, asked: Asked[] = [], keys: (string | undefined)[] = [];
const card = createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d)).on('end', () => {
    keys.push(req.headers.authorization);
    const q = JSON.parse(body) as Asked, n = asked.push(q);
    void says(q, res, n);
  });
}).listen(0, '127.0.0.1');
await new Promise((ok) => card.once('listening', ok));
const AT = `http://${encodeURIComponent('a/b')}@127.0.0.1:${(card.address() as { port: number }).port}/`;
/** ElevenLabs, which only writes down what it is given. */
const eleven = () => {
  const got = { text: '', closed: false, begun: 0 };
  let done = () => {};
  const other = (): Voice => {
    got.begun++;
    const v: Voice = { onaudio: null, error: undefined, whole: false, over: new Promise<void>((ok) => (done = ok)), async write(t) { return void (got.text += t); }, async end() { v.onaudio?.('RUxF'), (v.whole = true), done(); }, close() { got.closed = true; } };
    return v;
  };
  return { got, other };
};
const line = async (bits: string[], more: Partial<Parameters<typeof drama>[2]> = {}) => {
  const { got, other } = eleven(), used: Record<string, number> = {}, order: string[] = [];
  const v = drama(AT, 'anna', { other, spent: (k, n) => (used[k] = (used[k] || 0) + n), slow: 120, stalls: 150, health: new Health(), ...more });
  v.onaudio = (a) => order.push(Buffer.from(a, 'base64').toString());
  v.onfell = (why) => order.push('fell ' + why);
  for (const b of bits) await v.write(b), await wait(2);
  await v.end();
  await Promise.race([v.over, wait(3000).then(() => assert.fail('it never ends'))]);
  return { v, got, used, order, heard: order.join('') };
};
const well = (q: Asked, res: ServerResponse) => res.end(q.input.length % 2 ? q.input.replace(/[^ -~]/g, 'x') + '.' : q.input.replace(/[^ -~]/g, 'x'));
afterEach(() => ((asked = []), (keys = [])));
after(() => void card.close());

test('the key goes along as a header and stands nowhere in the address', async () => {
  assert.deepEqual(where('https://se%2Fcret@x-8000.example/'), { url: 'https://x-8000.example', headers: { 'content-type': 'application/json', authorization: 'Bearer se/cret' } });
  says = well;
  await line(['Hi.']);
  assert.deepEqual([keys, asked[0]], [['Bearer a/b'], { input: 'Hi.', voice: 'anna', stream: true, response_format: 'pcm', sample_rate: 24000, max_new_tokens: 40 }]);
  assert.ok(['', 'https://key@host.example'].every((a) => At.safeParse(a).success) && ['http://key@host.example', 'host'].every((a) => !At.safeParse(a).success));
});
test('the first sentence is asked for while the rest is being written, and all of it is heard in order', async () => {
  says = async (q, res) => (await wait(q.input.startsWith('Well') ? 60 : 0), well(q, res)); // the second piece is there before the first
  const { v, heard, got, used } = await line(['Well now, my good man. ', 'Yes. ', 'I said so.']);
  assert.deepEqual(asked.map((q) => q.input).sort(), [' Yes. I said so.', 'Well now, my good man.']);
  assert.equal(heard.replaceAll('..', '.'), 'Well now, my good man. Yes. I said so.');
  assert.deepEqual([v.whole, v.fell, got.begun, used['letters:drama'], used['drama:pieces']], [true, undefined, 0, 38, 2]);
});
test('a line that is not an answer goes in one piece', async () => {
  says = well;
  await line(['Turn right at the lights here. Then left. Then stop.'], { what: 'fixed' });
  assert.equal(asked.length, 1);
});
test('a number that comes in two halves is put together again', async () => {
  says = async (_, res) => (res.write('abc'), await wait(20), res.write('def'), await wait(20), res.end('gh'));
  const { order } = await line(['Hello.']);
  assert.ok(order.every((o) => o.length % 2 === 0));
  assert.equal(order.join(''), 'abcdefgh');
});
test('too slow, broken, or silent: ElevenLabs says all of it, and the page hears of it first', async () => {
  for (const [how, why] of [[() => {}, 'slow'], [(_: Asked, res: ServerResponse) => (res.writeHead(500), res.end('no')), 'failed'], [(_: Asked, res: ServerResponse) => res.end(), 'failed']] as const) {
    says = how;
    const { v, got, order, used } = await line(['Well now, my good man. ', 'I said so.']);
    assert.deepEqual([got.text, order, v.fell, used['drama:' + why], v.whole], ['Well now, my good man. I said so.', ['fell ' + why, 'ELE'], why, 1, true]);
  }
});
test('when it breaks in the middle nobody hears the same words twice', async () => {
  says = (q, res) => (q.input.startsWith('Well') ? well(q, res) : q.input.startsWith(' It') && (res.write('ab'), setTimeout(() => res.destroy(), 20))); // by what they say: on a busy machine the second may arrive before the first
  const long = ' ' + 'It goes on and on like this for a very long while and never seems to come to an end of any kind.';
  const { got, order } = await line(['Well now, my good man.', long, ' And this comes last.']);
  assert.equal(got.text, ' And this comes last.');
  assert.deepEqual(order.slice(1), ['ab', 'fell failed', 'ELE']);
});
test('after three failures in a row it is left alone for a while, and one more is enough after that', async () => {
  const health = new Health(), now = Date.now;
  says = (_, res) => (res.writeHead(500), res.end());
  try {
    for (let i = 0; i < 3; i++) await line(['Hi.'], { health });
    assert.equal(asked.length, 3);
    const { got, v } = await line(['Hi.'], { health });
    assert.deepEqual([asked.length, got.text, v.fell], [3, 'Hi.', 'rests']);
    Date.now = () => now() + 61e3;
    await line(['Hi.'], { health });
    assert.deepEqual([asked.length, health.rests], [4, true]);
    Date.now = () => now() + 200e3;
    says = well;
    assert.equal((await line(['Hi.'], { health })).v.fell, undefined);
    assert.equal(health.rests, false);
  } finally {
    Date.now = now;
  }
});
test('when it has enough to do the next line is not kept waiting', async () => {
  const health = new Health(), open: ServerResponse[] = [];
  says = (_, res) => void open.push(res);
  const { other } = eleven(), busy = Array.from({ length: 14 }, () => drama(AT, 'anna', { other, health }));
  for (const v of busy) await v.write('Hello there.'), await v.end();
  assert.equal(health.doing, 14);
  const { v, got } = await line(['Hi.'], { health });
  assert.deepEqual([v.fell, got.text, health.rests], ['full', 'Hi.', false]);
  for (const v of busy) v.close();
  await wait(40);
  assert.equal(health.doing, 0);
});
test('that it is slow with a crowd at once does not send it to rest', async () => {
  const late = async (doing: number) => {
    const health = Object.assign(new Health(), { doing });
    says = () => {};
    const all = await Promise.all(Array.from({ length: 4 }, () => line(['Hi.'], { health, slow: 40 })));
    return [all.map(({ v }) => v.fell), health.rests];
  };
  assert.deepEqual([await late(8), await late(0)], [[Array(4).fill('slow'), false], [Array(4).fill('slow'), true]]);
});
test('once the driver talks over it nothing more is heard, and nobody steps in', async () => {
  const { got, other } = eleven(), heard: string[] = [];
  let gone = false;
  says = (_, res) => (res.write('ab'), res.on('close', () => (gone = true)));
  const health = new Health(), v = drama(AT, 'anna', { other, health });
  v.onaudio = (a) => heard.push(a);
  await v.write('Hello there.'), await v.end(), await wait(40);
  v.close(), await v.over, await wait(40);
  assert.deepEqual([heard.length, got.begun, gone, health.rests, v.whole], [1, 0, true, false, false]);
});

// ---- the switch, and what came of it
before(async () => {
  const d = await db(), { migrate } = await import('drizzle-orm/pglite/migrator');
  await migrate(d as never, { migrationsFolder: 'db/migrations' });
});
const DAY = 1440, SINCE = Date.now() - 2 * 60 * 6e4; // two hours ago
test('there is no B until somebody switches it on and says where, and the first time is remembered', async () => {
  assert.deepEqual(await trial(), { on: false, at: '', since: null });
  assert.equal(runs(await tryOn({ on: true })), false);
  const first = await tryOn({ at: 'https://k@h.example' }, SINCE);
  assert.deepEqual([runs(first), first.since], [true, new Date(SINCE).toISOString()]);
  assert.equal(runs(await tryOn({ on: false })), false);
  assert.deepEqual(await tryOn({ on: true }), first);
});
test('a driver has A or B by their passes, and keeps it', async () => {
  const now = await trial(), d = await db(), pass = (n: number, player: number, kind: string, minutes: number, more = {}) => ({ id: 'p' + n, kind, playerId: id(player), cents: kind === 'paid' ? 390 : 0, createdAt: ago(minutes), until: ago(-DAY), ...more });
  await d.insert(players).values(Array.from({ length: 7 }, (_, n) => ({ id: id(n) })));
  await d.insert(passes).values([
    pass(1, 1, 'paid', 5 * DAY, { until: ago(DAY) }), pass(2, 1, 'paid', 10), pass(3, 1, 'gift', 10), // had one before, long over, and bought again
    pass(4, 2, 'gift', 5 * DAY), pass(5, 3, 'paid', 60), pass(6, 4, 'prize', 5 * DAY, { until: ago(DAY) }), pass(7, 4, 'paid', 30),
    pass(8, 5, 'paid', 5 * DAY, { refundedAt: ago(4 * DAY) }), pass(9, 6, 'paid', 5 * DAY, { refundedAt: ago(4 * DAY) }), pass(10, 6, 'friend', 60),
  ]);
  assert.deepEqual(await Promise.all([0, 1, 2, 3, 4, 5, 6].map((n) => sideOf(id(n), now))), ['A', 'A', 'B', 'B', 'B', 'A', 'B']);
  assert.deepEqual([await sideOf(null, now), await sideOf(id(2), { ...now, since: null })], ['A', 'A']);
});
test('each kind of driver is counted by itself, now and before, and so is who changed', async () => {
  const d = await db(), made = await d.insert(sessions).values([1, 2, 3, 0].map((n) => ({ playerId: id(n), visit: id(10 + n), startedAt: ago(DAY + 60), seenAt: ago(n === 2 ? 20 : 1) }))).returning(), shift = new Map(made.map((s) => [s.playerId, s.id]));
  let n = 20;
  const ride = async (player: number, voice: string, minutes: number, said: number) => {
    const rideId = id(++n), playerId = id(player);
    await d.insert(rides).values({ id: rideId, sessionId: shift.get(playerId)!, playerId, voice, startedAt: ago(minutes), seconds: 120 });
    if (said) await d.insert(answers).values(Array.from({ length: said }, () => ({ rideId, playerId, text: 'x' })));
  };
  await ride(1, 'anna', DAY, 4), await ride(1, 'eleven anna', 40, 3), await ride(1, 'drama anna', 30, 5), await ride(1, 'sloane', 25, 0);
  await ride(2, 'anna', DAY, 2), await ride(2, 'drama anna', 40, 3), await ride(2, 'fell stavros', 35, 5);
  await ride(3, 'drama chrysa', 30, 6), await ride(0, 'eleven anna', 30, 0), await ride(2, 'anna', 5 * DAY, 9);
  const answer = (model: string, first: unknown, voice: unknown, more = {}): Note => [1, 'answer', { model, first, voice, ...more }] as Note, turn = (at: number, to: string, rides: unknown): Note => [at, 'voices', { to, was: 'x', rides }] as Note;
  await d.insert(logs).values([
    { visit: id(12), items: [answer('drama', 100, 400), answer('drama', 100, 600, { fell: 'slow' }), answer('eleven', 100, 800), answer('eleven', 100, 'x'), answer('drama', 0, 9e9), answer('drama', null, null, { unheard: true, fell: '<b>' }), answer('else', 1, 2), turn(5, 'A', 2), turn(3, 'C', 1)] },
    { visit: id(11), items: [turn(9, 'A', 1), turn(4, 'B', 7)] }, { visit: id(99), items: [turn(1, 'B', 'many')] },
  ]);
  const { kinds, paces, fell, changes } = await compared(await trial(), 14 * DAY), of = Object.fromEntries(kinds.map((k) => [k.kind, k]));
  const short = ({ players, rides, talked, answers, ended }: { players: number; rides: number; talked: number; answers: number; ended: number }) => [players, rides, talked, answers, ended];
  assert.deepEqual([short(of.bought_before.now), of.bought_before.now.b, of.bought_before.now.part, short(of.bought_before.was)], [[1, 3, 2, 8, 0], 1, 2, [1, 1, 1, 4, 0]]);
  assert.deepEqual([short(of.free_code.now), of.free_code.now.b, short(of.free_code.was), of.free_code.more?.[0]], [[1, 2, 2, 8, 1], 2, [1, 1, 1, 2, 0], 1]);
  assert.deepEqual([short(of.bought_since.now), short(of.bought_since.was), of.bought_since.more?.[0]], [[1, 1, 1, 6, 0], [1, 1, 1, 4, 0], 0.5]);
  assert.deepEqual([short(of.no_pass.now), of.no_pass.more], [[1, 1, 0, 0, 0], null]);
  assert.deepEqual(paces.map((p) => [p.model, p.heard, p.wait, p.silent]).sort(), [['drama', 2, 400, 1], ['eleven', 1, 700, 0]]);
  assert.deepEqual([fell, changes], [{ slow: 1 }, [{ from: 'A', players: 2, back: 1, rides: 7 }, { from: 'B', players: 1, back: 0, rides: 2 }]]);
});
test('a difference is only called one when it would show with other players too', () => {
  let n = 7;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647, row = (player: number, answers: number) => ({ player: String(player), kind: 'free_code' as const, rides: 10, talked: 5, answers, minutes: 20, ended: 1 });
  const some = (more: number, times: number) => Array.from({ length: 80 }, (_, p) => row(p, Math.round((10 + ((p * times) % 7)) * more))), was = some(1, 3);
  const [is, from, to] = apart(some(1.4, 1), was, 400, random)!, [, low, high] = apart(some(1, 1), was, 400, random)!;
  assert.ok(is > 0.3 && from > 0.2 && to < 0.6, `${is} ${from} ${to}`);
  assert.ok(low < 0 && high > 0, `${low} ${high}`);
  assert.equal(apart([row(1, 3)], []), null);
});
