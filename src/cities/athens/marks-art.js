// The sculptures and monuments of marks.js. Each builder gets the frame of one mark, and may say what light it throws: [forward, right, up, how far, r, g, b].
import { rnd } from '../../../tools/geo.mjs';
import { GLASS, LIT, MARBLE } from './marks-frame.js';

/** «Δρομέας» of Kostas Varotsos: panes of glass laid flat one above the other. Each part of him is rows from above downwards: [height, his back there, his front, half as wide], and how far to the right it is. */
const RUNNER = [
  [0, [8.6, 0.85, 1.7, 0.25], [8.1, 0.5, 2, 0.5], [7.6, 0.6, 1.75, 0.42], [7.45, -0.8, 2.45, 1], [6.9, -1, 2.45, 1.15], [5.9, -1, 2.15, 0.95], [5.2, -1.3, 2, 0.85], [4.5, -1.2, 1.7, 0.72], [4, -0.8, 1.5, 0.62], [3.4, -0.95, 1.6, 0.85]],
  [0.95, [7.3, -2.2, 0.2, 0.25], [7, -3.4, 0.2, 0.34], [6.6, -3.2, 0.2, 0.34], [6.2, -1.9, 0.2, 0.25]],
  [-0.95, [6.6, -1.2, 0.4, 0.25], [6, -1.8, 0.4, 0.32], [5.2, -2, 0.2, 0.32], [4.8, -1.3, 0, 0.22]],
  [0.45, [3.4, -0.6, 1.65, 0.5], [2.8, -0.5, 1.8, 0.5], [2, -0.5, 1.35, 0.42], [1.5, -0.4, 1, 0.36], [0.6, -0.75, 0.5, 0.32], [0, -0.9, 0.55, 0.36]],
  [-0.45, [3.4, -0.95, 1.1, 0.5], [2.6, -1.5, 0.4, 0.46], [1.6, -1.9, -0.3, 0.38], [0.6, -2.6, -1.2, 0.32], [0, -2.9, -1.4, 0.36]],
];
const PANES = [0xd6f2e6, 0xb9dccd, 0xe6fbf2, 0xa9cfc4], GLOW = [0x5d86a0, 0x5a8f86]; // GLOW: as LIT has it they come out bluish below and greenish above
export function runner(F, fine) {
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
