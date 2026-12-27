// The strike of the metro: when it is, and what a driver hears of it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hourAt } from './clock.js';
import { out, SINCE, walkout, word } from './walkout.js';

const at = (s) => Date.parse(s), HOUR = 3600e3;

test('it is on from noon until two in Athens, in winter and in summer', () => {
  for (const [day, zone] of [['2026-12-30', '+02:00'], ['2027-07-15', '+03:00']]) {
    assert.deepEqual(['11:59:59', '12:00:00', '13:59:59', '14:00:00', '00:30:00'].map((t) => out(at(`${day}T${t}${zone}`))), [false, true, true, false, false]);
  }
  for (const day of ['2027-03-28', '2027-10-31']) for (let t = at(`${day}T00:00:00Z`) - 5 * HOUR, n = 0; n < 40; n++, t += HOUR) { // the clocks are changed
    const { from, to } = walkout(t), h = (ms) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Europe/Athens' });
    assert.deepEqual([h(from), h(to), to > t, from - t < 26 * HOUR], ['12:00:00', '14:00:00', true, true]);
  }
});
test('that is 48 hours in the city, from midnight to midnight', () => {
  const { from, to } = walkout(at('2026-12-30T10:00:00Z'));
  for (const t of [from, to]) assert.ok(Math.min(hourAt(t), 24 - hourAt(t)) < 1e-6);
  assert.equal((to - from) / HOUR, 2);
});
test('there is none before the first one', () => {
  assert.equal(out(SINCE - 12 * HOUR), false);
  assert.equal(walkout(SINCE - 50 * HOUR).from, at('2026-12-29T12:00:00+02:00'));
});
test('the day before, and on the day itself until it is over, one hears of the next', () => {
  assert.equal(word(at('2026-12-27T20:00:00+02:00')), null, 'not two days before');
  assert.match(word(at('2026-12-28T20:00:00+02:00'))[0], /αύριο 12:00 με 14:00/);
  assert.match(word(at('2026-12-29T00:10:00+02:00'))[0], /σήμερα/);
  assert.match(word(at('2026-12-29T14:00:00+02:00'))[0], /αύριο/);
});
