// As src/world/middles.test.js, for the crossings of Thessaloniki.
import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.CITY_ID = 'thessaloniki'; // before anything asks which city it is: every test file is a process of its own
const [{ whole }, { islands, Pieces, squares }, { blind }] = await Promise.all([import('../../../tools/halfup.mjs'), import('../../../tools/middles.mjs'), import('../../../tools/rehang.mjs')]);
const nav = whole(), pieces = new Pieces();

test('no island with a kerb lies in the middle of a crossing', () => {
  assert.ok(squares(nav).length > 30);
  assert.deepEqual(islands(nav, pieces).map((ring) => ring[0].map(Math.round)), [], 'after a change of the streets: CITY_ID=thessaloniki node tools/middles.mjs');
});

test('whoever stands first at a stop line sees a light', () => {
  const none = blind(nav, pieces).map((s) => nav.at(s.e, s.s, s.dir).slice(0, 2).map(Math.round));
  assert.ok(none.length <= 2, `after a change of the lanes or lights: CITY_ID=thessaloniki node tools/rehang.mjs, ${none.join(' ; ')}`); // at so many there is no place for one
});
