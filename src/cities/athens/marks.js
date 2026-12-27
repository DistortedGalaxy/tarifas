// The free-standing things by which one knows a place in Athens. One of the `sites` (ground.js): they stand among the props of the piece of the map they are in, so they cost no draw call.
// Places are those of OpenStreetMap in world metres, headings as everywhere: 0 looks east, a quarter turn south. Shapes and sizes are from photographs and descriptions.
import { CHUNK, rnd, X0, Z0 } from '../../../tools/geo.mjs';
import { here } from '../../world/grounds.js';

const Q = 1 / 50, KERB = 0.14, PLAIN = 0, GLASS = 8, LIT = 14;
const MARBLE = 0xe9e5da;

/** [what, x, z, where it looks] */
export const MARKS = [
  ['runner', 1281.2, -126, 2.37],
];

/** Lays faces in the frame of one mark: u is forward, v to its right, w up from the ground, in metres. */
function frame(P, x, y, z, h) {
  const f = [Math.cos(h), Math.sin(h)], r = [-f[1], f[0]];
  const at = ([u, v, w]) => [x + f[0] * u + r[0] * v, y + w, z + f[1] * u + r[1] * v];
  /** Four corners in turn. out: roughly where the face looks; it says which way round they go. */
  const face = (four, out, col, layer = PLAIN) => {
    const p = four.map(at), [a, b] = [[0, 2], [1, 3]].map(([i, j]) => p[i].map((_, k) => p[j][k] - p[i][k])), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
    if (l < 1e-6) return;
    const to = [f[0] * out[0] + r[0] * out[1], out[2], f[1] * out[0] + r[1] * out[1]], s = Math.sign(n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) || 1;
    P.quad(...(s < 0 ? [p[3], p[2], p[1], p[0]] : p), n.map((v) => (v * s) / l), layer, col);
  };
  /** A block that may grow narrower: half as deep and wide below, the same above, from w to w. */
  const block = ([u, v], [a, b], [c, d], w0, w1, col, layer) => {
    const low = [[a, b], [a, -b], [-a, -b], [-a, b]].map(([p, q]) => [u + p, v + q, w0]), high = [[c, d], [c, -d], [-c, -d], [-c, d]].map(([p, q]) => [u + p, v + q, w1]);
    [[1, 0, 0], [0, -1, 0], [-1, 0, 0], [0, 1, 0]].forEach((n, k) => face([low[k], low[(k + 1) % 4], high[(k + 1) % 4], high[k]], n, col, layer));
    face(high, [0, 0, 1], col, layer);
  };
  return { at, face, block };
}

// ---------------------------------------------------------------- the runner
/** «Δρομέας» of Kostas Varotsos: panes of glass laid flat one above the other. Each part of him is rows from above downwards: [height, his back there, his front, half as wide], and how far to the right it is. */
const RUNNER = [
  [0, [8.6, 0.85, 1.7, 0.25], [8.1, 0.5, 2, 0.5], [7.6, 0.6, 1.75, 0.42], [7.45, -0.8, 2.45, 1], [6.9, -1, 2.45, 1.15], [5.9, -1, 2.15, 0.95], [5.2, -1.3, 2, 0.85], [4.5, -1.2, 1.7, 0.72], [4, -0.8, 1.5, 0.62], [3.4, -0.95, 1.6, 0.85]],
  [0.95, [7.3, -2.2, 0.2, 0.25], [7, -3.4, 0.2, 0.34], [6.6, -3.2, 0.2, 0.34], [6.2, -1.9, 0.2, 0.25]],
  [-0.95, [6.6, -1.2, 0.4, 0.25], [6, -1.8, 0.4, 0.32], [5.2, -2, 0.2, 0.32], [4.8, -1.3, 0, 0.22]],
  [0.45, [3.4, -0.6, 1.65, 0.5], [2.8, -0.5, 1.8, 0.5], [2, -0.5, 1.35, 0.42], [1.5, -0.4, 1, 0.36], [0.6, -0.75, 0.5, 0.32], [0, -0.9, 0.55, 0.36]],
  [-0.45, [3.4, -0.95, 1.1, 0.5], [2.6, -1.5, 0.4, 0.46], [1.6, -1.9, -0.3, 0.38], [0.6, -2.6, -1.2, 0.32], [0, -2.9, -1.4, 0.36]],
];
const PANES = [0xd6f2e6, 0xb9dccd, 0xe6fbf2, 0xa9cfc4], GLOW = [0x5d86a0, 0x5a8f86]; // GLOW: a lamp shines warm and four times as bright as its colour, so these come out bluish below and greenish above
function runner(F, fine) {
  F.block([0, 0], [4.05, 2.2], [4.05, 2.2], -0.6, 0.6, MARBLE);
  const step = fine ? 0.165 : 0.3, thick = step * 0.62;
  RUNNER.forEach(([v, ...rows], part) => {
    for (let w = rows.at(-1)[0], k = 0; w < rows[0][0]; w += step, k++) {
      const i = Math.max(1, rows.findIndex((r) => r[0] <= w)), [hi, lo] = [rows[i - 1], rows[i]], t = (w - lo[0]) / (hi[0] - lo[0]), [b, f, half] = [1, 2, 3].map((e) => lo[e] + (hi[e] - lo[e]) * t);
      const r = (n) => rnd(k * 7 + part * 131, 17, n), tail = b - 0.75 * r(1) ** 2, front = f + 0.16 * (r(2) - 0.5), mid = b + (f - b) * (0.3 + 0.3 * r(3)), low = 0.6 + w, top = low + thick;
      const ring = [[front, v + half * 0.45], [front, v - half * 0.45], [mid, v - half * (0.9 + 0.2 * r(4))], [tail, v + half * (r(5) - 0.5)], [mid, v + half * (0.9 + 0.2 * r(6))]];
      const lamp = k % 4 === part % 4, col = lamp ? GLOW[w > 4 ? 1 : 0] : PANES[Math.floor(r(7) * PANES.length)], layer = lamp ? LIT : GLASS;
      ring.forEach((p, e) => { const q = ring[(e + 1) % 5]; F.face([[...p, low], [...q, low], [...q, top], [...p, top]], [(p[0] + q[0]) / 2 - mid, (p[1] + q[1]) / 2 - v, 0], col, layer); });
      // one looks up at most of him
      const y = w < 1 ? top : low, up = [0, 0, w < 1 ? 1 : -1];
      F.face([ring[0], ring[1], ring[2], ring[4]].map((p) => [...p, y]), up, col, layer), F.face([ring[2], ring[3], ring[3], ring[4]].map((p) => [...p, y]), up, col, layer);
    }
  });
  return [[3.4, 2.6, 1.2, 4.5, 2.6, 3.6, 4.2], [-3.2, -2.6, 1.2, 4.5, 2.6, 3.6, 4.2], [0, 0, 5, 4.5, 2.4, 3.8, 3.4]];
}

// ---------------------------------------------------------------- all of them
/** make(F, fine) builds it and says what light it throws: [u, v, w, how far, r, g, b]. foot: what stops a cab, half as long and wide, and where its middle is. clear: no tree stands so near, in metres. */
export const SORTS = {
  runner: { make: runner, foot: [[4.05, 2.2]], clear: 9 },
};

const inPiece = (i, j) => MARKS.filter(([, x, z]) => here(x, z, X0 + i * CHUNK, Z0 + j * CHUNK));
/** The corners of each foot of a mark. */
export const feet = ([who, x, z, h]) => SORTS[who].foot.map(([a, b, u = 0, v = 0]) => {
  const c = Math.cos(h), s = Math.sin(h);
  return [[a, b], [a, -b], [-a, -b], [-a, b]].map(([p, q]) => [x + c * (u + p) - s * (v + q), z + s * (u + p) + c * (v + q)]);
});

export function walls(i, j) {
  return inPiece(i, j).flatMap(feet).flatMap((r) => r.map((a, k) => [...a, ...r[(k + 1) % 4]]));
}

/** The map has trees, bins and lamps where they stand, or right before them. */
export function tend(c, i, j) {
  const ox = X0 + i * CHUNK, oz = Z0 + j * CHUNK, own = inPiece(i, j);
  if (!own.length) return;
  for (const k of ['trees', 'stuff', 'lamps']) {
    const S = c.s[k], out = [];
    if (!S) continue;
    for (let q = 0; q < S.length; q += 4) if (!own.some(([who, x, z]) => Math.hypot(ox + S[q] * Q - x, oz + S[q + 1] * Q - z) < SORTS[who].clear)) out.push(...S.slice(q, q + 4));
    c.s[k] = S.constructor.from(out);
  }
}

export function build(P, i, j, H, fine) {
  const ox = X0 + i * CHUNK, oz = Z0 + j * CHUNK, glows = [], spots = [];
  for (const [who, x, z, h] of inPiece(i, j)) {
    const F = frame(P, x - ox, H(x, z) + KERB, z - oz, h);
    for (const [u, v, w, ...light] of SORTS[who].make(F, fine) || []) glows.push(...F.at([u, v, w]), ...light);
    for (const [a, b, u = 0, v = 0] of SORTS[who].foot) { const p = F.at([u, v, 0]); spots.push(p[0] + ox, p[2] + oz, Math.min(a, b)); }
  }
  return { glows, spots };
}
