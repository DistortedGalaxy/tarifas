// In the middle of a crossing of two divided avenues there is asphalt, and whoever stops before it still sees a light.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { whole } from '../../tools/halfup.mjs';
import { islands, Pieces, sees, squares, standing } from '../../tools/middles.mjs';

const nav = whole(), pieces = new Pieces();

test('no island with a kerb lies in the middle of a crossing', () => {
  assert.ok(squares(nav).length > 60);
  assert.deepEqual(islands(nav, pieces).map((ring) => ring[0].map(Math.round)), [], 'after a change of the streets: node tools/middles.mjs');
});

test('a light that stood on one hangs elsewhere, where the first at the line can see it', () => {
  const corners = new Set(squares(nav).map((ring) => nav.nodes[nav.nearest(...ring[0], 5).e.a].cl)), blind = [];
  for (const stop of nav.stops.filter((s) => corners.has(s.cl))) {
    const [x, z, dx, dz] = nav.at(stop.e, stop.s, stop.dir), own = standing(x, z, pieces).filter(([, , a, cl, ph]) => cl === stop.cl && ph === stop.ph && Math.cos(a) * -dx + Math.sin(a) * -dz > 0.8), at = `${Math.round(x)} ${Math.round(z)}`;
    assert.ok(own.length, `${at} has no light`);
    if (!own.some(([u, v]) => sees(nav, stop, u, v).length)) blind.push(at);
  }
  assert.ok(blind.length <= 23, `${blind}`); // so many do not see theirs with the islands either, mostly because the street bends before the line
});
