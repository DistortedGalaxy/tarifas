// What photographs of the real streets say about the ground floor of a house: the colour of its roller shutters, its front door, how much is sprayed on it and of what sort.
// tools/street-facts.json has it in words and with the photos it was seen on, `node tools/street-photos.mjs facts` makes street-facts.js of that. Whatever nobody could see goes by the dice, as in every other house.
import { SEEN } from './street-facts.js';

/** What a note may say; the first of each is that nobody knows. bare: metal without paint; iron: iron and glass; pieces: large letters or pictures. */
export const WORDS = { shutter: ['', 'bare', 'cream', 'green', 'brown', 'blue', 'dark', 'red'], door: ['', 'iron', 'glass', 'wood'], graffiti: ['', 'none', 'few', 'some', 'many', 'covered'], kind: ['', 'tags', 'pieces', 'posters'] };
/** All four in one number: 3 bits for the shutter, 2 for the door, 3 for how much, 2 for the sort. */
export function packed(o) {
  const [s, d, g, k] = Object.entries(WORDS).map(([key, list]) => { const i = list.indexOf(o[key] ?? ''); if (i < 0) throw new Error(`${key}: ${o[key]}? ${list.slice(1).join(', ')}`); return i; });
  return s | (d << 3) | (g << 5) | (k << 8);
}
/** The facts about the houses of a piece of the map, by their number. */
export const seenIn = (piece) => SEEN[piece] && new Map(SEEN[piece]);
/** The style of a wall and what it looks out on need three bits each of their bytes in a vertex. The other five carry the facts to the wall shader, so that they cost no attribute: the door and how much with the style, the shutter and the sort with the other. */
export const aside = (code) => [((code >> 3) & 31) << 3, ((code & 7) | (((code >> 8) & 3) << 3)) << 3];

/** The other end of that, and the colours, for the wall shader. SLATS as light: what a painted shutter sends back. */
export const SEEN_GLSL = `
        int styleOf(vec4 i) { return int(i.y + .5) & 7; }
        int flagOf(vec4 i) { return int(i.z + .5) & 7; }
        /** What was seen: the shutter, the door, how much is sprayed, of what sort. */
        ivec4 seenOf(vec4 i) { int a = int(i.y + .5) >> 3, b = int(i.z + .5) >> 3; return ivec4(b & 7, a & 3, a >> 2, b >> 3); }
        /** The pictures of a door and of a shutter that fit it: 9 iron, 22 glass, 11 wood; 8 with large letters, 14 without. */
        int fitting(int layer, ivec4 s) {
          if ((layer == 9 || layer == 22) && s.y > 0) return s.y == 1 ? 9 : s.y == 2 ? 22 : 11;
          if ((layer == 8 || layer == 14) && s.z > 0) return s.z > 3 && s.w != 1 ? 8 : 14;
          return layer;
        }
        vec3 slats(int k) { return k == 1 ? vec3(.44, .45, .45) : k == 2 ? vec3(.62, .58, .48) : k == 3 ? vec3(.15, .29, .20) : k == 4 ? vec3(.28, .15, .09) : k == 5 ? vec3(.13, .21, .36) : k == 6 ? vec3(.10, .10, .11) : vec3(.36, .06, .05); }
        /** How likely each of the five things on a wall is (in the order of the loop: a large piece, two tags, two posters), and which of them this sort has more of. */
        float sprayed(ivec4 s, int i) {
          float much = s.z == 1 ? 0. : s.z == 2 ? .14 : s.z == 3 ? .5 : s.z == 4 ? 1. : 2.;
          return much * (s.w == 1 ? (i == 0 ? .2 : i < 3 ? 1.3 : .5) : s.w == 2 ? (i == 0 ? 2.2 : i < 3 ? .9 : .5) : s.w == 3 ? (i < 3 ? .4 : 2.) : 1.);
        }`;
