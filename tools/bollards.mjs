// Bollards at both ends of the streets that are stairs, from house to house, so that no cab drives up what looks like a street from below. From src/cities/<id>/stairs-map.js, the houses and the streets;
// src/world/stairs.js draws them and says that they stop a cab. Where one side is open they only close the stairs: the low walls beside those stop a cab too. Writes src/cities/<id>/bollards-map.js.
//   usage: node tools/bollards.mjs        some seconds. After tools/stairs.mjs, and when streets or houses change
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as G from './geo.mjs';
import { piece } from './greens.mjs';
import { inCity, says, whole } from './whole.mjs';
import { Nav } from '../src/game/nav.js';
import { CHEEK, sides, stairs, stops } from '../src/world/stairs.js';

const { CHUNK, X0, Z0 } = G, hyp = Math.hypot;
export const APART = 1.5, FAR = 10; // metres: between two of them, less than a cab is wide, and how far from the stairs a house still closes the way
const BACK = 4, STEP = 0.25; // how far up the stairs they may stand, where it is narrower, and how closely we look

const pieces = new Map(), open = (k) => { if (!pieces.has(k)) pieces.set(k, piece(...k.split('_').map(Number))); return pieces.get(k); };
const box = (r) => ({ r, w: Math.min(...r.map((p) => p[0])), e: Math.max(...r.map((p) => p[0])), n: Math.min(...r.map((p) => p[1])), s: Math.max(...r.map((p) => p[1])) });
/** What is around some stairs: the houses, also those that belong to the next piece, the streets with their pavements, and without. */
export function around(line) {
  const [w, e, n, s] = [0, 0, 1, 1].map((o, k) => (k % 2 ? Math.max : Math.min)(...line.map((p) => p[o])) + (k % 2 ? FAR + 2 : -FAR - 2)), i = Math.floor((line[0][0] - X0) / CHUNK), j = Math.floor((line[0][1] - Z0) / CHUNK), house = [], road = [], drive = [];
  for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
    const map = open(`${i + u}_${j + v}`);
    if (map) for (const [to, all] of [[house, map.house], [road, map.tris('asphalt')], [drive, map.tris('asphalt')], [road, map.tris('walk')]]) for (const r of all) { const b = box(r); if (b.e > w && b.w < e && b.s > n && b.n < s) to.push(b); }
  }
  const on = (all) => (x, z) => all.some(({ r, w, e, n, s }) => x >= w && x <= e && z >= n && z <= s && G.pointInRing(x, z, r));
  return { house: on(house), road: on(road), drive: on(drive) };
}
/** Where a line is after t metres: [x, z, its direction]. */
export function along(line, t) {
  for (let k = 1; ; k++) {
    const [a, b] = [line[k - 1], line[k]], l = hyp(b[0] - a[0], b[1] - a[1]) || 1e-6;
    if (t <= l || k === line.length - 1) { const q = Math.min(1, t / l), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + dx * q * l, a[1] + dz * q * l, dx, dz]; }
    t -= l;
  }
}
export const length = (line) => line.reduce((s, p, k) => (k ? s + hyp(p[0] - line[k - 1][0], p[1] - line[k - 1][1]) : 0), 0);

/** The bollards at the beginning of a line. */
function row({ half, line }, { house, road, drive }) {
  const long = length(line);
  let best = null; // the shortest row, with a house at each end if there is one, and off the pavement if it can be
  for (let t = 0.3; t <= Math.min(BACK, long / 2); t += STEP) {
    const [x, z, dx, dz] = along(line, t), at = (o) => [x - dz * o, z + dx * o];
    /** How far it is to a house on one side, or no further than the stairs are wide. */
    const side = (way) => { for (let o = 0; o < FAR; o += 0.1) { if (house(...at(o * way))) return { o, shut: 1 }; if (o > half && road(...at(o * way))) break; } return { o: half + CHEEK, shut: 0 }; };
    const l = side(-1), r = side(1);
    let cost = l.o + r.o + (2 - l.shut - r.shut) * 100 + t * 0.1;
    for (let o = -l.o; o <= r.o; o += 0.5) if (road(...at(o))) cost += drive(...at(o)) ? 20 : 1;
    if (!best || cost < best.cost - 0.05) best = { cost, at, from: -l.o, to: r.o };
  }
  if (!best) return [];
  const { from, to, at } = best, n = Math.max(1, Math.ceil((to - from) / APART) - 1), all = [];
  for (let k = 1; k <= n; k++) all.push(at(from + ((to - from) * k) / (n + 1)));
  return all.filter(([x, z]) => !drive(x, z) && !house(x, z));
}

/** How many metres of some stairs a cab gets onto from outside, further than its nose. stop: everything that stops one around there, as [x, z]. A cab is as wide here as in src/cab/drive.js, and goes wherever that fits. */
export function entered({ half, line }, stop) {
  const D = 0.3, WIDE = 0.88, long = length(line), { house, road } = around(line), [w, e, n, s] = [0, 0, 1, 1].map((o, k) => (k % 2 ? Math.max : Math.min)(...line.map((p) => p[o])) + (k % 2 ? FAR : -FAR));
  const W = Math.ceil((e - w) / D), N = Math.ceil((s - n) / D), at = (a, b) => [w + a * D, n + b * D], full = new Uint8Array(W * N), seen = new Uint8Array(W * N), next = [];
  const disc = (a, b, r) => { const m = Math.ceil(r / D); for (let v = Math.max(0, Math.floor(b) - m); v <= Math.min(N - 1, b + m); v++) for (let u = Math.max(0, Math.floor(a) - m); u <= Math.min(W - 1, a + m); u++) if (hyp(u - a, v - b) * D < r) full[v * W + u] = 1; };
  for (let b = 0; b < N; b++) for (let a = 0; a < W; a++) if (house(...at(a, b))) disc(a, b, WIDE);
  for (const [x, z] of stop) if (x > w - 2 && x < e + 2 && z > n - 2 && z < s + 2) disc((x - w) / D, (z - n) / D, WIDE + 0.09);
  const beside = (x, z) => line.every((q, k) => { if (!k) return true; const p = line[k - 1], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1))); return hyp(x - p[0] - u * t, z - p[1] - v * t) > half + 0.3; });
  const go = (a, b) => { const k = b * W + a; if (a >= 0 && b >= 0 && a < W && b < N && !seen[k] && !full[k]) (seen[k] = 1), next.push([a, b]); };
  for (let b = 0; b < N; b++) for (let a = 0; a < W; a++) if (!a || !b || a === W - 1 || b === N - 1 || (road(...at(a, b)) && beside(...at(a, b)))) go(a, b);
  while (next.length) { const [a, b] = next.pop(); go(a + 1, b), go(a - 1, b), go(a, b + 1), go(a, b - 1); }
  let metres = 0;
  for (let t = Math.min(BACK + 1, long * 0.4); t <= long - Math.min(BACK + 1, long * 0.4); t += D) {
    const [x, z, dx, dz] = along(line, t);
    for (let o = D - half; o <= half - D + 0.01; o += D) if (seen[Math.round((z + dx * o - n) / D) * W + Math.round((x - dz * o - w) / D)]) { metres += D; break; }
  }
  return metres;
}

/** What the tests ask of a city. up: the stairs that a cab still gets onto, each: only every so many of them are tried. met: what stands in a lane of a street. road: where stairs lie on a street, for a cab that has stopped
 * on them goes on from the nearest street when its shift begins again (asItWas in src/main.js), if they do not. */
export async function check(each = 1) {
  const { STAIRS } = await says('stairs-map.js'), { graph, places } = whole(), nav = new Nav().read(graph, places), up = [], met = [], road = [], squares = new Map(), key = (x, z) => `${Math.floor(x / 10)}_${Math.floor(z / 10)}`;
  const names = Object.keys(STAIRS).map((k) => k.split('_').map(Number)), stop = (i, j) => { const s = stops(i, j), out = []; for (let k = 0; k < s.length; k += 3) out.push([s[k], s[k + 1]]); return out; };
  let n = 0, tried = 0;
  for (const [i, j] of names) {
    const near = [-1, 0, 1].flatMap((u) => [-1, 0, 1].flatMap((v) => stop(i + u, j + v)));
    for (const s of stairs(i, j)) {
      for (let t = 0.5; t < length(s.line); t++) if (!nav.offRoad(...along(s.line, t).slice(0, 2))) road.push(s.line[0]);
      if (n++ % each) continue;
      tried++;
      if (entered(s, near) > 1) up.push(s.line[0].map(Math.round));
    }
    for (const p of stop(i, j)) { const k = key(...p); squares.set(k, [...(squares.get(k) || []), p]); }
  }
  for (const e of nav.edges) for (let s = 0; s <= e.len; s += 2) {
    const [x, z, dx, dz] = nav.at(e, s, 1);
    if (![-10, 0, 10].some((u) => [-10, 0, 10].some((v) => squares.has(key(x + u, z + v))))) continue;
    for (const o of [0.9 - e.hw, 0, e.hw - 0.9]) for (const u of [-10, 0, 10]) for (const v of [-10, 0, 10]) for (const [a, b] of squares.get(key(x + u, z + v)) || []) if (hyp(a - x + dz * o, b - z - dx * o) < 0.97) met.push([a, b].map(Math.round));
  }
  return { tried, up, met, road };
}

export async function write() {
  const { STAIRS } = await says('stairs-map.js'), { graph, places } = whole(), nav = new Nav().read(graph, places), out = {}, free = {};
  let count = 0;
  for (const k of Object.keys(STAIRS)) {
    const [i, j] = k.split('_').map(Number), own = [];
    for (const s of stairs(i, j)) {
      const near = around(s.line);
      for (const p of [...row(s, near), ...row({ ...s, line: s.line.toReversed() }, near)]) if (!own.some((q) => hyp(p[0] - q[0], p[1] - q[1]) < 0.5) && nav.offRoad(...p)) own.push(p);
    }
    const drive = sides(i, j).flatMap((p, n) => (nav.offRoad(...p) ? [] : [n]));
    if (drive.length) free[k] = drive;
    if (own.length) out[k] = own.flatMap(([x, z]) => [Math.round((x - X0 - i * CHUNK) * 10), Math.round((z - Z0 - j * CHUNK) * 10)]);
    count += own.length;
  }
  fs.writeFileSync(inCity('bollards-map.js'), `// Written by tools/bollards.mjs. The bollards at the ends of the stairs in each piece of the map: x and z of each, in tenths of a metre from the corner of the piece.\n// © OpenStreetMap contributors, ODbL\nexport const BOLLARDS = ${JSON.stringify(out)};\n/** Which places of sides() in src/world/stairs.js are on a street: there nothing stops a cab. */\nexport const FREE = ${JSON.stringify(free)};\n`);
  console.log(`${count} bollards`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await write();
