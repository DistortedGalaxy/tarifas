// Corners of Thessaloniki that have been measured on photographs: see ../../athens/portraits/index.js.
import { portraits } from '../../../world/portraits/pieces.js';
import { MOVED } from './moved.js';

/** The pieces of the map that a corner has houses on, and its file. */
export const CORNERS = {
  'tsimiski-aristotelous': [['21_26'], () => import('./tsimiski-aristotelous.js')],
  'egnatia-venizelou': [['21_24', '21_25'], () => import('./egnatia-venizelou.js')],
  'egnatia-agias-sofias': [['22_26', '23_26'], () => import('./egnatia-agias-sofias.js')],
  'nikis-venizelou': [['20_26'], () => import('./nikis-venizelou.js')],
  'egnatia-dragoumi': [['20_24', '21_24'], () => import('./egnatia-dragoumi.js')],
  'nikis-dragoumi': [['19_26'], () => import('./nikis-dragoumi.js')],
  'ladadika-votsi': [['19_26'], () => import('./ladadika-votsi.js')],
  'egnatia-syngrou': [['20_24'], () => import('./egnatia-syngrou.js')],
  'ladadika-axiou': [['19_26', '19_25'], () => import('./ladadika-axiou.js')],
  'egnatia-chalkeon': [['21_25'], () => import('./egnatia-chalkeon.js')],
};
export const portraitsOf = portraits(CORNERS, MOVED);
