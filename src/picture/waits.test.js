// What a phone waits for between two pictures: that each of the three is measured from the end of our own code, and that nothing goes on once it is over.
import { strict as assert } from 'node:assert';
import { afterEach, beforeEach, test } from 'node:test';
import { Waits } from './waits.js';

const real = [globalThis.MessageChannel, performance.now];
let now = 0, letters = [];
/** Time goes on by so many ms, and then the page gets to its letters. */
const later = (ms) => ((now += ms), letters.splice(0).forEach((open) => open()));
beforeEach(() => {
  Object.assign(globalThis, { MessageChannel: class { port1 = {}; port2 = { postMessage: () => letters.push(() => this.port1.onmessage()) }; } });
  performance.now = () => now;
  now = 1000, letters = [];
});
afterEach(() => ((globalThis.MessageChannel = real[0]), (performance.now = real[1])));
/** A card that takes so many ms for all that it was told. */
const card = (takes) => ({ gone: 0, SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, UNSIGNALED: 3, flush() {}, fenceSync: () => now + takes, deleteSync() { this.gone++; }, getSyncParameter: (at) => (now < at ? 3 : 4) });

test('the browser, the card and the next picture, each since the end of our own code', () => {
  const gl = card(20), waits = new Waits(gl);
  assert.deepEqual(waits.before(now), [0, 0, 0]);
  waits.after(now);
  later(3), later(10), later(8), later(5), (now += 2);
  assert.deepEqual(waits.before(now), [3, 21, 28]);
  assert.equal(gl.gone, 1);
});
test('a card that is a picture behind still tells how long it took for each', () => {
  const waits = new Waits(card(50));
  waits.after(now), later(4), later(26), waits.before(now), waits.after((now += 10)), later(4), later(6);
  assert.equal(waits.last[1], 50);
  later(39), later(1);
  assert.equal(waits.last[1], 50);
  assert.equal(waits.open.length, 0);
});
test('it tells whenever the page is free, and leaves off when it is stopped, also with a card that never finishes', () => {
  let free = 0;
  const gl = card(1e9), waits = new Waits(gl, () => free++);
  waits.after(now), later(5), waits.after(now), later(5), later(5);
  assert.equal(free, 3);
  waits.stop(), later(5), later(5);
  assert.deepEqual([free, gl.gone, letters.length], [3, 2, 0]);
});
