import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY } from '#here';

globalThis.location ??= { search: '?q=light' };
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), documentElement: { style: {} } };
CITY.worker = () => new FakeWorker();
class FakeWorker {
  heard = [];
  postMessage(m) { this.heard.push(m.type); }
  terminate() { this.over = true; }
  answers(data) { this.onmessage({ data }); }
}
const { City } = await import('./city.js');

/** A city of which there is nothing but who builds it. */
function crew(n) {
  const c = Object.assign(Object.create(City.prototype), { workers: [], ready: [], missed: () => {}, faults: [], first: { type: 'init' }, exists: new Map([['1_2', 'map']]), chunks: new Map() });
  c.onMissed = (e) => c.faults.push(e);
  const all = Array.from({ length: n }, () => new FakeWorker());
  for (const W of all) c.hire({ W });
  return [c, all];
}
const ask = (c) => { const chunk = {}; c.chunks.set('1_2', chunk); return c.request(1, 2, 'base', chunk); };

test('a worker that is only slow to come is not stopped, and builds once it is there', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [c, [A]] = crew(1);
  CITY.alone = () => new Promise(() => {});
  assert.ok(ask(c));
  t.mock.timers.tick(20e3), t.mock.timers.tick(1000);
  assert.deepEqual([c.workers.length, A.over, c.faults], [0, undefined, ['worker: silent']]);
  assert.equal(c.chunks.has('1_2'), false, 'somebody else is asked for it');
  A.answers({ up: true });
  assert.deepEqual([c.workers.length, A.heard], [1, ['init', 'base', 'south']]);
  A.answers({ type: 'base', i: 1, j: 2, from: 'map' });
  assert.equal(c.ready.length, 0, 'nobody waits for that one any more');
  assert.ok(ask(c)), A.answers({ type: 'base', i: 1, j: 2, from: 'map' });
  assert.equal(c.ready.length, 1);
});

test('without any worker the page builds the city, and tries again until it can', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [c, [A]] = crew(1), quiet = async () => { for (let i = 0; i < 9; i++) await null; };
  let tries = 0;
  CITY.alone = async () => { if (++tries < 3) throw new Error('no connection'); return { work() {} }; };
  A.onerror({ message: 'blocked' });
  assert.equal(A.over, true);
  for (const ms of [0, 3e3, 6e3]) t.mock.timers.tick(ms), await quiet();
  assert.deepEqual([tries, c.workers.length, c.workers[0].page], [3, 1, true]);
  assert.deepEqual(c.faults, ['worker: blocked', 'no workers: no connection', 'no workers: no connection']);
  // one of the others comes after all: the page does no more than it has begun
  assert.ok(ask(c));
  const [page] = c.workers, B = { asked: new Map(), most: 3, say() {} };
  c.late(B);
  c.exists.set('3_4', 'map'), c.chunks.set('3_4', {});
  assert.ok(c.request(3, 4, 'base', c.chunks.get('3_4')));
  c.hear(page, { type: 'base', i: 1, j: 2, from: 'map' });
  assert.deepEqual([c.ready.length, page.asked.size, B.asked.size], [1, 0, 1]);
  assert.ok(c.request(3, 4, 'detail', c.chunks.get('3_4')) && c.request(1, 2, 'detail', c.chunks.get('1_2')));
  assert.deepEqual([page.asked.size, B.asked.size], [0, 3]);
});

test('when the connection of a silent one breaks, another one is sent for', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [c, [A]] = crew(1), sent = [];
  CITY.alone = () => new Promise(() => {}), CITY.worker = () => (sent.push(new FakeWorker()), sent.at(-1));
  t.mock.timers.tick(20e3), t.mock.timers.tick(1000);
  A.onerror({ message: 'NetworkError' }), t.mock.timers.tick(5e3);
  assert.deepEqual([sent.length, c.workers.length], [1, 0]);
  sent[0].answers({ up: true });
  assert.equal(c.workers.length, 1);
});

test('of two that are sent for the same work only the first to come stays', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [c, [A, B]] = crew(2), [a, b] = c.workers, more = [new FakeWorker(), new FakeWorker()];
  c.hire({ W: more[0], twin: a }, true), c.hire({ W: more[1], twin: b }, true);
  assert.ok(ask(c)), assert.equal(a.asked.size, 1);
  more[0].answers({ up: true });
  assert.deepEqual([A.over, c.workers.length, c.workers.includes(a), c.chunks.has('1_2')], [true, 2, false, false], 'what the silent one was asked for is asked for again');
  B.answers({ up: true });
  assert.deepEqual([B.over, more[1].over, c.workers.includes(b), c.workers.length, c.faults], [undefined, true, true, 2, []]);
  t.mock.timers.tick(20e3), t.mock.timers.tick(1000);
  assert.deepEqual([c.workers.length, c.faults], [2, []]);
});

test('when nobody has come for long, their code is brought for as many as are missing', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [c, [A, B]] = crew(2), started = [], quiet = async () => { for (let i = 0; i < 40; i++) await new Promise(setImmediate); };
  Object.assign(globalThis.location, { origin: 'https://taxi.gr', href: 'https://taxi.gr/' });
  globalThis.Worker = class extends FakeWorker { constructor(url) { super(), started.push([url, this]); } };
  globalThis.fetch = async () => new Response('');
  CITY.worker = () => new Worker(new URL('/w.js#params=' + encodeURIComponent('[["/a.js"]]'), location.href));
  void c.watch(9);
  A.answers({ up: true });
  for (let s = 0; s < 9; s++) t.mock.timers.tick(1000), await quiet();
  assert.equal(started.length, 1);
  assert.deepEqual(started[0][1].heard, ['init']);
  started[0][1].answers({ up: true });
  assert.deepEqual([B.over, c.workers.length, c.faults], [true, 2, []]);
});
