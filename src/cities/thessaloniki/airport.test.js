// The airport: whoever does what the boards say gets there, nothing of them stands in the road, and the road to the departures stays one floor up along the whole terminal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

process.env.CITY_ID = 'thessaloniki'; // before anything asks which city it is: every test file is a process of its own
const [{ found, write }, { everything }, { liftAt, onStreet }, { CHUNK, X0, Z0 }, { boards, walls }, { GANTRIES }, { STANDS }] = await Promise.all(['../../../tools/airport.mjs', '../../../tools/dividers.mjs', '../../game/decks.js', '../../../tools/geo.mjs', './airport.js', './airport-map.js', './stands-map.js'].map((f) => import(f)));
const nav = everything(), forks = found(nav);
const GATE = [3498, 11727], PIECES = [];
for (let i = Math.floor((2900 - X0) / CHUNK); i * CHUNK + X0 < 3600; i++) for (let j = Math.floor((11600 - Z0) / CHUNK); j * CHUNK + Z0 < 12250; j++) PIECES.push([i, j]);

test('what the page loads is what the tool makes of the map as it is now', () => {
  assert.equal(write(nav), fs.readFileSync(new URL('./airport-map.js', import.meta.url), 'utf8')); // else: CITY_ID=thessaloniki node tools/airport.mjs
});

/** The streets one drives along who starts at a place and at every fork goes where the board has this word. */
function follow([x, z], word) {
  let { e } = nav.nearest(x, z, 15, (o) => o.main && o.cls < 5);
  const ways = [e];
  for (let k = 0; k < 40; k++) {
    const f = forks.find((o) => o.stem === e), out = nav.nodes[e.b].out.filter((o) => o.e.main && o.e.cls < 5 && o.e !== e);
    if (!f && out.length !== 1) break;
    e = f ? [f.L, f.R][[f.left, f.right].findIndex((lines) => lines.some((l) => l[0] === word))] : out[0].e;
    if (!e) break;
    ways.push(e);
  }
  return ways;
}
const near = (ways, x, z, by = 8) => ways.some((e) => onStreet(e, x, z)[0] < by);

test('the boards lead to the departures, to the arrivals and the taxis, and back to the city', () => {
  const [, tx, tz] = STANDS.map(([, x, z]) => [Math.hypot(x - 3100, z - 12000), x, z]).sort((a, b) => a[0] - b[0])[0], doors = [2991, 11972];
  const down = follow(GATE, 'Αφίξεις'), up = follow(GATE, 'Αναχωρήσεις');
  assert.ok(near(down, tx, tz) && !near(down, ...doors), 'to the taxis'), assert.ok(near(up, ...doors), 'to the departures');
  for (const from of [[tx, tz], [3284, 11905]]) assert.ok(follow(from, 'Θεσσαλονίκη').some((e) => nav.names[e.name]?.[0] === 'Αεροδρομίου' && e.pts.at(-1)[0] > 3350), `to the city from ${from}`);
  assert.ok(near(follow([3284, 11905], 'Αφίξεις'), tx, tz), 'from the departures down to the taxis');
});

test('posts and boards leave the road free, and a bus fits under them', () => {
  const streets = nav.edges.filter((e) => e && e.cls < 6 && Math.hypot(e.pts[0][0] - 3150, e.pts[0][1] - 11900) < 900), kerb = (x, z, up) => Math.min(...streets.map((e) => { const [d, s] = onStreet(e, x, z); return Math.abs(liftAt(e, s) - up) > 3 ? 99 : d - e.hw; }));
  let n = 0;
  for (const [i, j] of PIECES) for (const [ax, az, bx, bz] of walls(i, j)) n++, assert.ok(kerb((ax + bx) / 2, (az + bz) / 2, 0) > 0.15, `${ax | 0}, ${az | 0}`);
  assert.ok(n > 30);
  const over = PIECES.flatMap(([i, j]) => boards(i, j, () => 0)).filter((b) => b.key.startsWith('over'));
  assert.equal(over.length, GANTRIES.reduce((s, g) => s + g[6].length, 0)), assert.ok(Math.min(...over.map((b) => b.y - b.hh)) > 5.2);
});

test('the road to the departures stays up from the top of its ramp to the last door', () => {
  const up = follow(GATE, 'Αναχωρήσεις').flatMap((e) => Array.from({ length: Math.floor(e.len / 4) }, (_, k) => [...nav.at(e, k * 4).slice(0, 2), liftAt(e, k * 4)])), first = up.findIndex((p) => p[2] > 5), last = up.findIndex((p) => Math.hypot(p[0] - 3110, p[1] - 12091) < 5);
  assert.ok(first > 0 && last > first), assert.ok(up.slice(first, last).every((p) => p[2] > 5), JSON.stringify(up.slice(first, last).filter((p) => p[2] <= 5).slice(0, 4)));
});
