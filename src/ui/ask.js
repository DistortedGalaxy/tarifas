// Whether we may take notes on how it goes (allow.js), asked on the foot of a receipt. Not at the door: the owner wants nobody to be asked anything before they drive, and until there is an answer
// the notes wait in the page. Once a visit, on its first receipt, and whoever drives on without a word is only asked again the next time. No key gives an answer, so that nobody gives one by
// mistake, and both buttons are the same.
import { allow, allowed } from '../allow.js';
import { el } from './bits.js';

const WHAT = '<a href="/aporrito#log" target="_blank">Τι κρατάμε</a>';
let asked = false;
/** Puts it on this paper, unless they have answered before or have had the question. */
export function ask(paper) {
  if (asked || allowed() !== null) return;
  asked = true;
  const e = el('section', 'yesno', `<p>Να κρατάμε στοιχεία για τη συσκευή σας και το πώς παίζετε, για να διορθώνουμε λάθη; ${WHAT}</p><div><button>Ναι</button><button>Όχι</button></div>`);
  e.querySelectorAll('button').forEach((b, i) => (b.onclick = () => {
    allow(!i);
    e.innerHTML = `<p role="status">Εντάξει. Το αλλάζετε όποτε θέλετε στο ${WHAT}.</p>`;
  }));
  paper.append(e);
}
