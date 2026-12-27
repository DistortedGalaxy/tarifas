// The two ways in which passengers speak, on the page: who is heard how, what the menu changes, and what happens when our own model fails.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
const kept = {};
globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => void (kept[k] = v), removeItem: (k) => void delete kept[k] };
globalThis.location = new URL('http://localhost/');
globalThis.fetch = async () => { throw new Error('nobody there'); };
const { Talk } = await import('./talk.js'), { DRAMA, key, tongue } = await import('./cast.js'), { Sound } = await import('./audio.js'), { taste } = await import('./taste.js');
beforeEach(() => taste.choose(null));

const set = ({ can = { think: true, speak: true, voices: 'B' }, voices = { anna: ['Πω πω!', 'Στο λιμάνι'], 'drama-anna': ['Πω πω!'] }, second = true } = {}) => {
  const sound = Object.assign(new Sound(), { ctx: { state: 'running' }, second, loadSecond: async () => void (sound.asked = true) }), notes = [], queue = [];
  for (const [who, lines] of Object.entries(voices)) sound.cast[who] = new Map(lines.map((l) => [key(l), { url: `${who}/${l}`, secs: 1 }]));
  const g = { sound, record: { ready: Promise.resolve(true), note: (...n) => notes.push(n), fault() {} }, hud: { plain() {} } }, f = { g, ride: null, queue }, t = new Talk(f);
  t.can = can, t.quiet = false;
  return { t, f, g, sound, queue, notes };
};
const rider = (voice, more) => ({ talk: [], used: new Set(), p: { voice, ...more } }), cast = (t, p) => (t.casts(p), [p.model, tongue(p)]);

test('everybody whom one driver takes speaks in the way that is theirs, and in the menu they can take the other one', () => {
  const { t, sound, notes } = set({ can: { voices: 'A' } }), waits = { voice: 'anna' };
  assert.deepEqual([t.side, cast(t, waits), cast(t, { voice: 'miltiadis' })], ['A', ['eleven', 'anna'], ['eleven', 'miltiadis']]);
  taste.heard(), taste.heard();
  t.wants('A');
  assert.equal(notes.length, 0);
  t.wants('B');
  assert.deepEqual([t.side, taste.pick, sound.asked, notes], ['B', 'B', true, [['voices', { to: 'B', was: 'A', rule: 'A', rides: 2 }]]]);
  assert.deepEqual(cast(t, waits), ['drama', 'drama-anna']); // who only waved until then changes too
  assert.deepEqual([JSON.parse(kept['tarifas-voices']), taste.rides], [{ pick: 'B', rides: 0 }, 0]);
  t.can = { ...t.can, voices: 'B' };
  t.wants('A');
  assert.deepEqual([t.side, cast(t, waits), notes.at(-1)[1].rule], ['A', ['eleven', 'anna'], 'B']);
});
test('where there is only one way nothing is chosen, and the others have only one anyway', () => {
  assert.deepEqual([set({ can: { think: true, speak: true } }).t.side, cast(set({ can: {} }).t, { voice: 'anna' })], [null, [undefined, 'anna']]);
  taste.choose('B');
  assert.deepEqual(cast(set({ can: {} }).t, { voice: 'anna', model: 'drama' }), [undefined, 'anna']);
  assert.deepEqual([cast(set().t, { voice: 'sloane', tourist: true }), cast(set().t, { voice: 'frapes', guest: 'frapes' }), cast(set().t, { voice: 'kids' })].map((r) => r[0]), [undefined, undefined, undefined]);
  assert.deepEqual(cast(set({ second: false }).t, { voice: 'anna' }), ['fell', 'anna']); // its recordings are not here yet
});
test('its recordings are those of the usual voices once more, whenever either of them comes', async () => {
  const sound = new Sound(), was = globalThis.fetch, list = { secs: { anna: { el: [1.5, 0] } }, twins: { aa: 2, bb: 3 } };
  sound.learn('anna', 'Στο λιμάνι', { url: 'spoken/aa.mp3', secs: 1, raw: true });
  sound.learn('anna', 'Στον σταθμό', { url: 'spoken/cc.mp3', secs: 1 });
  globalThis.fetch = async () => new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } });
  try {
    const loads = sound.loadSecond(); // which voice is theirs is known before they press start, and only then there is sound
    sound.lines = { el: ['Καλησπέρα.', 'Δεν υπάρχει'] }, sound.lists();
    await loads;
  } finally {
    globalThis.fetch = was;
  }
  sound.learn('chrysa', 'Στην Κηφισιά', { url: 'spoken/bb.mp3', secs: 1 });
  sound.learn('sloane', 'To the port', { url: 'spoken/bb.mp3', secs: 1 });
  assert.equal(sound.second, true);
  const of = (who) => [...(sound.cast[who] || [])].map(([text, c]) => [text, c.url.replace(/^\//, ''), c.secs, !!c.raw]);
  assert.deepEqual(of('drama-anna'), [['καλησπέρα', 'voices/b/anna-el0.mp3', 1.5, false], ['στο λιμάνι', 'voices/b/aa.mp3', 2, false]]);
  assert.deepEqual([of('drama-chrysa'), of('drama-sloane')], [[['στην κηφισιά', 'voices/b/bb.mp3', 3, false]], []]);
});
test('what can wait and is not recorded is read live, and only then', () => {
  const { t, f } = set(), read = [];
  t.speak = (lines) => (read.push(lines), true);
  f.ride = rider('anna', { model: 'drama' });
  assert.equal(t.lends(['Πω πω!', 'Wow!']), false);
  assert.equal(t.lends(['Στο λιμάνι', 'To the port', 'me']), false);
  assert.equal(t.lends(['Στο λιμάνι', 'To the port', undefined, true]), false);
  assert.equal(t.lends(['Στο λιμάνι', 'To the port', undefined, undefined, 'q1']), true);
  assert.deepEqual(read, [[['Στο λιμάνι', 'To the port', 'q1']]]);
  f.ride = rider('anna', { model: 'eleven' });
  assert.equal(t.lends(['Στο λιμάνι', 'To the port']), false);
  f.ride = null;
  assert.equal(t.lends(['Στο λιμάνι', 'To the port']), false);
});
test('once it has failed the usual voice is theirs for the rest of the ride, and once there is no B any more nobody gets it', () => {
  const { t } = set(), R = rider('anna', { model: 'drama' });
  t.fell(R, 'slow');
  assert.deepEqual([tongue(R.p), t.side, cast(t, { voice: 'anna' })[0]], ['anna', 'B', 'drama']);
  t.fell(R, 'rests');
  assert.deepEqual([t.side, cast(t, { voice: 'anna' })], ['B', ['fell', 'anna']]);
  t.rests = performance.now() - 1;
  assert.equal(cast(t, { voice: 'anna' })[0], 'drama');
  t.fell(rider('anna', { model: 'drama' }), 'off');
  assert.deepEqual([t.side, cast(t, { voice: 'anna' })], [null, [undefined, 'anna']]);
});
test('after the page was loaded again somebody in the cab goes on as before, if that can be', async () => {
  const goes = async (o, model) => { const { t } = set(o), p = { voice: 'anna', model }; t.ready = Promise.resolve(); t.goesOn(p); await t.ready; return p.model; };
  assert.deepEqual(await Promise.all([goes({}, 'drama'), goes({}, 'eleven'), goes({}, 'fell'), goes({ second: false }, 'drama'), goes({ can: {} }, 'drama'), goes({ can: { voices: 'A' } }, 'drama')]), ['drama', 'eleven', 'fell', 'drama', 'fell', 'drama']);
});
test('a line that could not be read comes back once, for the usual voice', async () => {
  const { t, f, queue } = set(), R = (f.ride = rider('anna', { model: 'drama' }));
  t.stop = () => {};
  await t.read([['Στο λιμάνι', 'To the port', undefined]]);
  assert.equal(R.p.model, 'fell');
  assert.equal(queue[0][0], 'Στο λιμάνι');
  assert.equal(t.lends(queue[0]), false);
});
