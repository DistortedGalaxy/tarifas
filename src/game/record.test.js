import assert from 'node:assert/strict';
import { test } from 'node:test';

// as much of a browser as it takes to write something down
const store = new Map(), kept = new Map([['tarifas-log', 'yes']]), heard = {}, sent = [];
const on = (what, f) => (heard[what] ??= []).push(f);
const page = { hidden: false, get visibilityState() { return this.hidden ? 'hidden' : 'visible'; }, referrer: '', addEventListener: on };
Object.assign(globalThis, {
  document: page, addEventListener: on, innerWidth: 390, innerHeight: 664, devicePixelRatio: 3,
  location: new URL('http://localhost/?q=phone'), matchMedia: () => ({ matches: false }),
  localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) },
  sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
  fetch: async (url, { body }) => (sent.push({ url, ...JSON.parse(body) }), { ok: true, json: async () => ({}) }),
});
store.set('tarifas-open', JSON.stringify({ since: Date.now() - 200e3, at: Date.now() - 7e3, build: 'abc', level: 'phone', rides: 2, last: 'turned', textures: 103 }));
const { allow } = await import('../allow.js'), { OPEN } = await import('../level.js'), { Record } = await import('./record.js');
const mark = () => JSON.parse(store.get(OPEN) ?? 'null');
const tell = (what) => heard[what].forEach((f) => f());

test('a page that was closed by the phone tells through the next one how full it was', () => {
  const r = new Record({ ms: 30 }), note = r.log.find(([, what]) => what === 'killed')[2];
  assert.deepEqual(note, { after: 193, ago: 7, build: 'abc', level: 'phone', rides: 2, last: 'turned', textures: 103 });
});

test('the mark says what happened last, and is gone when the page goes in the ordinary way', () => {
  const r = new Record({ ms: 30 });
  let textures = 90;
  r.full = () => ({ textures });
  r.look = () => ({ stage: 'city' });
  r.alive();
  assert.equal(mark().stage, 'city');
  assert.equal(mark().textures, 90);
  textures = 95;
  r.look = () => assert.fail('the game is asked in the middle of something');
  r.note('paid', { stars: 5 });
  assert.equal(mark().last, 'paid');
  assert.equal(mark().textures, 90);
  r.note('speed');
  assert.equal(mark().last, 'paid', 'notes that come by the clock are no event');
  r.note('till', { is: 'ready', secs: 2 });
  assert.equal(mark().last, 'till ready');
  r.look = () => ({ rides: 1 });
  page.hidden = true;
  tell('visibilitychange');
  r.note('fault'), r.alive();
  assert.equal(mark(), null, 'out of sight a phone may close what it likes');
  page.hidden = false;
  tell('visibilitychange');
  assert.equal(mark().rides, 1);
  r.filming(true);
  assert.equal(mark().film, true, 'over the film of a ride');
  r.filming(false);
  assert.equal(mark().film, undefined);
  tell('pagehide');
  assert.equal(mark(), null);
});

test('a report says how long there was less in the picture than the shift began with, and on which level', async () => {
  const r = new Record({ ms: 50 });
  await r.start({ hour: 1, weather: 'dry' }, { x: 0, z: 0, v: 0 });
  r.session = 'x', r.at = performance.now();
  const last = () => (r.beat(), sent.findLast((b) => 'seconds' in b)), play = (secs) => { for (let i = 0; i < secs; i++) r.tick(1, 0); };
  play(10);
  assert.equal(last().thinned, undefined);
  play(4), r.thin('light', 0.667), play(6), r.thin('least', 0.5), play(3);
  const { seconds, thinned, log } = last();
  assert.deepEqual([seconds, thinned], [13, { light: 6, least: 3 }]);
  assert.deepEqual(log.items.filter(([, what]) => what === 'thin').map(([, , more]) => more), [{ to: 'light', scale: 0.67 }, { to: 'least', scale: 0.5 }]);
  play(5);
  assert.deepEqual(last().thinned, { least: 5 });
});

test('nothing about the machine or the driving leaves before a yes, and nothing after a no', async () => {
  const key = 'tarifas-log', tab = () => heard.storage.forEach((f) => f({ key })), other = (answer) => (kept.set(key, answer), tab()), ask = () => (kept.delete(key), tab());
  const fresh = () => (ask(), sent.splice(0), new Record({ ms: 50 })), told = () => sent.filter((b) => b.url !== '/play/allow' && b.url !== 'play/open'), bare = () => told().every((b) => !b.log && !b.quality && !b.loadMs && !b.frameMs && !b.thinned);
  const drive = async (r) => (await r.start({ quality: 'phone', loadMs: 9000, hour: 1, weather: 'dry' }, { x: 7, z: 0, v: 0 }), (r.session = 'x'), (r.at = r.trailAt = -1e9), r.tick(1, 0), r.use('horn'), r.fault('here', 'broke'), r.beat());
  let r = fresh();
  r.use('menu how'), r.beat(true);
  assert.deepEqual([told(), r.log[0][1]], [[], 'open'], 'without an answer it waits');
  await drive(r);
  assert.ok(bare(), 'also at the wheel, where nobody has been asked yet');
  assert.ok(sent.some((b) => b.session === 'x' && b.x === 7), 'the shift itself is written down all the same');
  allow(true), r.beat(), r.beat();
  const [late, after] = told().slice(-2), had = late.log.items.map(([, what]) => what);
  assert.deepEqual([had[0], ...['start', 'fault', 'trail', 'used', 'allowed'].map((w) => had.includes(w))], ['open', true, true, true, true, true], 'a yes on the receipt sends what this visit has so far');
  assert.deepEqual([late.quality, late.loadMs, late.frameMs, 'quality' in after], ['phone', 9000, 50, false], 'and once how the shift began');
  r = fresh(), allow(false), await drive(r);
  assert.ok(bare());
  assert.deepEqual(sent.find((b) => b.url === '/play/allow').yes, false);
  r = fresh(), allow(true), await drive(r);
  const beats = sent.filter((b) => b.session === 'x'), notes = beats.flatMap((b) => b.log.items.map(([, what]) => what));
  assert.deepEqual([notes[0], notes.includes('allowed'), notes.includes('trail'), notes.includes('fault'), beats[0].frameMs], ['open', true, true, true, 50], 'after a yes also what was waiting');
  other('no'), r.note('paid');
  assert.deepEqual(r.log, [], 'also when they have changed their mind in another tab');
});
