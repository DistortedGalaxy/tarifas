// Corners that have been measured on photographs, a file for each. Together they are too much for everybody to wait for, so a piece of the map brings those that stand on it.
/** The pieces of the map that a corner has houses on, and its file. */
export const CORNERS = {
  'palme-papagou': [['28_25', '27_25'], () => import('./palme-papagou.js')],
};
/** The portraits on a piece of the map, by the number that the map has for the house. Without them the street has the houses it had before, so nothing may stop here. */
export async function portraitsOf(piece) {
  const here = Object.values(CORNERS).filter(([pieces]) => pieces.includes(piece));
  if (!here.length) return null;
  const all = await Promise.all(here.map(([, load]) => load().catch(() => null)));
  return Object.assign({}, ...all.map((m) => m?.PORTRAITS[piece]));
}
