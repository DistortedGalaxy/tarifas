// The passes in the queue as a choice with one button under it, and not as three buttons. A trial for half of those who wait: lib/pick.ts says which half, and what each buys.
import { lasts } from '../game/lasts.js';
import { esc } from './bits.js';
import { TICKET, write } from './finer.js';
import { euros } from './pay.js';

/** Whether this browser can pay with Apple Pay in Stripe's form, which stands in a frame there: that takes Safari 17, the first one that knows a popover. */
const apple = () => {
  try {
    return 'popover' in HTMLElement.prototype && !!globalThis.ApplePaySession?.canMakePayments();
  } catch {
    return false;
  }
};
const id = (p) => (p.fine ? 'fine' : String(p.hours));
/** What there is to choose from, the dearest first, and which one is chosen before they touch anything: a price that is only for them, or else the first. */
export function choices({ passes = [], fine }) {
  const list = [...(fine ? [{ ...fine, fine: true }] : []), ...passes.toReversed()];
  return { list, first: list.find((p) => p.was) || list[0] };
}

export class Pick {
  /** onBuy(what): as in pay.js. */
  constructor(onBuy) {
    this.e = Object.assign(document.createElement('div'), { className: 'pick', hidden: true });
    this.e.innerHTML = '<div class="of" role="radiogroup" aria-label="Πάσο"></div><button class="pay"><b></b><span></span></button><p></p>';
    [this.of, this.pay, this.small] = ['.of', '.pay', 'p'].map((s) => this.e.querySelector(s));
    this.pay.onclick = () => this.is && onBuy(this.is.fine ? { fine: true, cents: this.is.cents } : this.is);
  }
  /** sale: as in door.js, or nothing. The buttons stay the same ones for as long as what they offer does, or a press would be lost whenever the queue moves. */
  show(sale) {
    const { list, first } = choices(sale || {});
    this.e.hidden = !list.length;
    if (!list.length) return;
    const key = JSON.stringify(list);
    if (key !== this.key) {
      this.key = key;
      this.list = list;
      this.of.innerHTML = list.map((p) => (p.fine ? TICKET.replace('<button ', `<button role="radio" data-id="${id(p)}" `) : `<button class="plain" role="radio" data-id="${id(p)}"><b>${esc(lasts(p.hours))}</b>${p.was ? `<s>${euros(p.was)}</s>` : ''}<em>${euros(p.cents)}</em></button>`)).join('');
      write(this.of.querySelector('.fine'), sale.fine, false, true);
      for (const b of this.of.children) b.onclick = () => this.choose(this.list.find((p) => id(p) === b.dataset.id));
      this.choose(list.find((p) => this.own && id(p) === id(this.own)) || first, true);
    }
    const { busy } = sale;
    for (const b of [...this.of.children, this.pay]) b.disabled = !!busy;
    this.pay.lastChild.textContent = busy ? 'Ανοίγει…' : euros(this.is.cents);
    const says = `${sale.apple && apple() ? 'Με Apple Pay ή κάρτα. ' : ''}Μία πληρωμή, όχι συνδρομή.`;
    if (this.small.textContent !== says) this.small.textContent = says;
  }
  /** itself: nobody has touched it. */
  choose(p, itself) {
    this.is = p;
    if (!itself) this.own = p;
    for (const b of this.of.children) b.setAttribute('aria-checked', b.dataset.id === id(p));
    this.pay.firstChild.textContent = 'Μπείτε τώρα';
    this.pay.lastChild.textContent = euros(p.cents);
  }
}
