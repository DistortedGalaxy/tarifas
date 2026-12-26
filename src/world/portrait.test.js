import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORNERS } from '../cities/athens/portraits/index.js';
import { build, forced, glows, pose, UNLIT, walls, write } from './portrait.js';

const files = await Promise.all(Object.entries(CORNERS).map(async ([name, [pieces, load]]) => [name, pieces, (await load()).PORTRAITS])), all = files.flatMap(([, , of]) => Object.values(of)).flatMap((piece) => Object.entries(piece)), sit = (seed, p) => { const b = { seed: +seed, rings: [] }; pose(b, p, 2500, -500); b.y = 60; return b; };
const area = (r) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

test('a corner is asked for by the pieces of the map that its houses stand on, and no house has two portraits', () => {
  for (const [name, pieces, of] of files) assert.deepEqual([...pieces].sort(), Object.keys(of).sort(), name);
  const houses = files.flatMap(([, , of]) => Object.entries(of).flatMap(([k, l]) => Object.keys(l).map((seed) => `${k}/${seed}`)));
  assert.equal(new Set(houses).size, houses.length);
  assert.equal(new Set(all.map(([, p]) => p.name)).size, all.length); // their pictures are kept by name
});
test('a portrait goes round the way houses of the map do, and its parts fill each front from end to end', () => {
  for (const [seed, p] of all) {
    assert.equal(+seed, p.seed);
    const b = sit(seed, p), ring = b.rings[0];
    assert.ok(area(ring) > 0, p.name);
    assert.ok(Math.abs(area(ring) - area(p.ring)) < 1.5, `${p.name}: parts in one line leave the house as large as it was`);
    for (const [i, parts] of Object.entries(p.storeys)) {
      const A = p.ring[i], B = p.ring[(+i + 1) % p.ring.length], long = Math.hypot(A[0] - B[0], A[1] - B[1]);
      parts.forEach(([to], k) => assert.ok(to > (k ? parts[k - 1][0] : 0), p.name));
      assert.ok(Math.abs(parts.at(-1)[0] - long) < 0.1, `${p.name}, front ${i}: ${parts.at(-1)[0]} of ${long.toFixed(2)}`);
    }
  }
});
test('everything in it can be built: no number is missing, every picture is there, and nothing floats away from the house', () => {
  const near = (b, [x, y, z]) => assert.ok([x, y, z].every(Number.isFinite) && Math.min(...b.rings[0].map((q) => Math.hypot(q[0] - x, q[1] - z))) < 20 && y > 58 && y < 60 + b.height + 5, `${b.portrait.name}: ${[x, y, z]}`);
  for (const [seed, p] of all) {
    const b = sit(seed, p), used = new Set(), L = new Proxy({}, { get: (_, k) => { assert.ok(['plain', 'bars', 'ornate', 'canvas', 'plant'].includes(k), k); return 0; } });
    walls(b, (four, n, bays, storey, layer, room) => { four.forEach((q) => near(b, q)); assert.ok(bays > 0 && room < 16 && (layer === null || (Number.isInteger(layer) && forced(layer) < 256))); });
    build({ quad: (...q) => q.slice(0, 5).forEach((v, k) => (k < 4 ? near(b, v) : assert.ok(v.every(Number.isFinite)))), box: (o, r, n, hr, hn, h) => { near(b, o); assert.ok(hr > 0 && hn > 0 && h > 0, p.name); } }, L, b);
    write(b, (key, w, h, draw) => { assert.ok(w > 0 && w <= 2048 && h > 0 && typeof draw === 'function', key); used.add(key.slice(p.name.length + 1)); }, (_, x, y, z) => near(b, [x, y, z]));
    assert.deepEqual([...used].sort(), Object.keys(p.pictures).sort(), p.name);
    for (const g of glows(b)) assert.ok(g.length === 7 && g.every(Number.isFinite));
  }
});
test('the wall shader does as it is told where a portrait says what is in a bay', () => {
  const glsl = readFileSync(new URL('./materials.js', import.meta.url), 'utf8');
  assert.equal(forced(0), 200);
  assert.ok(glsl.indexOf('if (vBal.w > 199.5) return int(vBal.w + .5) - 200;') < glsl.indexOf('if (style == 4) return mod('));
});

/** A house of ten by ten metres whose front looks north, with whatever else is given. */
const house = (more = {}) => { const b = { seed: 1, rings: [] }; pose(b, { name: 'x', at: [0, 0], seed: 1, levels: 3, gf: 4, fh: 3, back: 0, first: 1, paint: 0xffffff, ring: [[0, 0, 1], [10, 0, 0], [10, 10, 0], [0, 10, 0]], frames: { N: { wall: 0 } }, storeys: { 0: [[10, 'flats']] }, plain: [], panes: [], boards: [], pictures: {}, ...more }, 0, 0); b.y = 0; return b; };
/** What it has written on it: the arguments of every call of flat. */
const written = (b) => { const out = []; write(b, (key, w, h, draw) => ({ key, w, h, draw }), (...a) => out.push(a)); return out; };

test('a board without light is told apart from the signs that shine a little by themselves', () => {
  const b = house({ boards: [['N', 1, 3, 1, 2, 0.1, 'a'], ['N', 1, 3, 1, 2, 0.1, 'a', 0], ['N', 1, 3, 1, 2, 0.1, 'a', 0.4]], pictures: { a: [10, 10, () => {}] } });
  assert.deepEqual(written(b).map((a) => a[7]), [UNLIT, UNLIT, 0.4]);
  assert.ok(readFileSync(new URL('./materials.js', import.meta.url), 'utf8').includes('abs(vGlow.x - ${UNLIT.toFixed(2)}) < .005 ? 0. : .16'));
});

test('a board can lean, and lie on the awning under it', () => {
  const b = house({ cloths: [['N', 0, 4, 3, 1.2, 0.6, 0]], boards: [['N', 1, 3, 2.5, 2.9, 0, 'a', 0, 'cloth'], ['N', 5, 7, 2, 3, 0.8, 'a', 0, 0.4]], pictures: { a: [10, 10, () => {}] } });
  const [cloth, own] = written(b), [n] = [b.portrait.frames.N.n];
  const out = (a) => a[1] * n[0] + a[3] * n[1] - (b.portrait.frames.N.at(0)[0] * n[0] + b.portrait.frames.N.at(0)[2] * n[1]);
  assert.ok(Math.abs(cloth[9] - 0.8) < 1e-9 && Math.abs(out(cloth) - (0.02 + 0.6 + 0.045)) < 0.01, `${cloth[9]} ${out(cloth)}`); // the middle of it is 0.3 below the edge at the wall
  assert.ok(own[9] === 0.4 && Math.abs(out(own) - 0.6) < 1e-9);
  for (const [, p] of all) for (const [f, u0, u1, , , , pic, , lean] of p.boards) if (lean === 'cloth') assert.ok((p.cloths || []).some(([g, a, z]) => g === f && a < (u0 + u1) / 2 && z > (u0 + u1) / 2), `${p.name} ${pic}: no awning there`);
});
