// What a shader has to know about each car or walker (where, which colour, which lights, which step) is kept in three to six lists, and all of them change with every picture.
// On a phone they go to the graphics card as one: each list that is sent takes a while there, and there were forty of them in every picture.
import * as THREE from 'three';
import { share } from './share.js';

const TURNS = 3; // a card may still be drawing the last picture or the one before it. Whoever writes into a list that it needs has to wait, or the driver copies all of it
/** lists: by the name that the shader has for each. One writes into them as ever, and says with what this returns that their first n rows have changed. one: whether they go as one list. */
export function together(mesh, lists, one) {
  if (!one) return (n) => {
    for (const a of Object.values(lists)) a.clearUpdateRanges(), a.addUpdateRange(0, n * a.itemSize), (a.needsUpdate = true);
  };
  const plain = mesh.geometry, names = Object.keys(lists), wide = names.reduce((n, k) => n + lists[k].itemSize, 0), most = mesh.instanceMatrix.count;
  let turns = null, turn = 0, room = 0; // most kinds of cars are not in the street at any one time, and need none
  const make = (n) => {
    // The lists have room for as many as may ever come, and that is a hundred of each kind: here is only what has been needed so far, or four of each would fill the memory of a phone.
    // All three out of one array: it is sent before anything else is written into it, as the mesh wears the same one until then
    room = Math.min(most, Math.max(8, n * 2));
    const all = new Float32Array(room * wide);
    turns ??= Array.from({ length: TURNS }, () => ({ g: new THREE.BufferGeometry() }));
    for (const t of turns) {
      let at = 0;
      (t.data = new THREE.InstancedInterleavedBuffer(all, wide).setUsage(THREE.DynamicDrawUsage)), (t.own = {}), (t.of = null);
      for (const k of names) (t.own[k] = new THREE.InterleavedBufferAttribute(t.data, lists[k].itemSize, at)), (at += lists[k].itemSize);
    }
  };
  const next = (n) => {
    if (n > room) make(n);
    const t = turns[(turn = (turn + 1) % TURNS)];
    // a car may have got a finer shape since (models.js)
    if (t.of !== plain.attributes.position) Object.assign(share(plain, t.g).attributes, t.own), (t.of = plain.attributes.position);
    mesh.geometry = t.g;
    return t.data;
  };
  return (n) => {
    const data = next(n), to = data.array;
    let at = 0;
    for (const k of names) {
      const { array, itemSize: size } = lists[k];
      for (let i = 0, a = 0, b = at; i < n; i++, b += wide - size) for (let j = 0; j < size; j++) to[b++] = array[a++];
      at += size;
    }
    data.clearUpdateRanges();
    data.addUpdateRange(0, n * wide);
    data.needsUpdate = true;
  };
}
