// More famous buildings of Thessaloniki, for the map that is already out: node tools/cities/thessaloniki-more.mjs
// As ../more.mjs does it for Athens, whose words these recipes use: the outlines come from the pieces of the map, so nobody needs its raw data. Writes more.json (the shapes) and
// gone.js (the plain houses whose place they take) in src/cities/thessaloniki.
// Whatever is measured here was measured on street photographs of 2025 and 2026, by the angles between things whose place the map knows. What was not to be seen on any says so.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

process.env.CITY_ID = 'thessaloniki'; // before anything asks which city it is
const [G, { ARCHED, GLASS, LOUVRE, OFFICE, PUNCHED, ROUGH, SLABS, circle, grow }, { build, dome, facing, hoop, light, out }] = await Promise.all(['../geo.mjs', '../site.mjs', '../more.mjs'].map((f) => import(f)));

const { sin, cos, PI } = Math;
/** A round or oval plate on a wall: a window, a clock. */
const disc = (F, u, y, w, h, v0, v1, col, o = {}) => F.S.skin([v0, v1].map((v) => Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * 2 * PI, [x, z] = F.at(u + (cos(a) * w) / 2, v); return [x, y + (sin(a) * h) / 2, z]; })), col, o);
/** A field of colour on a wall, between two edges of two points [u, y] each. The third point of each, in the wall, tells the skin which side is outside. */
const field = (F, v, [a, b], [c, d], col) => F.S.skin([[a, b], [c, d]].map((e) => { const p = ([u, y], at) => { const [x, z] = F.at(u, at); return [x, y, z]; }; return [...e.map((q) => p(q, v)), p([(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2], v - 0.3)]; }), col, { whole: true });
/** A bent bar through points [u, y, v, half its thickness] before a wall. */
function limb(F, points, col, { sides = 5, ...o } = {}) {
  F.S.skin(points.map(([u, y, v, r], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, across = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return Array.from({ length: sides }, (_, k) => { const t = (k / sides) * 2 * PI, [x, z] = F.at(u + across[0] * cos(t) * r, v + sin(t) * r); return [x, y + across[1] * cos(t) * r, z]; });
  }), col, { smooth: true, ...o });
}
/** A wall to measure along that belongs to no house: through a point, u the way it runs (degrees from north). */
const line = (S, [x, z], way, half) => { const d = [sin((way * PI) / 180), -cos((way * PI) / 180)]; return S.face([x - d[0] * half, z - d[1] * half], [x + d[0] * half, z + d[1] * half], [x + d[1], z - d[0]]); };

/** Υπαπαντή on Εγνατία: a wide low basilica of rubble with one roof over its three aisles, steeper over the outer ones; a bell tower of iron lattice and a small gatehouse on the corner. */
function ypapanti(S, [b, gate]) {
  const P = b.rings[0], c = [947.4, 96.1], F = S.face(P[3], P[0], c), E = S.face(P[0], P[1], c), W = S.face(P[2], P[3], c), L = F.L, B = E.L;
  const rubble = 0xc6b699, plaster = 0xe6d8ba, tiles = 0xb27c5f, red = 0x7c2a26, eave = 7.5, knee = 9.2, top = 10.1, aisle = 3.8, stone = { pat: [ROUGH, 0.36, 0.2] };
  S.flood = 0.25;
  S.settle(P, 0.5);
  S.prism(P, 0, eave, rubble, stone);
  F.box(0, L, 0, 0.08, eave - 0.75, eave - 0.1, plaster), F.box(0, L, 0, 0.25, eave - 0.12, eave + 0.05, plaster);
  // the roof in four slopes; its walls are the gables
  for (const [a, e, y, way] of [[-0.35, aisle, knee, out(F)], [B - aisle, B + 0.35, knee, (out(F) + 180) % 360]]) S.prism(E.quad(a, e, -L, 0), eave, y, plaster, { shape: 3, rh: y - eave, dir: way, roof: tiles });
  for (const [a, e, way] of [[aisle, B / 2, out(F)], [B / 2, B - aisle, (out(F) + 180) % 360]]) S.prism(E.quad(a, e, -L, 0), eave, top, plaster, { shape: 3, rh: top - knee, dir: way, roof: tiles });
  for (const [G, w] of [[E, 1], [W, 1]]) for (const [u0, y0, u1, y1] of [[-0.45, eave, aisle, knee], [aisle, knee, B / 2, top], [B - aisle, knee, B + 0.45, eave], [B / 2, top, B - aisle, knee]]) G.beam(u0, y0, u1, y1, 0.16, -0.2 * w, 0.3, tiles);
  // the front on Αγαπηνού: plaster between corners of bare stone, two oval windows, and a cornice that rises to a point over each
  E.box(2.6, B - 2.6, 0, 0.07, 0, eave, plaster);
  for (const s of [0, 1]) {
    const at = (u) => (s ? B - u : u), w = 3, y = 6.5, bar = (a, p, e, q) => (a < e ? E.beam(a, p, e, q, 0.16, 0, 0.2, 0xcbb994) : E.beam(e, q, a, p, 0.16, 0, 0.2, 0xcbb994));
    disc(E, at(w), y, 1.25, 1.65, 0.05, 0.16, 0xcdbb98), disc(E, at(w), y, 0.66, 1.02, 0.05, 0.2, 0x2a2c2c);
    bar(at(0), 7.35, at(1.7), 7.35), bar(at(1.7), 7.35, at(2.7), 8.2), bar(at(2.7), 8.2, at(3.3), 8.2), bar(at(3.3), 8.2, at(4.3), 7.35), bar(at(4.3), 7.35, at(B / 2), 7.35);
  }
  const apse = E.at(B / 2, -1.25), half = (r) => circle(...apse, r, 20);
  S.prism(half(2.5), 0, 4.6, rubble, stone), S.prism(half(2.75), 4.55, 4.9, tiles), S.prism(half(2.35), 4.8, 6.5, plaster), S.prism(half(2.7), 6.5, 7.7, tiles, { shape: 6, rh: 1.1 });
  // dark red shutters with a cross in the arches along Εγνατία: the trees leave these to be seen, further on we go by them
  for (const [K, a] of [[F, L], [S.face(P[1], P[2], c), 0]]) for (const s of [2.4, 5.7, 9, 12.3, 15.6, 18.9, 22.2]) { const u = Math.abs(a - s); light(K, u, 1.15, 3.1, 5.2, { frame: rubble, rim: 0.18, glass: red }), K.box(u - 0.04, u + 0.04, 0.1, 0.14, 4.1, 4.9, 0xe8e0cc), K.box(u - 0.2, u + 0.2, 0.1, 0.14, 4.52, 4.6, 0xe8e0cc); }
  // the bell tower
  const T = E.quad(4.7, 6.1, 0.4, 1.8), iron = 0x6e2f2a;
  S.block(T);
  for (const p of T) S.prism(circle(...p, 0.07, 4), 0, 10, iron);
  for (const K of S.faces(T)) for (let k = 0; k < 4; k++) K.box(0, K.L, -0.04, 0.04, 2.3 * k + 2.3, 2.3 * k + 2.4, iron), K.beam(0, 2.3 * k + 0.1, K.L, 2.3 * k + 2.3, 0.06, -0.03, 0.03, iron);
  const m = E.at(5.4, 1.1);
  S.prism(circle(...m, 0.28, 8), 8.2, 8.8, 0x5d5a48), S.prism(circle(...m, 0.25, 8), 5.9, 6.4, 0x5d5a48), S.prism(circle(...m, 1.15, 12), 9.9, 10.8, 0x8a3b34, { shape: 5, rh: 0.8 }), S.prism(circle(...m, 0.05, 4), 10.7, 11.3, 0x4a4a46);
  // the gatehouse
  const Q = gate.rings[0], g = S.faces(Q);
  S.prism(Q, 0, 3.2, 0xd6c7a8, { pat: [SLABS, 0.7, 0.24] }), S.prism(grow(Q, 0.02), 3.2, 4.2, 0xd6c7a8, { shape: 1, rh: 1, dir: out(F), roof: tiles }), S.prism(grow(Q, 0.28), 3.12, 4.36, tiles, { shape: 1, rh: 1.1, dir: out(F) });
  for (const f of g) if (f.n[0] > 0.2) f.box(f.L / 2 - 0.55, f.L / 2 + 0.55, 0, 0.06, 0, 2.3, red);
}

/** The white mast at the first corner of Νίκης, as one of a ship: signal lamps in pairs, two platforms. Which office of the port it belongs to we did not find. */
function mast(S) {
  const c = [-286, -121.7], F = line(S, c, 320, 4), m = F.L / 2, white = 0xf6f5f0;
  S.settle([c], 0.5), (S.flood = 0.3);
  // [height, back, front, half its breadth]: the front is nearly upright, the back leans
  S.skin([[-0.5, -1.75, 1.25, 1.05], [7.5, -0.95, 0.85, 0.62], [10.2, -0.68, 0.65, 0.46], [15.4, -0.24, 0.28, 0.2]].map(([y, a, b, w]) => Array.from({ length: 12 }, (_, k) => { const t = (k / 12) * 2 * PI, [x, z] = F.at(m + (a + b) / 2 + ((b - a) / 2) * cos(t), w * sin(t)); return [x, y, z]; })), white, { smooth: true, whole: true });
  for (const [y, a, b, w] of [[7.5, -2.9, 4.5, 1.1], [10.2, -1.9, 2.7, 0.8]]) {
    const q = [F.at(m + a, -w * 0.6), F.at(m, -w), F.at(m + b, -w * 0.6), F.at(m + b, w * 0.6), F.at(m, w), F.at(m + a, w * 0.6)];
    S.prism(q, y, y + 0.22, white), S.prism(grow(q, -0.35), y - 0.25, y, 0xd9d8d2);
    for (const K of S.around(q)) K.slabs(0, K.L, [y + 0.65, y + 1.1], 0.05, -0.08, -0.03, white), K.fins(0.04, K.L - 0.04, Math.max(1, Math.round(K.L / 1.1)), 0.05, -0.08, -0.03, y + 0.2, y + 1.1, white);
    F.beam(m + a + 0.2, y + 1.9, m + a + 1.1, y + 1.5, 0.14, -0.07, 0.07, white), F.box(m + a + 0.6, m + a + 0.7, -0.05, 0.05, y + 0.2, y + 1.6, white);
  }
  for (const y of [11.6, 12.5, 13.4, 14.3]) for (const s of [-1, 1]) F.box(m + s * 0.55 - 0.3, m + s * 0.55 + 0.3, -0.04, 0.04, y - 0.05, y + 0.02, white), F.box(m + s * 0.72 - 0.12, m + s * 0.72 + 0.12, -0.12, 0.12, y + 0.02, y + 0.34, 0x34383a);
  F.box(m - 0.35, m + 1.1, -0.06, 0.06, 15.4, 15.62, white), F.beam(m - 0.35, 16.1, m + 0.5, 15.5, 0.08, -0.04, 0.04, white);
  S.block(F.quad(m - 1.7, m + 1.2, -1, 1));
}

/** The memorial of the Jews of Thessaloniki whom the Germans murdered, by Nandor Glid, 1997: a lampstand of seven branches in flames, and the branches are bodies. Bronze on a slab of grey marble. Nothing is written on it here: what stands on it cannot be read on our photographs. */
function memorial(S) {
  const c = [-232.3, -114.7], F = line(S, c, 126, 2), m = F.L / 2, bronze = 0x4a5049, limbs = (all, o) => { for (const l of all) limb(F, l.map(([u, y, v, r]) => [m + u, y, v, r]), bronze, o); };
  S.settle([c], 0.5), (S.flood = 0.3);
  F.box(m - 1.5, m + 1.5, -0.8, 0.8, 0, 0.45, 0xb9b8b2, { pat: [SLABS, 1.5, 0.45] });
  limbs([[[-0.02, 0.4, 0, 0.33], [0.01, 0.8, 0, 0.26], [0, 1.25, 0, 0.32], [0, 1.5, 0, 0.14]]], { sides: 8 });
  for (const s of [-1, 1]) limbs([
    // from the trunk outwards and up, each ending in a flame
    [[0, 1.3, 0.05, 0.13], [0.55 * s, 1.36, 0.12, 0.15], [1.02 * s, 1.62, 0.02, 0.13], [1.24 * s, 2.05, -0.1, 0.16], [1.18 * s, 2.45, 0, 0.12], [1.3 * s, 2.75, 0.08, 0.13], [1.24 * s, 3, 0.05, 0.07], [1.4 * s, 3.26, 0, 0.012]],
    [[0, 1.4, -0.08, 0.12], [0.42 * s, 1.6, -0.14, 0.15], [0.78 * s, 1.95, -0.05, 0.14], [0.72 * s, 2.35, 0.1, 0.15], [0.86 * s, 2.7, 0.06, 0.13], [0.78 * s, 2.98, 0, 0.08], [0.96 * s, 3.3, 0, 0.012]],
    [[0, 1.4, 0.1, 0.12], [0.2 * s, 1.75, 0.14, 0.14], [0.42 * s, 2.15, 0.02, 0.13], [0.33 * s, 2.55, -0.08, 0.14], [0.46 * s, 2.85, 0, 0.1], [0.38 * s, 3.1, 0, 0.07], [0.52 * s, 3.4, 0, 0.012]],
    // and arms from one to the next
    [[0.2 * s, 2.3, 0.1, 0.06], [0.6 * s, 2.55, -0.08, 0.09], [1.2 * s, 2.35, 0.08, 0.06]], [[0.3 * s, 1.9, -0.1, 0.06], [0.65 * s, 2.2, 0.12, 0.09], [1.1 * s, 1.85, 0.1, 0.06]],
    [[0.5 * s, 1.45, 0.1, 0.08], [0.6 * s, 1.75, 0.16, 0.1], [0.95 * s, 1.85, -0.1, 0.07]], [[0, 2.05, 0.1, 0.06], [0.25 * s, 2.35, 0.14, 0.09], [0.5 * s, 2.75, 0.1, 0.05]],
  ]);
  limbs([[[0, 1.45, 0, 0.14], [0.06, 1.95, -0.06, 0.13], [-0.06, 2.4, 0.06, 0.15], [0.04, 2.8, 0.02, 0.12], [-0.05, 3.08, 0, 0.08], [0.08, 3.42, 0, 0.012]]]);
  S.block(F.quad(m - 1.5, m + 1.5, -0.8, 0.8));
}

/** The round tower of the university over Γ' Σεπτεμβρίου: twelve storeys of small square windows, and on the south-west a field of blue glass with a stepped edge. Its foot was not to be seen behind trees and houses. */
function roundTower(S, [b]) {
  const c = [1762.2, 551.4], r = 15.8, n = 22, floor = 4.9, top = 61, wall = 0xe6ebf0, q = (d = 0, k = n) => circle(...c, r + d, k);
  S.flood = 0.12;
  S.prism(b.rings[0], 0, 5.2, 0xd2cdc1, { pat: [OFFICE, 3.2, 4.4], from: 0.4, roof: 0xb7b2a6 });
  S.prism(q(), 0, top, wall, { pat: [OFFICE, (2 * PI * r) / n, floor], from: top - floor * 12 - 0.6, lit: 0.25, roof: 0xb4aca0 }), S.prism(q(0.12), top - 0.7, top, 0xdedcd5, { holes: [q(-0.5)] });
  S.prism(q(-2.2), top - 0.5, top + 2.3, 0xc9c8c2, { shape: 6, rh: 1.7, roof: 0xbdbcb6 });
  // the way from north, as seen from its middle: from where the glass begins to where it ends
  const glazed = (from, to, y0, y1) => { const k = Math.round((to - from) / 6), arc = (d) => Array.from({ length: k + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / k) * PI) / 180; return [c[0] + sin(a) * (r + d), c[1] - cos(a) * (r + d)]; }); S.prism([...arc(0.14), ...arc(-0.4).reverse()], y0, y1, 0x3f7fae, { pat: [GLASS, 1.45, floor / 3], from: y0, lit: 0.1 }); };
  glazed(196, 252, 11, top - 0.9), glazed(180, 196, top - floor * 1.6, top - 0.9), glazed(188, 196, top - floor * 4.6, top - floor * 2.6);
  for (const [x, h] of [[-1.5, 4.5], [2.2, 3.2]]) S.prism(circle(c[0] + x, c[1] + 1, 0.09, 4), top + 1.5, top + 2 + h, 0xc8c8c4);
}

/** Άγιοι Κύριλλος και Μεθόδιος on the sea avenue: pale brick, a golden dome on a drum of close windows, four small ones at the corners, one great arch over the three doors, and a bell tower that stands apart. The back was not to be seen. */
function kyrillos(S, [b, tower]) {
  const P = b.rings[0], c = [1012, 2298], W = S.face(P[12], P[11], c), m = W.L / 2, D = 22, brick = 0xe8c9a4, white = 0xf3ede0, gold = 0xe0ac3c, red = 0x9c5a44, wood = 0x4c2f24, dark = 0x2a2a2c, courses = { pat: [ROUGH, 0.44, 0.17] };
  S.flood = 0.4;
  S.settle(P, 0.5);
  S.prism(P, 0, 6.5, brick, courses), S.prism(W.quad(3.5, W.L - 3.5, -D, -0.6), 0, 9.6, brick, { ...courses, roof: 0xc9b79c });
  for (const u of [2.4, W.L - 2.4]) for (const v of [-2.4, 2.4 - D]) {
    S.prism(W.quad(u - 2.4, u + 2.4, v - 2.4, v + 2.4), 0, 9.7, brick, courses), S.prism(W.quad(u - 2.55, u + 2.55, v - 2.55, v + 2.55), 9.6, 9.95, white);
    dome(S, facing(W.at(u, v), 1.75, 8, W), 9.9, 2.1, 1.5, { wall: brick, trim: white, tiles: gold, side: 1.34, cross: 1.5, round: 16 });
  }
  // the arms of the cross under the dome, and in the west one the great arch
  S.prism(W.quad(m - 4.6, m + 4.6, -D, -0.5), 6.4, 12.3, brick, { shape: 4, rh: 4.6, dir: W.along(), roof: 0xb9a894 }), S.prism(W.quad(0.3, W.L - 0.3, -D / 2 - 4.6, -D / 2 + 4.6), 6.4, 12.3, brick, { shape: 4, rh: 4.6, dir: out(W), roof: 0xb9a894 });
  W.box(m - 3.3, m + 3.3, -0.6, -0.3, 8.7, 12, dark, { shape: 4, rh: 3.3, dir: W.along() }), hoop(W, m, 3.3, 1, -0.5, 0.15, 8.7, white, 14);
  for (const s of [-1.1, 1.1]) W.box(m + s - 0.12, m + s + 0.12, -0.3, -0.1, 8.7, 11.7, white);
  for (const k of [-1, 0, 1]) W.box(m + k * 2.5 - 1.02, m + k * 2.5 + 1.02, -0.5, 0.12, 5.7, 8.3, dark, { shape: 4, rh: 1, dir: W.along() }), hoop(W, m + k * 2.5, 1.02, 0.36, -0.4, 0.25, 7.3, white, 8);
  W.box(m - 4.1, m + 4.1, -0.4, 0.5, 4.7, 5.7, brick, courses), W.box(m - 4.3, m + 4.3, -0.4, 0.7, 4.5, 4.75, white);
  W.columns([m - 3.75, m - 1.3, m + 1.3, m + 3.75], 0.35, 0.2, 0, 4.5, white, 8);
  for (const [k, w] of [[-1, 1.7], [0, 2.1], [1, 1.7]]) light(W, m + k * 2.52, w, 0, 3.7, { frame: white, glass: gold, door: true }), W.box(m + k * 2.52 - w / 2, m + k * 2.52 + w / 2, 0, 0.14, 0, 2.7, wood);
  for (const u of [2.4, W.L - 2.4]) { hoop(W, u, 1.55, 0.28, 0, 0.12, 7.3, red, 10); for (const s of [-1, 1]) W.box(u + s * 1.69 - 0.14, u + s * 1.69 + 0.14, 0, 0.12, 4.6, 7.3, red); for (const [d, y] of [[-0.85, 7.4], [0, 8.1], [0.85, 7.4]]) light(W, u + d, 0.42, 5, y, { frame: null, bars: [1, 3] }); }
  // the drum: its windows stand so close that only their red jambs are between them
  const at = W.at(m, -D / 2), drum = circle(...at, 4.9, 20);
  S.prism(circle(...at, 5.3, 20), 9.5, 13.9, brick, courses);
  S.prism(drum, 13.8, 17.4, white, { pat: [ARCHED, 1.533, 3.6], from: 13.9 }), S.prism(circle(...at, 5.25, 20), 17.2, 17.6, white);
  S.prism(circle(...at, 5, 28), 17.5, 21.6, gold, { shape: 5, rh: 4.1 });
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI, d = [cos(a), sin(a)], way = (r, y, w) => [[-1, y], [1, y], [0, y - 0.4]].map(([s, h]) => [at[0] + d[0] * r - d[1] * w * s, h, at[1] + d[1] * r + d[0] * w * s]); S.skin([-1, -0.92, -0.75, -0.5, 0, 0.5, 0.75, 0.92, 1].map((q) => { const r = q * 5.03, y = 17.55 + 4.12 * Math.sqrt(Math.max(0, 1 - q * q)); return way(r, y, 0.07 + 0.05 * Math.abs(q)); }), 0xb07f22, { smooth: true }); }
  S.prism(circle(...at, 0.12, 5), 21.5, 24, gold), W.box(m - 0.75, m + 0.75, -D / 2 - 0.08, -D / 2 + 0.08, 22.8, 23, gold);
  // the bell tower
  const Q = tower.rings[0], G4 = S.faces(Q), stripes = { pat: [ROUGH, 0.5, 0.2] };
  S.settle(Q, 0.5);
  S.prism(Q, 0, 11.6, brick, stripes);
  for (const p of Q) { const [mx, mz] = [0, 1].map((k) => Q.reduce((s, q) => s + q[k], 0) / 4); S.prism([[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [p[0] + (mx - p[0]) * 0.36 * i, p[1] + (mz - p[1]) * 0.36 * j]), 11.5, 15.4, brick, stripes); }
  for (const F of G4) hoop(F, F.L / 2, F.L / 2 - 0.75, 0.4, -0.5, 0.04, 13.9, white, 8), light(F, F.L / 2, 1, 6.5, 10, { frame: red }), F.box(0, F.L, -0.6, 0.06, 15.2, 16, brick, stripes);
  S.prism(grow(Q, 0.25), 15.9, 16.2, white), S.prism(grow(Q, -0.8), 16.1, 16.5, brick);
  dome(S, facing([0, 1].map((k) => Q.reduce((s, q) => s + q[k], 0) / 4), 1.3, 8, G4[0]), 16.4, 1.1, 1.1, { wall: brick, trim: white, tiles: gold, side: 1, cross: 1.6, round: 14 });
}

/** The coach station: a low dome of bare concrete in the middle of a wide flat roof, which juts out over the bays on lattices of steel. Its height is measured from the roundabout, 50 to 100 m away. */
function ktel(S, [b]) {
  const P = b.rings[0], roof = 0x7f7d78, steel = 0x55534f, c = [-3250.5, -2463.5];
  S.flood = 0.1;
  S.settle(P, 0.5);
  S.prism(grow(P, -9), 0, 7.6, 0x5a564f, { pat: [OFFICE, 4.8, 3.8], from: 0.1, lit: 0.55 }), S.prism(grow(P, -8.8), 3.3, 4.1, 0xa9a59b), S.prism(P, 9.4, 10.1, 0x4f4c47, { roof });
  for (const F of S.around(P)) {
    if (F.L < 12) continue;
    F.box(0.2, F.L - 0.2, -0.35, -0.2, 7.7, 7.85, steel);
    const n = Math.round(F.L / 5.6), w = F.L / n;
    for (let k = 0; k < n; k++) F.beam(k * w, 7.8, (k + 0.5) * w, 9.4, 0.11, -0.32, -0.23, steel), F.beam((k + 0.5) * w, 9.4, (k + 1) * w, 7.8, 0.11, -0.32, -0.23, steel);
    // one pillar for every second field, back from the edge as the coaches need it
    for (let k = 1; k < n; k += 2) F.box(k * w - 0.3, k * w + 0.3, -7, -6.4, 0, 9.4, 0x9a968c), F.beam(k * w - 0.05, 7.8, k * w + 0.05, 7.8, 0.12, -6.4, -0.3, steel);
  }
  // a cap of a sphere of 30 m
  const R = 30, cut = 8.2, ring = (y, r) => Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * 2 * PI; return [c[0] + cos(a) * r, y, c[1] + sin(a) * r]; });
  S.skin([0, 0.14, 0.3, 0.47, 0.64, 0.82, 1].map((t) => { const a = (1 - t) * 1.2 + t * 0.2; return ring(cut + R * cos(a) - R * cos(1.2), R * sin(a)); }), 0x767065, { smooth: true, whole: true });
  const top = cut + R * (cos(0.2) - cos(1.2));
  S.prism(circle(...c, 6.4, 24), top - 0.2, top + 0.9, 0x5c5953), S.prism(circle(...c, 7, 24), top + 0.8, top + 1.15, 0x9b968c, { shape: 6, rh: 0.3 }), S.prism(circle(...c, 0.08, 4), top + 1, top + 4, steel);
}

/** The gate of the Fair on Εγνατία: a long dark wedge, nine metres at its south end, with a band for an advert, blue here; behind the wall of brown stone the exhibition halls under white shells. How the halls look from inside the grounds we did not see. */
function fair(S, [gate, box, halls]) {
  const P = gate.rings[0], c = [1317, 372], F = S.face(P[3], P[2], c), E = S.face(P[0], P[3], c), L = F.L, dark = 0x34332f, blue = 0x2457b8, high = (u) => 9.1 - (4.7 * u) / L;
  S.flood = 0.12;
  S.settle(P, 0.4);
  // the slab along the avenue, as one skin: its top falls all the way
  const wedge = (u0, u1, v0, v1, below, above, col, o = {}) => S.skin([u0, u1].map((u) => [[v0, below(u)], [v1, below(u)], [v1, above(u)], [v0, above(u)]].map(([v, y]) => { const [x, z] = F.at(u, v); return [x, y, z]; }).concat([(() => { const [x, z] = F.at(u, v0); return [x, below(u), z]; })()])), col, { whole: true, ...o });
  const foot = (u) => 3.9 - (0.7 * u) / L;
  wedge(0, L, -1.2, 0, foot, high, dark), wedge(1.6, L - 0.4, 0, 0.14, (u) => foot(u) + 0.25, (u) => high(u) - 0.3, blue, { flood: 0.7 });
  F.box(0, 1.5, -1.3, 0.2, 0, 9.15, dark);
  // openings, glass and doors under it
  const us = [1.5, 8, 14.5, 21, 29, 37, 45, 53, 61, L];
  for (const [k, u] of us.entries()) if (k) { const a = us[k - 1]; F.box(u - 0.5, Math.min(L, u + 0.1), -1.1, -0.05, 0, 3.8, dark); if (k === 1) continue; F.box(a + 0.1, u - 0.5, -0.8, -0.6, 0, 3.7, k === 2 ? 0x2f6f78 : 0x3a4146, { pat: [GLASS, 1.6, 3.6], lit: 0.6 }); }
  S.prism(F.quad(8, L, -6.5, -0.8), 0, 4.2, 0x8d897f, { roof: 0x9a968c });
  // the frame at the south end with the white wall in it
  E.box(0, 0.9, -0.6, 0.15, 0, 9, 0x8e8b84), E.box(E.L - 1.2, E.L, -0.6, 0.15, 0, 9, dark), E.box(0, E.L, -0.6, 0.15, 8.2, 9, 0x8e8b84), E.box(0.9, E.L - 1.2, -0.5, 0, 3.4, 8.2, 0xe9e7e0), E.box(0.9, E.L - 1.2, 0, 0.05, 7, 7.7, 0x2f3236, { pat: [GLASS, 1.8, 0.7] }), E.box(0, E.L, -0.5, 0.1, 3, 3.5, 0x8e8b84);
  // the halls
  const H = halls.rings[0], hc = [1385, 455], A = S.face(H[5], H[6], hc), n = 4, w = A.L / n, D = 24, cloth = 0xf3efe4;
  S.settle(H, 0.6);
  S.prism(H, 0, 2.8, 0xb5a993, { pat: [ROUGH, 0.7, 0.35], roof: 0xa9a496 });
  // each shell: an arch to the avenue that sinks towards its back, and lower again before the next
  for (let k = 0; k < n; k++) S.skin([[0.1, 0.9], [-0.18, 1], [-0.5, 1.04], [-0.82, 1], [-1.1, 0.9]].map(([v, h]) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, [x, z] = A.at((k + 0.04 + 0.92 * t) * w, v * D - 1.5 + (v > 0 ? -2.4 : 0)); return [x, 2.6 + 6.4 * h * sin(PI * t) ** 0.85, z]; })), cloth, { smooth: true, whole: true });
  for (let k = 0; k < n; k++) A.box((k + 0.2) * w, (k + 0.8) * w, -1.4, -1.1, 3.3, 6.4, 0x9c9a92, { shape: 4, rh: 2.6, dir: A.along(), pat: [GLASS, 2, 3], lit: 0.3 });
  const Q = box.rings[0];
  S.settle(Q, 0.5), S.prism(Q, 0, 2.4, 0x9a8064, { pat: [ROUGH, 0.6, 0.3] });
}

/** The shop halls of the Fair on Αγγελάκη: one low row of two storeys along the lawn. North of the passage grey and dark steel, south of it the long white hall with roller shutters. The signs stay empty: whose shop it is changes. */
function shops(S, H) {
  const c = [1088, 420], white = 0xefede6, grey = 0xb3afa8, steel = 0x4c4b49, shutter = { pat: [SLABS, 40, 0.14] };
  S.flood = 0.15;
  const [north, , ...south] = H.map((h) => h.rings[0]);
  S.settle(north, 0.5);
  for (const r of H.slice(0, 2)) S.prism(r.rings[0], 0, 7.2, grey, { roof: 0xa7a39a });
  const F = S.face(north[0], north[3], c), n = 9, w = F.L / n;
  for (let k = 0; k < n; k++) {
    const a = k * w, z = a + w, kind = k < 3 ? 'w' : k < 6 ? 'g' : 's';
    F.box(a, a + 0.45, -0.1, 0.35, 0, 7.6, kind === 's' ? steel : kind === 'w' ? white : 0xc6c2ba);
    F.box(a + 0.45, z, 0, 0.25, 6.6, 7.6, kind === 's' ? steel : kind === 'w' ? white : 0xc6c2ba);
    F.box(a + 0.45, z, 0, 0.06, 0.2, 3.1, 0x3b4348, { pat: [GLASS, 1.3, 2.9], lit: 0.85 });
    if (kind === 's') F.box(a + 0.45, z, 0, 0.12, 3.1, 6.6, 0x8f8b85), k % 2 === 0 && F.box(a + 1.2, z - 1.2, 0.12, 0.3, 3.7, 4.3, 0x3c5fae, { flood: 0.9 }), F.fins(a + 0.45, z, 4, 0.16, 0, 0.3, 0, 3.1, 0xe4e1da);
    else F.box(a + 0.45, z, 0, 0.06, 4.7, 6.4, 0x4a5358, { pat: [GLASS, 1.4, 1.7], lit: 0.3 }), F.box(a + 0.45, z, 0, 0.6, 3.1, 4.1, kind === 'w' ? white : 0xe9e6e0), kind === 'g' && F.slabs(a + 0.45, z, [3.4, 3.85], 0.14, 0.6, 0.63, 0xb8322c);
  }
  // the white hall steps down with the street
  for (const r of south) {
    S.settle(r, 0.5);
    S.prism(r, 0, 6.4, white, { roof: 0xc4c1b8 });
    const K = S.face(r[1], r[0], c).n[0] < -0.8 ? S.face(r[1], r[0], [r[0][0] + 5, r[0][1]]) : S.around(r).reduce((a, b) => (b.n[0] < a.n[0] ? b : a)), m = Math.round(K.L / 6), q = K.L / m;
    K.box(0, K.L, -0.3, 0.3, 6.2, 7.9, white), K.box(0, K.L, 0, 0.07, 4.4, 6.2, 0x6a665e, { pat: [LOUVRE, 1.5, 0.16] }), K.box(0, K.L, 0, 1.5, 3.3, 4.3, white);
    for (let k = 0; k < m; k++) K.box(k * q + 0.35, (k + 1) * q - 0.35, 0, 0.08, 0.25, 3.2, 0x9c9488, shutter);
    K.fins(0.3, K.L - 0.3, m, 0.6, 0, 0.2, 0.2, 6.2, 0xd9d6cd);
  }
}

/** The two slabs of flats on Λαγκαδά, on one long flat roof that stands on pillars. The third, west of them, keeps the house that the map has. */
function slabs(S, [b]) {
  const P = b.rings[0], c = [-492, -1658], E = S.face(P[1], P[2], c), wall = 0xdfd6c0, edge = 0x9d9569, floor = 2.95, n = 12, base = 6.4;
  S.flood = 0.05;
  S.settle(P, 0.4);
  S.prism(P, base - 1.2, base, edge, { roof: 0xa59f90 }), S.prism(grow(P, -5), 0, base - 1.1, 0x4b4843, { pat: [GLASS, 3, 5], lit: 0.12 });
  for (const F of S.around(P)) { const k = Math.round(F.L / 5.1); for (let i = 0; i <= k; i++) { const u = 0.35 + ((F.L - 0.7) * i) / k; F.box(u - 0.35, u + 0.35, -0.8, -0.1, -1, base - 1.1, 0xd6cdb8); } }
  for (const mid of [18.6, 57.6]) {
    // along the avenue the balconies, at the ends blank walls with a strip of windows in the middle
    const w = 9.4, q = E.quad(mid - w, mid + w, -21, -1.4), top = base + n * floor + 1.1;
    S.prism(q, base - 0.1, top, wall, { roof: 0xb4ae9e }), S.prism(E.quad(mid - 3, mid + 3, -14, -8), top, top + 2.6, wall);
    for (const [v, s] of [[-1.4, 1], [-21, -1]]) for (let k = 0; k < n; k++) {
      const y = base + k * floor, o = [v, v + s * 1.4].sort((a, b) => a - b), rim = [v + s * 1.3, v + s * 1.4].sort((a, b) => a - b), glass = [v, v + s * 0.05].sort((a, b) => a - b);
      E.box(mid - w, mid + w, ...glass, y + 0.1, y + 2.5, 0xb5ac98, { pat: [OFFICE, 2.35, 2.8], from: y - 0.2, lit: 0.45 });
      E.box(mid - w, mid + w, ...o, y - 0.16, y + 0.12, edge), E.box(mid - w, mid + w, ...rim, y + 0.12, y + 1, [0xbdb8ab, 0x8d8c86, 0xa7a294, 0x77787a][(k * 5 + (mid > 30 ? 2 : 0)) % 4]);
      E.fins(mid - w, mid + w, 2, 0.16, ...o, y, y + floor, wall);
      // awnings, some let down
      for (let i = 0; i < 4; i++) if ((k * 7 + i * 5 + (s > 0 ? 0 : 3) + (mid > 30 ? 1 : 0)) % 4 === 0) { const a = mid - w + 0.3 + i * 4.7, p = [v + s * 1.32, v + s * 1.46].sort((a, b) => a - b); E.box(a, a + 4.2, ...p, y + 1.2, y + 2.7, [0xb9b2a0, 0x9fa79a, 0xc3a98a][(k + i) % 3]); }
    }
    E.box(mid - w - 0.05, mid + w + 0.05, -1.45, 0.05, top - 1.1, top, edge), E.box(mid - w - 0.05, mid + w + 0.05, -22.45, -20.95, top - 1.1, top, edge);
    for (const N of S.faces(q)) if (Math.abs(N.n[1]) > 0.7) {
      for (let k = 1; k <= n; k++) N.box(0, N.L, 0, 0.06, base + k * floor - 0.16, base + k * floor + 0.1, edge);
      N.box(N.L / 2 - 1.1, N.L / 2 + 1.1, 0, 0.05, base + 0.4, top - 1.2, 0x9aa19f, { pat: [GLASS, 1.1, floor], from: base + 0.4, lit: 0.3 });
      for (const u of [-3.6, 3.1]) N.box(N.L / 2 + u - 0.35, N.L / 2 + u + 0.35, 0, 0.05, base + 1.2, top - 2.4, wall, { pat: [PUNCHED, 0.7, floor], from: base + 0.4, lit: 0.2 });
    }
  }
}

/** ΑΧΕΠΑ over Αγίου Δημητρίου: the long white block, at its north end a newer wing in grey with bands of glass and a stair tower clad in stone, and along the pavement what everybody knows it by, the brown wall of open concrete squares. The blocks behind stand as the map has them, their height is a guess. */
function ahepa(S, [b]) {
  const P = b.rings[0], c = [1764, 320], white = 0xf1efe9, grey = 0x8b8e90, stone = 0xc9bda9, brown = 0x63544b, top = 33;
  S.flood = 0.08;
  S.settle(P, 0.1);
  const E = S.face(P[1], P[5], c), floor = 3.45, long = [P[1], P[4], P[5], P[13], P[14], P[15], [1754.2, 292]];
  S.prism(long, 0, top, white, { roof: 0xc8c5bc });
  S.prism([P[2], P[3], P[4]], 0, 8.5, 0xded9ce, { pat: [OFFICE, 3, 3.6], from: 3 }), S.prism([P[5], P[6], P[7], P[8], P[9], P[10], P[11], P[12]], 0, 17, white, { pat: [OFFICE, 3.3, 3.45], from: 3.4 });
  for (const F of S.around(long)) if (F.L > 10) F.box(0.9, F.L - 0.9, 0, 0.05, 5, 5 + 7 * floor, white, { pat: [OFFICE, 2.9, floor], from: 5, lit: 0.45 });
  // the machines on the wall, as they come
  for (let k = 0; k < 7; k++) for (let i = 0; i < 17; i++) if ((k * 11 + i * 7) % 5 < 1) E.box(1.9 + i * 2.9, 2.7 + i * 2.9, 0.05, 0.38, 5.1 + k * floor, 5.65 + k * floor, 0xdcdad4);
  // the grey wing before the north end, and the stairs
  const N = S.face(P[0], P[1], c), q = [P[0], P[1], [1754.2, 292], P[16]];
  S.prism(q, 0, 28.5, grey);
  for (let k = 0; k < 7; k++) N.box(4.3, N.L, 0, 0.08, 5.2 + k * 3.4, 6.9 + k * 3.4, 0x4d565c, { pat: [GLASS, 1.25, 1.7], from: 5.2 + k * 3.4, lit: 0.5 });
  const T = N.quad(-0.3, 4.2, -9, 0.6);
  S.prism(T, 0, 35.5, stone, { pat: [SLABS, 1.3, 0.34] });
  for (const F of S.faces(T)) F.slabs(0, F.L, [9.6, 13.6, 17.6, 21.6, 25.6, 29.6, 33.6], 0.12, 0, 0.03, 0x6d665c);
  // the lattice wall: bars before a dark ground, and in every few openings a smaller square set forward
  const A = [1780.2, 279], B = [1794.2, 319.6], W = S.face(A, B, c), n = 12, w = W.L / n, rows = 6, y = 0.45, cell = 0.55, h = rows * cell, m = 6;
  for (let k = 0; k < n; k++) {
    // each piece stands on its own ground: the street climbs
    const u = k * w; S.settle([W.at(u + w / 2, 0)], 0.5);
    W.box(u, u + w, -0.42, -0.3, -0.6, y + h, 0x2f2622), W.box(u, u + w, -0.4, 0.06, -0.6, y, 0x8a837a), W.box(u, u + w, -0.4, 0.06, y + h, y + h + 0.16, brown);
    for (let r = 0; r <= rows; r++) W.box(u, u + w, -0.3, 0, y + r * cell - 0.045, y + r * cell + 0.045, brown);
    for (let i = 0; i < m; i++) { const o = u + ((i + 0.5) * w) / m; W.box(o - 0.045, o + 0.045, -0.3, -0.005, y, y + h, brown); for (let r = 0; r < rows; r++) if ((r * 2 + i + k * 3) % 5 === 0) W.box(o + 0.14, o + 0.46, -0.2, 0.05, y + r * cell + 0.12, y + r * cell + 0.43, 0x9a8272); }
  }
  S.block(W.quad(0, W.L, -0.4, 0), true);
}

/** Θεαγένειο: a wing with balconies on its north side and blind walls to the street, a stair tower with the name down its edge, the high ward block behind, and at the pavement a low house painted all over in blue, white and black. The mural is only like it, not a copy. */
function theageneio(S, [b, low, porch]) {
  const P = b.rings[0], cream = 0xe9e1d0, band = 0xd6cebe, glass = 0x8a8478, floor = 3.7, orange = 0xc9774a;
  S.flood = 0.08;
  S.settle(P, 0.4);
  // whatever nobody saw from the street stands as the map has it
  S.prism([P[0], P[1], P[2], P[3], P[4]], 0, 15, cream, { pat: [OFFICE, 3.2, floor], from: 0.6 });
  S.prism([P[4], ...P.slice(5, 22), P[22]], 0, 30.5, cream), S.prism([P[33], P[0], P[4], P[22], P[24], P[25], P[27], P[32]], 0, 31, cream);
  const M = S.face(P[22], P[21], [1650, 1650]), A = S.face(P[33], P[0], [1640, 1650]);
  // the ward block: piers, rows of windows, and two storeys of balconies round the top
  M.box(0.4, M.L, 0, 0.05, 1, 1 + 7 * floor, 0xcabfa9, { pat: [OFFICE, 2.6, floor], from: 1, lit: 0.5 }), M.fins(0.4, M.L, 5, 0.6, 0, 0.7, 0, 26.6, cream);
  for (const y of [26.6, 30.2]) M.box(-0.2, M.L + 0.4, -1, 1.9, y, y + 0.35, band), M.slabs(-0.2, M.L + 0.4, [y + 0.75, y + 1.15], 0.07, 1.8, 1.87, 0xe9e6de), M.box(0.4, M.L, 0, 0.06, y + 0.4, y + 3, glass, { pat: [GLASS, 1.6, 2.6] });
  M.box(-0.2, M.L + 0.4, -6, 1.9, 33.6, 34, band);
  // the wing: balconies from the fourth floor up
  A.box(0.4, A.L - 0.4, 0, 0.05, 0.8, 0.8 + 8 * floor, 0xcabfa9, { pat: [OFFICE, 2.8, floor], from: 0.8, lit: 0.5 });
  for (let k = 4; k < 9; k++) A.box(-0.2, A.L - 1, 0, 1.7, k * floor - 0.2, k * floor + 0.1, band), A.box(-0.2, A.L - 1, 1.62, 1.7, k * floor + 0.1, k * floor + 1.05, 0xefeae0);
  S.prism([P[33], P[0], P[4], P[22], P[24], P[25], P[27], P[32]], 31, 31.9, band);
  // the stair tower on the street, with the name down its corner in white on dark squares
  const T = S.face(P[30], P[29], [1625, 1655]), Q = [P[31], P[30], T.at(0, -1.6), T.at(T.L, -1.6), P[28], P[27], P[32]];
  S.prism(Q, 0, 32.5, cream), S.prism(T.quad(1, T.L - 1, -7, -2.2), 32.4, 35, cream);
  for (const K of S.around(Q)) if (K.n[0] < -0.5 && K.n[1] < 0.2 && K.L > 1.4) K.box(0.4, K.L - 0.3, 0, 0.05, 8, 31, 0xb9b2a2, { pat: [GLASS, 1, floor], from: 8, lit: 0.3 });
  for (const [k, l] of [...'ΘΕΑΓΕΝΕΙΟ'].entries()) T.box(0.1, 1.5, -1.5, -0.2, 27.4 - k * 1.75, 29 - k * 1.75, 0x23262f), T.sign(l, 0.8, -0.18, 28.2 - k * 1.75, 1.2, 0xf4f4f0, { glow: true });
  const pier = S.around(P).find((f) => Math.hypot(f.at(0, 0)[0] - P[24][0], f.at(0, 0)[1] - P[24][1]) < 0.1 || Math.hypot(f.at(f.L, 0)[0] - P[24][0], f.at(f.L, 0)[1] - P[24][1]) < 0.1);
  if (pier) { const [x, z] = P[24], s = [[x - 1.3, z - 1], [x + 1.6, z - 0.6], [x + 1.3, z + 1.2], [x - 1.5, z + 0.8]]; S.prism(s, 0, 32, 0xc2bdb4), S.prism(grow(s, 0.5), 32, 37, cream); for (const y of [10, 18, 26]) S.prism(grow(s, 0.05), y, y + 3.6, orange); }
  for (let k = 3; k < 8; k++) S.prism([P[24], P[25], P[26], P[27], P[28], [1624.4, 1660]], k * floor + 0.4, k * floor + 1.5, band);
  // the painted house
  S.settle(low.rings[0], 0.5);
  const R = low.rings[0], street = [P[31], P[29], R[3], R[2]], W = S.face(P[31], R[2], [1640, 1660]);
  S.prism(R, 0, 7.4, 0xdfe3e4, { roof: 0xb5b2aa }), S.prism([P[29], R[3], R[0], P[24], P[28]], 0, 7.4, 0xdfe3e4, { roof: 0xb5b2aa }), S.prism(W.quad(0, W.L, -2.4, 0), 0, 7.4, 0xe6e8e8, { roof: 0xb5b2aa }), W.box(0, W.L, -0.2, 0.12, 7.2, 7.7, 0xeff0ee);
  mural(W, 0, W.L, 0.3, 5.2, [0x9fd0dd, 0x6ea9d6, 0xd9d6e6, 0xf2f4f3, 0x8fc7c4, 0xb9b4d2]);
  for (let u = 2; u < W.L - 3; u += 6.2) W.box(u, u + 2.6, 0, 0.1, 5.3, 6.8, 0x4b5052, { pat: [GLASS, 1.3, 1.5] }), W.box(u - 0.15, u + 2.75, 0, 0.14, 5.15, 5.3, 0xeff0ee);
  const [g] = [porch.rings[0]]; S.settle(g, 0.5), S.prism(g, 0, 7.2, cream, { pat: [OFFICE, 2.6, 3.5], from: 0.4 });
}
/** A wall painted in many small fields with black lines between them: four-cornered, none like the next, always the same ones. */
function mural(W, u0, u1, y0, y1, colours, step = 0.95, v = 0.04) {
  const cols = Math.round((u1 - u0) / step), rows = Math.round((y1 - y0) / step), dice = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const at = (i, j) => [u0 + ((u1 - u0) * (i + (i > 0 && i < cols ? dice(i, j, 1) * 0.7 - 0.35 : 0))) / cols, y0 + ((y1 - y0) * (j + (j > 0 && j < rows ? dice(i, j, 2) * 0.7 - 0.35 : 0))) / rows];
  W.box(u0, u1, 0, v - 0.02, y0, y1, 0x20242a);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], m = [0, 1].map((k) => q.reduce((s, a) => s + a[k], 0) / 4), [a, b, c, d] = q.map((o) => o.map((v, k) => v + (m[k] - v) * 0.11)); field(W, v, [a, b], [c, d], colours[Math.floor(dice(i, j, 3) * colours.length)]); }
}

/** Ιπποκράτειο on Καραμανλή: pale yellow blocks with bands of white windows, screens of small concrete squares over the north one, a canopy at the entrance, and on the end wall of the south one a painting of the sun over green and blue. The painting is only like it. */
function ippokrateio(S, [mid, north, south]) {
  const M = mid.rings[0], N = north.rings[0], Z = south.rings[0], cream = 0xeee6c6, white = 0xf4f1e8, glass = 0x5d686e, floor = 3.35;
  S.flood = 0.08;
  const rows = (F, u0, u1, n, v = 0) => { for (let k = 0; k < n; k++) { const y = 1.1 + k * floor, m = Math.max(1, Math.round((u1 - u0) / 7.4)), w = (u1 - u0) / m; for (let i = 0; i < m; i++) F.box(u0 + i * w + 0.2, u0 + (i + 1) * w - 0.2, v, v + 0.06, y, y + 1.75, glass, { pat: [GLASS, 1.12, 1.75], from: y, lit: 0.18 }); } };
  // north: rows of windows below, three bands of screens above
  S.settle(N, 0.5), S.prism(N, 0, 24.2, cream, { roof: 0xc4bda9 });
  for (const F of S.around(N)) if (F.L > 20) { rows(F, 0.8, F.L - 0.8, 3); for (const y of [11.4, 15.3, 19.2]) F.box(0.7, F.L - 0.7, 0, 0.12, y, y + 3, 0xcfcabb, { pat: [PUNCHED, 0.5, 0.5], from: y, lit: 0 }); F.box(0, F.L, 0, 0.08, 22.5, 24.2, white); }
  // the middle: three parts of different height before the same wall
  S.settle(M, 0.5), S.prism(M, 0, 6 * floor + 0.6, cream, { roof: 0xc4bda9 });
  const F = S.face(M[0], M[1], [1866, 2096]), W = S.face(M[8], M[9], [1825, 2112]), V = S.face(M[5], M[7], [1825, 2105]);
  F.box(0, 3.6, 0, 0.04, 0, 6 * floor, 0xdccb9c), rows(F, 0.4, 3.4, 6, 0.04);
  F.box(3.6, 14.6, 0, 0.9, 0, 6 * floor + 1.2, cream), rows(F, 4, 14.2, 6, 0.9);
  F.box(14.6, 23.4, -8, 0.6, 0, 7 * floor + 1.2, cream), rows(F, 15, 23, 7, 0.6), F.box(14.2, 24, 0, 3.2, 3.5, 3.85, white), F.columns([14.8, 23.4], 2.8, 0.14, 0, 3.5, white, 6), S.block(F.quad(14.6, 23.6, 0, 3));
  for (const y of [5, 6]) F.box(14.8, 23.2, 0.6, 1.5, y * floor + 0.6 - 0.2, y * floor + 0.75, white);
  F.box(23.4, F.L, 0, 0.9, 0, 6 * floor + 1.2, cream), rows(F, 23.8, F.L - 0.4, 6, 0.9);
  rows(W, 1, W.L - 1, 6), rows(V, 1, V.L - 1, 6);
  // the south one and its painting
  S.settle(Z, 0.5), S.prism(Z, 0, 21.6, cream, { roof: 0xc4bda9 });
  for (const K of S.around(Z)) if (K.L > 20) rows(K, 1, K.L - 1, 6);
  const E = S.face(Z[0], Z[1], [1865, 2124]), L = E.L;
  const paint = (pts, col, v = 0.12) => field(E, v, [pts[0], pts[1]], [pts[3] ?? pts[2], pts[2]], col);
  E.box(0, L, -0.2, 0.08, 0, 21.8, white);
  mural(E, 3.2, L - 4.4, 3, 21.2, [white, white, 0x33383c, 0xa9aeb2, white], 1.4, 0.11), paint([[0, 3], [3.6, 3], [3, 21.8], [0, 21.8]], 0x8c9298), paint([[3.4, 1.2], [L - 4, 2], [L - 4.6, 6], [3, 4.6]], 0xe07a35, 0.13);
  paint([[L - 5.6, 0.4], [L, 0.4], [L, 9], [L - 4.4, 7.5]], 0x2f8f4a), paint([[L - 4, 1.6], [L - 1, 1.2], [L - 0.6, 5.6], [L - 3.4, 5]], 0x7a5a48, 0.14), paint([[L - 4.6, 15.5], [L - 2, 14], [L - 1.6, 21.8], [L - 4.4, 21.8]], 0x2f8f4a), paint([[L - 2, 13.8], [L, 13.6], [L, 21.8], [L - 1.6, 21.8]], 0xe8782e), paint([[L - 5, 8], [L, 9.2], [L, 13.4], [L - 5, 14.6]], 0x4f9fd0, 0.11);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI, d = 0.14; paint([[L - 2.7 + cos(a - d) * 1.5, 11.6 + sin(a - d) * 1.5], [L - 2.7 + cos(a + d) * 1.5, 11.6 + sin(a + d) * 1.5], [L - 2.7 + cos(a) * 2.5, 11.6 + sin(a) * 2.5]], 0xf08a2c, 0.15); }
  disc(E, L - 2.7, 11.6, 2.9, 2.9, 0.1, 0.17, 0xf7cf2f);
}

/** The new building of the university over the lawn on Εγνατία: a dark glass floor, and on it a wide box behind upright fins, with a thick edge. Its two far sides were not to be seen and are made like the near ones. */
function university(S, [b]) {
  const P = b.rings[0], c = [1459.6, 320.4], fin = 0xcfd4d6, edge = 0x737c82;
  S.flood = 0.12;
  S.settle(P, 0.45);
  S.prism(grow(P, 0.8), 0, 1.2, 0xa9a89f, { roof: 0xb9b6ab }), S.prism(grow(P, -2.6), 1.1, 7.6, 0x2c343a, { pat: [OFFICE, 2.6, 6.4], from: 1.2, lit: 0.5 });
  S.prism(P, 7.5, 14.6, 0x333d44, { pat: [OFFICE, 3.1, 3.5], from: 7.6, lit: 0.35 }), S.prism(grow(P, 0.55), 7.1, 7.9, edge), S.prism(grow(P, 0.55), 13.4, 15.2, edge, { roof: 0x9ba0a2 });
  // the fins lean a little, the more the nearer to a corner
  for (const F of S.faces(P)) { const n = Math.round(F.L / 1.55); for (let k = 0; k <= n; k++) { const t = (k / n) * 2 - 1, u = 0.2 + ((F.L - 0.4) * k) / n, lean = 0.5 * t ** 3; F.beam(u, 7.8, u - lean, 13.5, 0.4, 0, 0.5, fin); } }
}

/** As in ../more.mjs: name, a place near it, the outlines it replaces (the first is the main one), recipe, from how far a road has it in sight. The numbers of the houses are those that the pieces keep. */
export const MORE = [
  ['Υπαπαντή', [949, 94], ['w1136', 'w19542'], ypapanti, 500],
  ['Ιστός σημάτων λιμανιού', [-286, -121.7], [], mast, 1500],
  ['Μνημείο Ολοκαυτώματος', [-232.3, -114.7], [], memorial, 300],
  ['Κυκλικός πύργος ΑΠΘ', [1762, 552], ['w21022'], roundTower, 2200],
  ['Άγιοι Κύριλλος και Μεθόδιος', [1012, 2298], ['w20908', 'w2747'], kyrillos, 900],
  ['ΚΤΕΛ Μακεδονία', [-3250, -2455], ['w23514'], ktel, 1500],
  ['Πύλη ΔΕΘ Εγνατίας', [1345, 410], ['w30327', 'w6230', 'w30941'], fair, 600],
  ['Καταστήματα ΔΕΘ Αγγελάκη', [1082, 460], ['w26932', 'w30321', 'w22858', 'w26926', 'w22859'], shops, 500],
  ['Πολυκατοικίες Λαγκαδά', [-492, -1658], ['w19569'], slabs, 2200],
  ['ΑΧΕΠΑ', [1770, 318], ['w15492'], ahepa, 1200],
  ['Θεαγένειο', [1635, 1655], ['w4375', 'w24970', 'w24969'], theageneio, 1000],
  ['Ιπποκράτειο', [1860, 2100], ['w10891', 'w10890', 'w10892'], ippokrateio, 900],
  ['Νέο κτίριο ΑΠΘ', [1460, 320], ['w6636'], university, 700],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = (f) => new URL(`../../${f}`, import.meta.url), { list, gone, skyline } = build(fileURLToPath(at('public/thessaloniki/map')), MORE, []);
  fs.writeFileSync(at('src/cities/thessaloniki/more.json'), JSON.stringify(list.map((l) => ({ ...l, parts: l.parts.map((p) => p.with(8, p[8].map(G.toSteps))) }))));
  fs.writeFileSync(at('src/cities/thessaloniki/gone.js'), `// Written by tools/cities/thessaloniki-more.mjs: the houses that famous buildings stand in for, by piece of the map: [number, height of the new one].\nexport const GONE = ${JSON.stringify(gone)};\n// and their boxes in far.bin\nexport const FAR = ${JSON.stringify(skyline)};\n`);
  for (const l of list) console.log(l.name, l.parts.length, 'parts', JSON.stringify(l.parts).length >> 10, 'kB');
}
