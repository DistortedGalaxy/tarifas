// Corners that have been measured on photographs, a file for each. Together they are too much for everybody to wait for, so a piece of the map brings those that stand on it.
/** The pieces of the map that a corner has houses on, and its file. */
export const CORNERS = {
  'palme-papagou': [['28_25', '27_25'], () => import('./palme-papagou.js')],
  'chafteia': [['15_23', '16_23'], () => import('./chafteia.js')],
  'omonoia-septemvriou': [['15_22'], () => import('./omonoia-septemvriou.js')],
  'syntagma-stadiou': [['17_26'], () => import('./syntagma-stadiou.js')],
  'vas-sofias-panepistimiou': [['18_26'], () => import('./vas-sofias-panepistimiou.js')],
  'stadiou-kolokotroni': [['17_26', '17_25'], () => import('./stadiou-kolokotroni.js')],
  'athinas-evripidou': [['15_24', '15_25'], () => import('./athinas-evripidou.js')],
  'monastiraki': [['14_26', '15_26'], () => import('./monastiraki.js')],
  'acharnon-marni': [['15_21'], () => import('./acharnon-marni.js')],
  'patision-alexandras': [['16_19'], () => import('./patision-alexandras.js')],
  'alexandras-panormou': [['25_21', '26_21'], () => import('./alexandras-panormou.js')],
  'panepistimiou-amerikis': [['17_25', '18_25'], () => import('./panepistimiou-amerikis.js')],
  'akadimias-ippokratous': [['17_24'], () => import('./akadimias-ippokratous.js')],
  'solonos-asklipiou': [['18_23', '18_24'], () => import('./solonos-asklipiou.js')],
  'filellinon-mitropoleos': [['17_27'], () => import('./filellinon-mitropoleos.js')],
  'kolonaki-kanari': [['19_26'], () => import('./kolonaki-kanari.js')],
  'patr-ioakeim-irodotou': [['20_25', '20_26'], () => import('./patr-ioakeim-irodotou.js')],
  'athinas-sofokleous': [['15_24'], () => import('./athinas-sofokleous.js')],
  'ermou-ag-asomaton': [['13_26'], () => import('./ermou-ag-asomaton.js')],
  'koumoundourou': [['13_24', '12_24'], () => import('./koumoundourou.js')],
  'patision-stournari': [['16_21'], () => import('./patision-stournari.js')],
  'exarchia': [['17_21', '17_22', '18_21'], () => import('./exarchia.js')],
  'acharnon-ioulianou': [['15_19'], () => import('./acharnon-ioulianou.js')],
  'karaiskaki': [['13_22'], () => import('./karaiskaki.js')],
  'diligianni-domokou': [['13_19'], () => import('./diligianni-domokou.js')],
  'pireos-iera-odos': [['11_25'], () => import('./pireos-iera-odos.js')],
  'pireos-iraklidon': [['9_26'], () => import('./pireos-iraklidon.js')],
  'pireos-petrou-ralli': [['8_27', '8_28'], () => import('./pireos-petrou-ralli.js')],
  'patision-derigny': [['16_18', '17_18'], () => import('./patision-derigny.js')],
  'viktoria': [['16_19'], () => import('./viktoria.js')],
  'patision-ag-meletiou': [['17_15', '17_16'], () => import('./patision-ag-meletiou.js')],
  'acharnon-ag-meletiou': [['15_15'], () => import('./acharnon-ag-meletiou.js')],
  'plateia-amerikis': [['17_14'], () => import('./plateia-amerikis.js')],
  'patision-galatsiou': [['18_8', '18_9'], () => import('./patision-galatsiou.js')],
  'kefallinias-kypselis': [['19_16'], () => import('./kefallinias-kypselis.js')],
  'fokionos-ag-zonis': [['18_15'], () => import('./fokionos-ag-zonis.js')],
  'gyzi': [['23_19', '22_19'], () => import('./gyzi.js')],
  'alexandras-loukareos': [['23_21', '24_21'], () => import('./alexandras-loukareos.js')],
  'alexandras-trikoupi': [['21_20', '21_21', '22_20'], () => import('./alexandras-trikoupi.js')],
  'kifisias-alexandras': [['27_22'], () => import('./kifisias-alexandras.js')],
  'kifisias-panormou': [['29_19'], () => import('./kifisias-panormou.js')],
  'mesogion-michalakopoulou': [['29_21'], () => import('./mesogion-michalakopoulou.js')],
  'mesogion-katechaki': [['32_18', '32_19'], () => import('./mesogion-katechaki.js')],
  'chilton': [['23_26'], () => import('./chilton.js')],
};
/** The portraits on a piece of the map, by the number that the map has for the house. Without them the street has the houses it had before, so nothing may stop here. */
export async function portraitsOf(piece) {
  const here = Object.values(CORNERS).filter(([pieces]) => pieces.includes(piece));
  if (!here.length) return null;
  const all = await Promise.all(here.map(([, load]) => load().catch(() => null)));
  return Object.assign({}, ...all.map((m) => m?.PORTRAITS[piece]));
}
