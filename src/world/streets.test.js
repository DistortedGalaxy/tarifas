// The streets as they really look underfoot (streets.js, tools/lines.mjs): that no line is painted where cars drive, that lines and slabs only change where a street says so, and that Thessaloniki stays as it is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHUNK, X0, Z0 } from '../../tools/geo.mjs';
import { everything } from '../../tools/dividers.mjs';
import { open, Town } from '../../tools/halfup.mjs';
import { streets as made } from '../../tools/lines.mjs';
import { STREETS } from '../cities/athens/lines-map.js';
import { BIT, BLUE, GREEN, lines } from './streets.js';

const nav = everything(), town = new Town(), Q = 1 / 50;
const piece = (x, z) => { const i = Math.floor((x - X0) / CHUNK), j = Math.floor((z - Z0) / CHUNK), c = open(town.files.get(`${i}_${j}`)[0]); (c.ox = X0 + i * CHUNK), (c.oz = Z0 + j * CHUNK); return c; };
const marks = (c) => Array.from({ length: (c.s.mark || []).length / 6 }, (_, k) => { const [ax, az, bx, bz, w, type] = c.s.mark.subarray(k * 6, k * 6 + 6); return { ax: c.ox + ax * Q, az: c.oz + az * Q, bx: c.ox + bx * Q, bz: c.oz + bz * Q, x: c.ox + ((ax + bx) * Q) / 2, z: c.oz + ((az + bz) * Q) / 2, l: Math.hypot(bx - ax, bz - az) * Q, w, type }; });
const both = (x, z) => { const c = piece(x, z), was = marks(c); lines(c, c.ox, c.oz); return { c, was, now: marks(c) }; };
const with_ = (bit, one = 1) => STREETS.filter((s) => ((s[0] / bit) & (bit === BIT.wear || bit === BIT.middle ? 3 : 1)) === one).map((s) => [s[3] / 10 + s[5] / 20, s[4] / 10 + s[6] / 20]);
const PLACES = [[-650, -3000], [-900, -2500], [-250, -2600], [-60, -400], [1500, -1350], [0, -1480], [-300, -620], [900, 0], [-1000, -600], [-700, 900]];

test('what tools/lines.mjs wrote belongs to the streets as they are: if not, run it again', () => assert.deepEqual(STREETS, made(nav)));

test('no line that comes with it is painted under the wheels: not nearer to the middle of a lane than the wheels of a cab', () => {
  let more = 0;
  for (const [x, z] of [...PLACES, ...with_(BIT.lanes).slice(0, 12), ...with_(BIT.blue), ...with_(BIT.solid).slice(0, 8)]) {
    const { was, now } = both(x, z), old = new Set(was.map((m) => `${m.x.toFixed(1)} ${m.z.toFixed(1)}`));
    for (const m of now) {
      if (m.w > 16 || m.type & GREEN || old.has(`${m.x.toFixed(1)} ${m.z.toFixed(1)}`)) continue;
      const at = nav.nearest(m.x, m.z, 12, (e) => { if (e.cls > 5) return false; const s = nav.nearest(m.x, m.z, 14, (o) => o === e)?.s; if (s === undefined) return false; const [, , u, v] = nav.at(e, s, 1); return Math.abs(u * (m.bx - m.ax) + v * (m.bz - m.az)) / m.l > 0.96; });
      if (!at) continue;
      const [px, pz, u, v] = nav.at(at.e, at.s, 1), off = (m.z - pz) * u - (m.x - px) * v, gap = Math.min(...at.e.fwd.map((o) => Math.abs(off - o)), ...at.e.bwd.map((o) => Math.abs(off + o)));
      more++;
      assert.ok(gap > 0.8, `${m.x.toFixed(1)}, ${m.z.toFixed(1)} on ${nav.names[at.e.name]}: ${gap.toFixed(2)} m from the middle of a lane`);
    }
  }
  assert.ok(more > 200, `${more}`);
});

test('the middle line is a double one or gone where photographs say so, and dashes grow together without running over a zebra', () => {
  let double = 0, bare = 0;
  for (const [x, z] of with_(BIT.middle).slice(0, 8)) {
    const { was, now } = both(x, z);
    for (const m of now) if (m.w === 10 && !(m.type & BLUE)) double += m.l;
    const bars = was.filter((m) => m.w === 50), solid = now.filter((m) => m.w === 10);
    for (const m of solid) for (const b of bars) assert.ok(Math.hypot(m.bx - b.x, m.bz - b.z) > 1 && Math.hypot(m.ax - b.x, m.az - b.z) > 1, `${m.x} ${m.z}`);
  }
  for (const [x, z] of with_(BIT.middle, 2).slice(0, 12)) { const { was, now } = both(x, z), thin = (l) => l.filter((m) => m.type % 4 === 0 && m.w <= 13).length; assert.ok(thin(now) <= thin(was)); bare += thin(was) - thin(now); }
  assert.ok(double > 300 && bare > 30, `${double} ${bare}`);
});
