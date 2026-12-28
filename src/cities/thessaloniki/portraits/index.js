// Corners of Thessaloniki that have been measured on photographs: see ../../athens/portraits/index.js.
import { portraits } from '../../../world/portraits/pieces.js';
import { MOVED } from './moved.js';

/** The pieces of the map that a corner has houses on, and its file. */
export const CORNERS = {
  'tsimiski-aristotelous': [['21_26'], () => import('./tsimiski-aristotelous.js')],
  'nikis-gounari': [['23_29'], () => import('./nikis-gounari.js')],
  'egnatia-venizelou': [['21_24', '21_25'], () => import('./egnatia-venizelou.js')],
  'egnatia-agias-sofias': [['22_26', '23_26'], () => import('./egnatia-agias-sofias.js')],
  'kamara-gounari': [['24_27', '24_26'], () => import('./kamara-gounari.js')],
  'tsimiski-ethnikis-amynis': [['24_28', '24_29'], () => import('./tsimiski-ethnikis-amynis.js')],
  'ladadika-karatasou': [['19_25'], () => import('./ladadika-karatasou.js')],
  'vardaris-dodekanisou': [['19_23'], () => import('./vardaris-dodekanisou.js')],
  'nikis-venizelou': [['20_26'], () => import('./nikis-venizelou.js')],
  'tsimiski-venizelou': [['20_25', '20_26'], () => import('./tsimiski-venizelou.js')],
  'egnatia-dragoumi': [['20_24', '21_24'], () => import('./egnatia-dragoumi.js')],
  'nikis-dragoumi': [['19_26'], () => import('./nikis-dragoumi.js')],
  'tsimiski-polytechneiou': [['19_25'], () => import('./tsimiski-polytechneiou.js')],
  'egnatia-svoronou': [['19_23', '19_24'], () => import('./egnatia-svoronou.js')],
  'tsimiski-pavlou-mela': [['23_28'], () => import('./tsimiski-pavlou-mela.js')],
  'tsimiski-dragoumi': [['20_25'], () => import('./tsimiski-dragoumi.js')],
  'mela-mitropoleos': [['23_28'], () => import('./mela-mitropoleos.js')],
  'ladadika-votsi': [['19_26'], () => import('./ladadika-votsi.js')],
  'sintrivani-angelaki': [['25_27'], () => import('./sintrivani-angelaki.js')],
  'egnatia-syngrou': [['20_24'], () => import('./egnatia-syngrou.js')],
  'ladadika-axiou': [['19_26', '19_25'], () => import('./ladadika-axiou.js')],
  'ladadika-salaminos': [['19_25', '18_25'], () => import('./ladadika-salaminos.js')],
  'egnatia-agapinou': [['25_27', '24_27'], () => import('./egnatia-agapinou.js')],
  'egnatia-antigonidon': [['20_24'], () => import('./egnatia-antigonidon.js')],
  'nikis-kallari': [['23_28', '23_29', '22_28'], () => import('./nikis-kallari.js')],
  'tsimiski-smyrnis': [['23_27', '23_28'], () => import('./tsimiski-smyrnis.js')],
  'egnatia-chalkeon': [['21_25'], () => import('./egnatia-chalkeon.js')],
  'tsimiski-komninon': [['20_26', '21_26'], () => import('./tsimiski-komninon.js')],
  'dodekanisou-frangon': [['19_24'], () => import('./dodekanisou-frangon.js')],
  'tsimiski-fokas': [['23_28', '24_28'], () => import('./tsimiski-fokas.js')],
  'egnatia-palaiologou': [['24_26', '23_26'], () => import('./egnatia-palaiologou.js')],
  'nikis-vogatsikou': [['22_28'], () => import('./nikis-vogatsikou.js')],
  'iasonidou-arrianou': [['24_26'], () => import('./iasonidou-arrianou.js')],
  'tsimiski-orvilou': [['19_25', '20_25'], () => import('./tsimiski-orvilou.js')],
  'monastiriou-odysseos': [['19_23', '18_23', '18_22'], () => import('./monastiriou-odysseos.js')],
};
export const portraitsOf = portraits(CORNERS, MOVED);
