// The first passenger of somebody new, who says how things are done: what they say, in which order, and when they keep quiet.
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.location = new URL('http://localhost/?q=light');
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { ASK, Host, LINES } = await import('./host.js');

/** A ride of 900 metres. on: whether they can be heard, tasting: without a pass. */
function cab({ on = true, tasting = true, drawn = 'on', first = true, p = {}, chosen = null, was } = {}) {
  const said = [], notes = [], advice = [], f = {
    hush: 0, queue: [], asking: null, turning: false, refusal: {}, talk: { on, busy: false, can: { hear: on, tasting } },
    g: { record: { tutorial: drawn, note: (...n) => notes.push(n) }, sound: { preload() {} }, hud: { advice: (...l) => advice.push(l) } },
    say: (el) => (said.push(el), (f.hush = 4)),
  };
  const host = new Host(f, chosen), R = (f.ride = { first, p, t: 0, dist: 900, left: 900, turns: 0 });
  host.board(R, was);
  /** So many seconds go by, at the end of which there are `left` metres to go. */
  const go = (secs, left = R.left) => { const by = (R.left - left) / (secs * 10); for (let i = 0; i < secs * 10; i++) (R.t += 0.1), (f.hush -= 0.1), (R.left -= by), host.update(R, R.left); };
  return { f, R, host, said, notes, advice, go };
}
const lines = (...ids) => ids.map((id) => LINES[id][0]);

test('welcome, who they are, the pass, and that there is more, each once and with peace in between', () => {
  const { said, notes, advice, go, host, R } = cab();
  go(8), assert.deepEqual(said, lines('hello'));
  go(15), assert.deepEqual([said, advice, R.invited], [lines('hello', 'ai'), [ASK], true]);
  go(34, 700), assert.deepEqual(said, lines('hello', 'ai', 'pass'));
  go(25, 600), assert.deepEqual(said, lines('hello', 'ai', 'pass', 'others'));
  go(30, 200), assert.deepEqual(said, lines('hello', 'ai', 'pass', 'others', 'more'));
  go(60, 100), assert.equal(said.length, 5);
  assert.equal(host.bye(R), LINES.bye);
  assert.deepEqual(notes.map(([what, { line }]) => [what, line]), ['hello', 'ai', 'pass', 'others', 'more', 'bye'].map((id) => ['tutorial', id]));
});
test('after the first answer the pass comes soon, and never while somebody talks', () => {
  const { f, R, said, go } = cab();
  go(20), (f.talk.busy = true), (R.turns = 1), go(20);
  assert.equal(said.length, 2);
  f.talk.busy = false, go(2);
  assert.equal(said.length, 2, 'the driver may want to ask on');
  go(3);
  assert.deepEqual(said, lines('hello', 'ai', 'pass'));
});
test('whoever has a pass hears that all of them will answer', () => {
  const { said, go } = cab({ tasting: false });
  go(58);
  assert.deepEqual(said, lines('hello', 'ai', 'has'));
});
test('without anybody who could answer there is no word about talking', () => {
  const { said, go } = cab({ on: false });
  go(30), assert.deepEqual(said, lines('hello', 'others'), 'there is room for it sooner');
  go(45), go(20, 200);
  assert.deepEqual(said, lines('hello', 'others', 'more'));
});
test('on a short ride the others still come, before the last one', () => {
  const { R, said, go } = cab();
  R.dist = R.left = 700;
  go(25, 340), go(60, 100);
  assert.deepEqual(said, lines('hello', 'ai', 'pass', 'others', 'more'));
});
test('nothing new right before the end, nor over a turn that is close', () => {
  const a = cab(), b = cab();
  a.go(5), a.go(10, 80), a.go(30), assert.ok(!a.said.includes(LINES.more[0]));
  b.f.turning = true, b.go(20), assert.equal(b.said.length, 0);
});
test('only for whom it was drawn, on the first ride, and it goes on after the page was loaded again', () => {
  const has = (how) => !!cab(how).R.host;
  assert.deepEqual([has(), has({ drawn: 'off' }), has({ drawn: null }), has({ first: false }), has({ p: { guest: 'frapes' } }), has({ drawn: null, chosen: true }), has({ chosen: false })], [true, false, false, false, false, true, false]);
  const { said, go } = cab({ drawn: null, was: { host: { said: ['hello', 'ai'], at: 0 } } });
  go(55), assert.deepEqual(said, lines('pass'));
  assert.equal(has({ was: {} }), false, 'and somebody else does not become one in the middle of a ride');
});
test('how many are playing is true and rounded down, and the wireless is only for whoever has it on and may speak', () => {
  const { host, f } = cab(), says = (drivers, licence) => (Object.assign(f.g, { licence }), (f.g.record.drivers = drivers), host.others[0]);
  const all = LINES.others[0], on = { extra: { on: true } };
  assert.deepEqual([says(undefined), says(50), says(51), says(139, on), says(900, { extra: { on: true }, only: 'paid' }), says(3, { extra: { on: false } })], [
    all, all, `${all} Πάνω από πενήντα παίζουν τώρα.`, `${all} Πάνω από εκατό παίζουν τώρα. Τους μιλάτε στον ασύρματο.`, `${all} Πάνω από διακόσιοι παίζουν τώρα.`, all]);
});
