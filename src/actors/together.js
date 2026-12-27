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
  const make = () => Array.from({ length: TURNS }, () => {
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(most * wide), wide).setUsage(THREE.DynamicDrawUsage), own = {};
    let at = 0;
    for (const k of names) (own[k] = new THREE.InterleavedBufferAttribute(data, lists[k].itemSize, at)), (at += lists[k].itemSize);
    return { data, own, g: new THREE.BufferGeometry(), of: null };
  });
  let turns = null, turn = 0; // most kinds of cars are not in the street at any one time, and need no room
  const next = () => {
    turns ??= make();
    const t = turns[(turn = (turn + 1) % TURNS)];
    // a car may have got a finer shape since (models.js)
    if (t.of !== plain.attributes.position) Object.assign(share(plain, t.g).attributes, t.own), (t.of = plain.attributes.position);
    mesh.geometry = t.g;
    return t.data;
  };
  return (n) => {
    const data = next(), to = data.array;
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
