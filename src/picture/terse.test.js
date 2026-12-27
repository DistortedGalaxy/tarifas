import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, terse } from './terse.js';

const PLAIN = 0x1406, MATRIX = 0x8b5c, PICTURE = 0x8b5e, SHADOW = 0x8b62;

test('the pictures of all shaders come in the same order, behind the shadows, and the numbers before them stay as they were', () => {
  const seq = [['tOwn', PICTURE], ['b', PLAIN], ['tGrain', PICTURE], ['shadows', SHADOW], ['envMap', PICTURE], ['a', PLAIN], ['tNoise', PICTURE]].map(([id, type]) => ({ id, type }));
  arrange(seq, () => 0);
  assert.deepEqual(seq.map((u) => u.id), ['b', 'a', 'shadows', 'envMap', 'tNoise', 'tGrain', 'tOwn']);
});

test('a list goes to a shader once for each scene that is drawn, unless it is another one', () => {
  let frame = 1;
  const sent = [], one = [1], two = [2], u = { id: 'where', type: MATRIX, size: 3, setValue(gl, v) { sent.push([this.id, v[0]]); } }, single = { id: 'x', type: PLAIN, setValue() {} }, was = single.setValue;
  arrange([u, single], () => frame);
  assert.equal(single.setValue, was);
  u.setValue(null, one), u.setValue(null, one), u.setValue(null, two), u.setValue(null, one);
  one[0] = 5, frame++;
  u.setValue(null, one), u.setValue(null, one);
  assert.deepEqual(sent, [['where', 1], ['where', 2], ['where', 1], ['where', 5]]);
});

test('no shader is asked before three.js asks it, and then once', () => {
  let asked = 0;
  const all = { seq: [{ id: 'map', type: PICTURE }, { id: 'n', type: PLAIN }] }, p = { getUniforms() { asked++; return this === p && all; } }, programs = [];
  terse({ info: { programs, render: { frame: 0 } } });
  assert.equal(programs.push(p), 1);
  assert.equal(asked, 0);
  assert.equal(p.getUniforms(), all);
  assert.deepEqual(all.seq.map((u) => u.id), ['n', 'map']);
  assert.equal(p.getUniforms(), all);
  assert.deepEqual([asked, programs[0]], [2, p]);
});
