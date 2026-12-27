// Statues, monuments and footbridges stand off the road, in a piece of the map that there is, and not in a house.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { GROUND } from '#ground';
import { houses } from '../../../tools/more.mjs';
import { CHUNK, X0, Z0 } from '../../../tools/geo.mjs';
import { both } from '../../game/sheets.js';
import { Nav } from '../../game/nav.js';
import * as greens from '../../world/greens.js';
import { build, feet, MARKS, SORTS, tend, walls } from './marks.js';

const at = (f) => new URL(`../../../public/${f}`, import.meta.url), read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const sheet = (n) => ({ graph: read(`${n}/graph.json`), places: read(`${n}/places.json`), stops: read(`${n}/stops.json`) }), { graph, places } = both(sheet('map'), sheet('south')), nav = new Nav().read(graph, places);
const away = (x, z, [a, b], [c, d]) => { const vx = c - a, vz = d - b, t = Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(a + vx * t - x, b + vz * t - z); };
/** Metres from the edge of the nearest carriageway; less than nothing: on it. Not nav.nearest, which goes by the middle of the street. */
const street = (x, z) => { let d = 40; for (const e of nav.edges) if (e.main && e.cls < 6) for (let k = 1; k < e.pts.length; k++) { const [p, q] = [e.pts[k - 1], e.pts[k]], m = d + e.hw; if (Math.min(p[0], q[0]) < x + m && Math.max(p[0], q[0]) > x - m && Math.min(p[1], q[1]) < z + m && Math.max(p[1], q[1]) > z - m) d = Math.min(d, away(x, z, p, q) - e.hw); } return d; };
const pieceOf = ([, x, z]) => [Math.floor((x - X0) / CHUNK), Math.floor((z - Z0) / CHUNK)], PIECES = [...new Set(MARKS.map((m) => pieceOf(m).join()))].map((k) => k.split(',').map(Number));
const file = (i, j) => ['levels', 'map', 'south'].map((d) => at(`${d}/c/${i}_${j}.bin`)).find((f) => fs.existsSync(f));
const round = (r) => r.flatMap((a, k) => { const b = r[(k + 1) % r.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: n }, (_, q) => [a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n]); });
const inside = ([x, z], r) => r.reduce((odd, a, i) => { const b = r[(i + 1) % r.length]; return a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
/** A piece of the map as the worker has it. */
function piece(i, j) {
  const buf = fs.readFileSync(file(i, j)), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), n = new DataView(ab).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), T = { i2: Int16Array, u2: Uint16Array, u4: Uint32Array }, s = {};
  for (const [name, [t, off, len]] of Object.entries(head.s)) s[name] = new T[t](ab, 4 + n + off, len);
  return { ...head, s, ox: X0 + i * CHUNK, oz: Z0 + j * CHUNK };
}

test('the workers lay them over the map', () => {
  assert.ok(GROUND.sites.some((s) => s.build === build && s.walls === walls && s.tend === tend));
});
test('each stands clear of the road, in a piece that there is, and in no house', () => {
  for (const m of MARKS) {
    const [i, j] = pieceOf(m), name = `${m[0]} at ${m[1]} ${m[2]}`;
    assert.ok(file(i, j), `${name}: no piece ${i}_${j}`);
    const near = houses(file(i, j), i, j), rings = feet(m);
    for (const r of rings) for (const p of round(r)) assert.ok(street(...p) > 1, `${name}: ${street(...p).toFixed(2)} m from the road at ${p.map((v) => v.toFixed(1))}`);
    for (const h of near) for (const r of rings) for (const p of [...round(r), [m[1], m[2]]]) assert.ok(!inside(p, h.rings[0]), `${name} in house ${h.seed}`);
  }
});
test('no tree stands in one of them, and a cab stops at each', () => {
  for (const [i, j] of PIECES) {
    const c = piece(i, j), own = MARKS.filter((m) => pieceOf(m).join() === `${i},${j}`);
    tend(c, i, j, true), greens.tend(c, i, j, true);
    for (const [who, x, z] of own) for (const k of ['trees', 'stuff', 'lamps']) for (let q = 0, S = c.s[k] || []; q < S.length; q += 4) assert.ok(Math.hypot(c.ox + S[q] / 50 - x, c.oz + S[q + 1] / 50 - z) >= SORTS[who].clear, `${k} in ${who}`);
    assert.equal(walls(i, j).length, 4 * own.reduce((n, m) => n + SORTS[m[0]].foot.length, 0));
  }
});
test('they are closed from outside, as tall as they are, and few enough faces for a phone', () => {
  const TALL = { runner: [8.5, 9.8] };
  for (const m of MARKS) for (const fine of [true, false]) {
    const [i, j] = pieceOf(m), [who, x, z] = m;
    let faces = 0, top = 0;
    const P = { quad: (a, b, c, d, n) => {
      const u = [0, 1, 2].map((k) => c[k] - a[k]), v = [0, 1, 2].map((k) => d[k] - b[k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      assert.ok([...a, ...b, ...c, ...d, ...n].every(Number.isFinite) && Math.abs(Math.hypot(...n) - 1) < 1e-3 && w[0] * n[0] + w[1] * n[1] + w[2] * n[2] > -1e-6, `${who} is inside out`);
      if (Math.hypot(a[0] + X0 + i * CHUNK - x, a[2] + Z0 + j * CHUNK - z) < 60) faces++, (top = Math.max(top, a[1], c[1]));
    }, box: (o, r, n, hr, hn, h) => { faces += 5, (top = Math.max(top, o[1] + h)); } };
    const { glows, spots } = build(P, i, j, () => 0, fine);
    assert.ok(glows.length % 7 === 0 && spots.length % 3 === 0 && [...glows, ...spots].every(Number.isFinite));
    assert.ok(faces > 5 && faces < (fine ? 1100 : 600), `${who}: ${faces} faces`);
    const [least, most] = TALL[who] || [2, 12];
    assert.ok(top > least && top < most, `${who} is ${top.toFixed(1)} m tall`);
  }
  assert.deepEqual(build(null, 0, 0, () => 0, true), { glows: [], spots: [] });
});
