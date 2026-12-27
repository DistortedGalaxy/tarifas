// The petrol stations of the city: which of the real ones (tools/cities/<id>-fuel.mjs) have, on our map too, an open plot beside a street on which a cab can stand at a pump, and where on it everything goes.
//   [CITY_ID=thessaloniki] node --import tsx tools/fuel.mjs        writes src/cities/<id>/fuel-map.js. Again after a change of the streets or houses: src/game/fuel.test.js says when
import { writeFileSync } from 'node:fs';
import { CITY } from '#here';
import { liftAt } from '../src/game/decks.js';
import { Nav } from '../src/game/nav.js';
import { closing } from '../src/game/shut.js';
import { STANDS } from '../src/game/stands.js';
import { readHeights } from './gentle.mjs';
import { CENTRE, central, CHUNK, makeHeight, pointInRing, SOUTH, toX, toZ, X0, Z0 } from './geo.mjs';
import { open, Town } from './halfup.mjs';
import { inCity, inPublic, whole } from './whole.mjs';

export const LONG = [26, 22, 19], DEEP = [16, 14.5, 13, 11.5, 10.5]; // metres: a plot along its street and away from it, the first that fits
const FAR = 42; // metres from the middle of the plot to the real station
const APART = 9, CORNER = 6; // metres from a stop line and from a junction
const STEEP = 0.055, TILT = 0.05; // how much the ground may rise along the street, and away from it
const Q = 50;

const { graph, places, stops } = whole();
export const nav = new Nav().read(graph, places).serve(stops);
export const town = new Town();
const shuts = new Set(closing(nav).map((e) => e.i));
const centre = makeHeight(readHeights(inPublic('map/height.bin')), CENTRE), south = SOUTH && makeHeight(readHeights(inPublic('south/height.bin')), SOUTH);
const H = (x, z) => (south && !central(x, z) ? south : centre)(x, z);

const RANKS = STANDS.flatMap((s) => s.places.map((p) => [p.x, p.z]));

const raw = new Map();
/** What no station can move in a piece of the map: houses, stops, kiosks, traffic lights, and what is a park, a square or no dry land. */
function fixed(i, j) {
  const k = `${i}_${j}`;
  if (raw.has(k)) return raw.get(k);
  const f = town.files.get(k)?.[0], ox = X0 + i * CHUNK, oz = Z0 + j * CHUNK;
  let p = null;
  if (f) {
    const c = open(f), B = c.s.bld || [], houses = [], at = (a, n) => Array.from({ length: (a?.length || 0) / n }, (_, q) => [ox + a[q * n] / Q, oz + a[q * n + 1] / Q]);
    for (let q = 0; q < B.length; ) { const rings = B[q + 5]; q += 6; for (let r = 0; r < rings; r++) { const m = B[q++]; if (!r) houses.push(at(B.slice(q, q + m * 3), 3)); q += m * 3; } }
    p = { houses, posts: [...(c.halts || []), ...(c.kiosks || [])].map((h) => [ox + h[0] / Q, oz + h[1] / Q, 4]).concat(at(c.s.signals, 5).map((s) => [...s, 0.6])), wet: ['water', 'pitch', 'forest', 'rock', 'grass', 'ped'].flatMap((l) => { const P = at(c.s[`${l}P`], 2), I = c.s[`${l}I`] || []; return Array.from({ length: I.length / 3 }, (_, t) => [P[I[t * 3]], P[I[t * 3 + 1]], P[I[t * 3 + 2]]]); }) };
  }
  raw.set(k, p);
  return p;
}

/** Is a box free: from the kerb at x, z on for `long` metres along dx, dz and `deep` to the right of that? */
function free(x, z, dx, dz, long, deep, e) {
  const rx = -dz, rz = dx, at = (u, v) => [x + dx * u + rx * v, z + dz * u + rz * v], pieces = new Set(), b = [at(0, 0), at(long, 0), at(0, deep), at(long, deep)];
  const x0 = Math.min(...b.map((p) => p[0])) - 1, x1 = Math.max(...b.map((p) => p[0])) + 1, z0 = Math.min(...b.map((p) => p[1])) - 1, z1 = Math.max(...b.map((p) => p[1])) + 1;
  for (const a of [x0, x1]) for (const c of [z0, z1]) pieces.add(`${Math.floor((a - X0) / CHUNK)}_${Math.floor((c - Z0) / CHUNK)}`);
  const u = (a, c) => (a - x) * dx + (c - z) * dz, v = (a, c) => (a - x) * rx + (c - z) * rz, spots = [];
  for (let a = 1; a < long; a += 2) for (let c = 0.9; c < deep; c += 2) spots.push(at(a, c));
  if (town.poles.some((p) => u(p.x, p.z) > -0.4 && u(p.x, p.z) < long + 0.4 && v(p.x, p.z) > -0.6 && v(p.x, p.z) < deep + 0.3)) return false; // the wooden ones, with their wires
  // no other street runs through it
  for (const { e: o, k } of nav.hash.query(x0 - 12, z0 - 12, x1 + 12, z1 + 12)) if (o !== e && !(o.up && Math.abs(liftAt(o, o.len / 2)) > 4)) { const A = o.pts[k - 1], B = o.pts[k], n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])); for (let t = 0; t <= n; t++) { const a = A[0] + ((B[0] - A[0]) * t) / n, c = A[1] + ((B[1] - A[1]) * t) / n, U = u(a, c), V = v(a, c); if (U > -o.hw - 1 && U < long + o.hw + 1 && V > -0.5 && V < deep + o.hw + 0.4) return false; } }
  for (const k of pieces) {
    const [i, j] = k.split('_').map(Number), p = fixed(i, j), w = town.piece(i, j);
    if (!p || !w) return false;
    for (const [a, c, r] of p.posts) if (u(a, c) > -r && u(a, c) < long + r && v(a, c) > -r && v(a, c) < deep + r) return false;
    for (const [a, c, d, f] of w.walls.query(x0, z0, x1, z1)) { const n = Math.ceil(Math.hypot(d - a, f - c) / 0.25); for (let t = 0; t <= n; t++) { const X = a + ((d - a) * t) / n, Z = c + ((f - c) * t) / n; if (u(X, Z) > -0.2 && u(X, Z) < long + 0.2 && v(X, Z) > -0.3 && v(X, Z) < deep + 0.2) return false; } }
    for (const [a, c] of spots) if (p.houses.some((h) => pointInRing(a, c, h)) || p.wet.some((h) => pointInRing(a, c, h))) return false;
  }
  return true;
}

/** The best plot near a place: { e, dir, s, x, z: where it begins at the kerb, dx, dz, long, deep, off: metres from the real one }. */
export function plot(x, z, far = FAR) {
  let best = null;
  const streets = new Set([...nav.hash.query(x - far - 20, z - far - 20, x + far + 20, z + far + 20)].map((o) => o.e));
  for (const e of [...streets].sort((a, b) => a.i - b.i)) for (const dir of e.one ? [1, -1] : [1, -1]) {
    if (e.cls > 5 || shuts.has(e.i) || e.up) continue; // a plot on the left of a one-way street is as good: one drives in from there too
    const A = nav.nodes[dir > 0 ? e.a : e.b], B = nav.nodes[dir > 0 ? e.b : e.a], from = A.deg > 2 ? A.hw + CORNER : 1, to = e.len - (B.deg > 2 ? B.hw + CORNER : 1);
    for (const long of LONG) for (let s = from; s + long <= to; s += 1.5) {
      const [ax, az, dx, dz] = nav.at(e, s, dir), [bx, bz, ex, ez] = nav.at(e, s + long, dir), px = ax - dz * e.hw, pz = az + dx * e.hw, l = Math.hypot(bx - ax, bz - az), cx = (bx - ax) / l, cz = (bz - az) / l;
      if (dx * ex + dz * ez < 0.995 || cx * dx + cz * dz < 0.998) continue; // straight all along
      const mx = px + (cx * long) / 2 - cz * 6, mz = pz + (cz * long) / 2 + cx * 6, off = Math.hypot(mx - x, mz - z);
      if (off > far) continue;
      if ((x - px) * -cz + (z - pz) * cx < 0) continue; // the real one is on the other side of the street
      if (RANKS.some(([a, c]) => { const u = (a - px) * cx + (c - pz) * cz, v = (c - pz) * cx - (a - px) * cz; return u > -8 && u < long + 8 && v > -4 && v < 4; })) continue;
      const rise = Math.abs(H(px + cx * long, pz + cz * long) - H(px, pz)) / long;
      if (rise > STEEP) continue;
      for (const deep of DEEP) {
        const cost = off + (LONG[0] - long) * 1.6 + (DEEP[0] - deep) * 3 + (e.cls > 3 ? 6 : 0) + rise * 200;
        if (best && cost >= best.cost) break;
        if (Math.abs(H(px + (cx * long) / 2 - cz * deep, pz + (cz * long) / 2 + cx * deep) - H(px + (cx * long) / 2, pz + (cz * long) / 2)) / deep > TILT) continue;
        if (free(px, pz, cx, cz, long, deep, e)) { best = { cost, e, dir, s, x: px, z: pz, dx: cx, dz: cz, long, deep, off, rise }; break; }
      }
    }
  }
  return best;
}

/** Metres from the kerb to the middle of the pumps, which stand in a row along the street: a cab fits between them and the kerb (src/world/station.js). */
const PUMPS = 6;
if (process.argv[1] === import.meta.filename) {
  const { default: real } = await import(`./cities/${CITY.id}-fuel.mjs`), rows = [];
  for (const [lat, lon] of real) {
    const p = plot(toX(lon), toZ(lat)), dm = (v) => Math.round(v * 10) / 10;
    console.log(p ? `${nav.names[p.e.name]?.[0] || '(no name)'}: ${p.long} by ${p.deep} m, ${Math.round(p.off)} m from the real one` : `no room for ${lat}, ${lon}`);
    if (p) rows.push(`  [${[dm(p.x + (p.dx * p.long) / 2 - p.dz * PUMPS), dm(p.z + (p.dz * p.long) / 2 + p.dx * PUMPS), Math.round(Math.atan2(p.dz, p.dx) * 1000), p.long, p.deep].join(', ')}],`);
  }
  writeFileSync(inCity('fuel-map.js'), `// Written by tools/fuel.mjs. Petrol stations: x and z of the middle of the pumps, which way the street goes there in thousandths (the kerb is ${PUMPS} m to the left of that), and how long and deep the plot is, in metres.\nexport const FUEL = [\n${rows.join('\n')}\n];\n`);
  console.log(`${rows.length} of ${real.length} stations`);
}
