// As src/world/middles.test.js, for the crossings of Thessaloniki.
import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.CITY_ID = 'thessaloniki'; // before anything asks which city it is: every test file is a process of its own
const [{ whole }, { islands, squares }] = await Promise.all([import('../../../tools/halfup.mjs'), import('../../../tools/middles.mjs')]);

test('no island with a kerb lies in the middle of a crossing', () => {
  const nav = whole();
  assert.ok(squares(nav).length > 30);
  assert.deepEqual(islands(nav).map((ring) => ring[0].map(Math.round)), [], 'after a change of the streets: CITY_ID=thessaloniki node tools/middles.mjs');
});
