// The strip at the foot of the menu: that the game needs cookies, and whether we may also take notes on how it goes (allow.js). It stands beside the way in and never in it: whoever presses
// start with the question open drives off, and is asked again the next time. Both buttons are the same, and a no is remembered as long as a yes.
import { allow, allowed, onAllow } from '../allow.js';
import { el } from './bits.js';

/** Puts it on the menu, unless they have answered before. */
export function ask(menu) {
  if (allowed() !== null) return;
  const e = el('section', 'yesno', `<p>Το παιχνίδι χρειάζεται cookies. Να κρατάμε και πώς παίζετε και σε ποια συσκευή, για να το βελτιώνουμε; <a href="/aporrito" target="_blank">Τι κρατάμε</a></p><div><button>Ναι</button><button>Όχι</button></div>`);
  e.setAttribute('aria-label', 'Cookies');
  const [yes, no] = e.querySelectorAll('button');
  yes.onclick = () => allow(true);
  no.onclick = () => allow(false);
  menu.append(e);
  // the menu keeps its room free under what it has itself
  const sized = new ResizeObserver(() => menu.style.setProperty('--ask', `${e.offsetHeight}px`)), off = onAllow(() => {
    off();
    sized.disconnect();
    e.remove();
    menu.style.removeProperty('--ask');
  });
  sized.observe(e);
}
