// Corners of Thessaloniki that have been measured on photographs: see ../../athens/portraits/index.js.
import { portraits } from '../../../world/portraits/pieces.js';
import { MOVED } from './moved.js';

/** The pieces of the map that a corner has houses on, and its file. */
export const CORNERS = {
  'tsimiski-aristotelous': [['21_26'], () => import('./tsimiski-aristotelous.js')],
  'egnatia-agias-sofias': [['22_26', '23_26'], () => import('./egnatia-agias-sofias.js')],
};
export const portraitsOf = portraits(CORNERS, MOVED);
