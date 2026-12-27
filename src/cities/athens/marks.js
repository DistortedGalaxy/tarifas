// The free-standing things by which one knows a place in Athens. One of the `sites` (ground.js): they stand among the props of the piece of the map they are in, so they cost no draw call.
// Places are those of OpenStreetMap in world metres, headings as everywhere: 0 looks east, a quarter turn south. Shapes and sizes are from photographs and descriptions.
import { CHUNK, X0, Z0 } from '../../../tools/geo.mjs';
import { here } from '../../world/grounds.js';
import * as art from './marks-art.js';
import { frame } from './marks-frame.js';
import * as people from './marks-people.js';

const Q = 1 / 50, KERB = 0.14;

/** [what, x, z, where it looks]. Where the map does not say which way, it is towards the street it is seen from. */
export const MARKS = [
  ['runner', 1281.2, -126, 2.37],
  // sculptures and monuments
  ['pentakyklo', -554, -924, 1.27], ['ikaros', -1162, -1121, 0.51], ['birds', -1180, -1148, -2.93], ['reconciliation', -298.5, -439, -0.59], ['clytemnestra', 1762, -635, 0.69], ['theseus', -603, -712, -2.95], ['delphi', 1238, -90, -1.19],
  ['spheres', 574.2, -28.2, 1.74], ['crete', 958, -17.7, 0], ['globe', -1734, -306, 0.96], ['teacher', 1417, 32, -1.87], ['anzac', 84.4, -1802.3, 1.73], ['imia', 693, 36, -1.42], ['khachkar', 1050, 143, -2.28],
  // whoever stands, sits or rides on a pedestal
  ['truman', 778, 311, 0.86], ['canning', -312, -1110, 2.5], ['pericles', -652, -737, 0.19], ['venizelos', 159, -46, -1.41], ['trikoupis', -146.6, -229.4, -0.61], ['gladstone', -145, -559, 2.55], ['sailor', -8303, 4057, -2.29], ['thinker', -87, -496, 2.55], ['thinker', -83, -492, 2.55],
  ['centaur', -475, -1970, -2.95], ['constantine', -122, -1833, 2.74], ['emperor', -3746, 5738, -0.69], ['general', -1354, 8060, -0.19], ['papagos', 4350, -2557, -2.38],
];
/** Of each sort: who builds it, how high it is, how near no tree stands, all in metres, and what stops a cab: half as long and wide, and where its middle is. */
export const SORTS = {
  runner: [art.runner, 9.1, 9, [4.05, 2.2]],
  pentakyklo: [art.pentakyklo, 15, 5, [3.6, 3.6]], ikaros: [art.ikaros, 9.4, 9, [7.5, 7.5]], birds: [art.birds, 3.8, 3, [0.55, 0.85]], reconciliation: [art.reconciliation, 8, 5, [3, 3]], clytemnestra: [art.clytemnestra, 7, 5, [1.1, 3.4]],
  theseus: [art.theseus, 5.9, 8, [3, 7]], delphi: [art.delphi, 2.9, 3, [0.75, 1.35]], spheres: [art.spheres, 5.2, 4, [0.9, 3.1]], crete: [art.crete, 3.8, 4, [0.7, 3.3]], globe: [art.globe, 10, 4, [1.15, 1.15]], teacher: [art.teacher, 3.8, 4, [2.1, 3]],
  anzac: [art.anzac, 14.4, 6, [3.2, 3.2]], imia: [art.imia, 3.7, 3, [0.6, 0.95]], khachkar: [art.khachkar, 3.5, 3, [0.5, 0.85]],
  truman: [people.truman, 5.3, 3, [1.15, 1.15]], canning: [people.canning, 5.4, 3, [1.05, 1.05]], pericles: [people.pericles, 4.6, 3, [0.85, 0.85]], venizelos: [people.venizelos, 4.9, 3, [1.3, 1.3]], trikoupis: [people.trikoupis, 7.3, 3.5, [1.9, 1.9]],
  gladstone: [people.gladstone, 5.5, 3, [1.2, 1.2]], sailor: [people.sailor, 4.2, 3, [1.05, 1.05]], thinker: [people.thinker, 4.2, 2.5, [1.35, 1]],
  centaur: [people.centaur, 7, 4, [2.6, 2.6]], constantine: [people.constantine, 11, 11, [9.6, 6.9]], emperor: [people.emperor, 9.8, 6, [4.2, 3.2]], general: [people.general, 5.8, 4, [2.2, 1.3]], papagos: [people.papagos, 7.4, 4, [2.6, 1.7]],
};
/** What the map has for a house there. */
export const GONE = { '17_19': [[27512, 0.5]], '18_19': [[28266, 0.5]] };

const inPiece = (i, j) => MARKS.filter(([, x, z]) => here(x, z, X0 + i * CHUNK, Z0 + j * CHUNK));
/** The corners of each foot of a mark. */
export const feet = ([who, x, z, h]) => SORTS[who].slice(3).map(([a, b, u = 0, v = 0]) => {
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
  if (GONE[`${i}_${j}`]) c.gone = [...GONE[`${i}_${j}`], ...(c.gone || [])];
  for (const k of ['trees', 'stuff', 'lamps']) {
    const S = c.s[k], out = [];
    if (!S) continue;
    for (let q = 0; q < S.length; q += 4) if (!own.some(([who, x, z]) => Math.hypot(ox + S[q] * Q - x, oz + S[q + 1] * Q - z) < SORTS[who][2])) out.push(...S.slice(q, q + 4));
    c.s[k] = S.constructor.from(out);
  }
}

/** One of them, into the props of the piece at ox, oz. Says what light it throws. */
export function put(P, [who, x, z, h], ox, oz, H, fine) {
  const F = frame(P, x - ox, H(x, z) + KERB, z - oz, h, (a, b) => H(a + ox, b + oz) + KERB);
  return (SORTS[who][0](F, fine) || []).flatMap(([u, v, w, ...light]) => [...F.at([u, v, w]), ...light]);
}
export function build(P, i, j, H, fine) {
  const ox = X0 + i * CHUNK, oz = Z0 + j * CHUNK, glows = [], spots = [];
  for (const m of inPiece(i, j)) {
    glows.push(...put(P, m, ox, oz, H, fine));
    // people walk round circles: as many of them as fill the foot
    const [who, x, z, h] = m, c = Math.cos(h), s = Math.sin(h);
    for (const [a, b, u = 0, v = 0] of SORTS[who].slice(3)) { const r = Math.min(a, b), far = Math.max(a, b) - r, n = Math.ceil(Math.max(a, b) / r); for (let k = 0; k < n; k++) { const o = n > 1 ? far * ((2 * k) / (n - 1) - 1) : 0, p = a > b ? [u + o, v] : [u, v + o]; spots.push(x + c * p[0] - s * p[1], z + s * p[0] + c * p[1], r); } }
  }
  return { glows, spots };
}
