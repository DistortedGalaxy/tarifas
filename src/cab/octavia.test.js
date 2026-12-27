// The cab on trial: as fast as today's, and what is new about it. And that today's is still the same after somebody has tried the other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Car, TUNES } from './drive.js';
import { Octavia, trial } from './octavia.js';

const FLAT = { H: () => 0, rocks: null, around: () => [] }, HILL = { ...FLAT, H: (x) => x * 0.12 };
const at = (Kind, kmh = 0, city = FLAT) => { const c = new Car(city, null); if (Kind === Octavia) wear(c); c.place(0, 0, 0), (c.v = kmh / 3.6); return c; };
const silent = { burst() {}, constructor: { prototype: {} } }, wear = (c) => { const swap = trial(c, silent, { shake() {} }, { nod: 1, tilt: 1 }); swap(true); return swap; };
const go = (c, secs, input, wet = 0) => { for (let t = 0; t < secs * 60; t++) c.update(1 / 60, { gas: 0, brake: 0, steer: 0, ...input }, wet, []); return c; };

test('it pulls, rolls and stops exactly as today', () => {
  for (const tune of Object.values(TUNES)) for (const city of [FLAT, HILL]) for (const gas of [0.3, 1]) {
    const [a, b] = [Car, Octavia].map((K) => Object.assign(at(K, 0, city), { tune }));
    for (let k = 0; k < 40; k++) assert.ok(Math.abs(go(a, 1, { gas }).v - go(b, 1, { gas }).v) < 1e-9, `after ${k + 1} s`);
    go(a, 5), go(b, 5);
    assert.ok(Math.abs(a.v - b.v) < 1e-9 && Math.abs(a.travel - b.travel) < 1e-6);
  }
  for (const wet of [0, 1]) for (const v of [30, 50, 100]) {
    const [a, b] = [Car, Octavia].map((K) => go(at(K, v), 9, { brake: 1, stay: true }, wet).travel);
    assert.ok(Math.abs(a - b) < 0.3, `${v} km/h, wet ${wet}: ${a.toFixed(1)} and ${b.toFixed(1)} m`);
  }
});

test('at full lock it does not run wide, and the handbrake still lets the tail go', () => {
  const bend = (K, kmh, hand) => { const c = at(K, kmh); for (let t = 0; t < 150; t++) (c.v = kmh / 3.6), go(c, 1 / 60, { steer: 1, hand }); return c; };
  for (const kmh of [50, 70, 90]) {
    const a = bend(Car, kmh), b = bend(Octavia, kmh);
    assert.ok(Math.abs(b.side) < 0.35 && Math.abs(a.side) > 0.9 && Math.abs(b.yaw - a.yaw) < 0.02, `${kmh} km/h: slides at ${b.side.toFixed(2)}, was ${a.side.toFixed(2)}`);
  }
  assert.ok(Math.abs(bend(Octavia, 50, true).side) > 2);
});

test('a short press of a key only corrects the way, and the wheel runs back by itself', () => {
  for (const v of [15, 25, 35, 50]) for (const [secs, most] of [[4, 4], [7, 7]]) {
    const c = at(Octavia, v);
    for (let t = 0; t < 180; t++) (c.v = v / 3.6), go(c, 1 / 60, { steer: t < secs ? 1 : 0 });
    assert.ok((c.h * 180) / Math.PI < most && Math.abs(c.steer) < 0.001, `at ${v} km/h ${((c.h * 180) / Math.PI).toFixed(1)} degrees`);
  }
});

test('whoever changes back has today\'s cab again', () => {
  const run = (c) => {
    go(c, 6, { gas: 1 }), go(c, 1, { steer: 1 });
    return [6, 1, 2].map((secs, i) => [go(c, secs, [{ gas: 0.8, steer: -0.4 }, { brake: 1 }, {}][i], 1), c.x, c.z, c.h, c.v, c.lean.p, c.lean.r, c.springs.y].slice(1));
  };
  const c = at(Car), swap = wear(c);
  swap(false), c.place(0, 0, 0);
  assert.ok(Object.getPrototypeOf(c) === Car.prototype && c.springs.k === new Car(FLAT, null).springs.k);
  assert.deepEqual(run(c), run(at(Car)));
});
