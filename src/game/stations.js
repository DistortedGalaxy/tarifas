// Where the petrol stations are and how each is laid out: for the page, for the workers that build them (world/station.js) and for tests. No streets, no pictures. The places: tools/fuel.mjs.
import { rnd } from '../../tools/grid.mjs';

export const PUMPS = 6; // metres from the middle of the pumps to the kerb: as in tools/fuel.mjs
const LANE = 4.8, SHOP = 4, HUT = 2.3; // metres from the middle of the pumps to the shop: a cab fits between; how deep that is at most; and how large a hut is, where there is no room for one
/** What they call themselves, and in which colours. Nobody's brand. */
export const OWNERS = [['Η ΡΕΖΕΡΒΑ', 0x11515a, '#11515a'], ['ΤΟ ΝΤΕΠΟΖΙΤΟ', 0x8a3324, '#8a3324'], ['Η ΤΕΛΕΥΤΑΙΑ ΣΤΑΓΟΝΑ', 0x3a4553, '#3a4553'], ['ΓΕΜΑΤΟ', 0x7a5a12, '#7a5a12']];
const NARROW = 4.6, LONG = 7; // metres from the middle of the pumps, across and along the street, within which a cab stands at them

/** Everything that follows from a row in fuel-map.js. at(u, v): a place u metres along the street from the middle of the pumps and v away from the kerb. shop: its box, [u, u, v, v]. post: that with the prices. */
export function plan([x, z, h, long, deep]) {
  const a = h / 1000, c = Math.cos(a), s = Math.sin(a), back = deep - PUMPS, room = Math.min(SHOP, back - LANE - 0.2);
  const shop = room > 1.9 ? [-5.6, 5.6, back - 0.2 - room, back - 0.2] : [long / 2 - 0.5 - HUT, long / 2 - 0.5, back - 0.2 - HUT, back - 0.2];
  return { x, z, a, long, deep, back, shop, hut: room <= 1.9, look: Math.floor(rnd(Math.round(x), Math.round(z), 3) * OWNERS.length), post: [long / 2 - 1.1, -5], at: (u, v) => [x + u * c - v * s, z + u * s + v * c], of: (px, pz) => [(px - x) * c + (pz - z) * s, (pz - z) * c - (px - x) * s] };
}
/** Does a cab stand at the pumps? */
export const beside = (s, x, z) => { const [u, v] = s.of(x, z); return Math.abs(u) < LONG && Math.abs(v) < NARROW; };
/** The nearest one: { s, metres }. */
export const nearest = (list, x, z) => list.map((s) => ({ s, metres: Math.hypot(s.x - x, s.z - z) })).sort((a, b) => a.metres - b.metres)[0];
