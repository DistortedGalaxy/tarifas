import { el } from './bits.js';
import { hold } from './touch.js';

export const LOUD = '<svg class="loud" viewBox="0 0 20 16" aria-hidden="true"><path class="box" d="M1 5.5h3L8.5 1.5v13L4 10.5H1Z"/><path d="M11.5 5q2.2 3 0 6"/><path d="M14.5 2.7q4 5.3 0 10.6"/></svg>';

/** How loud something is: bars to slide over, with any finger or the mouse. set(v) gets where they stop. e.tell(v) shows it. */
export function knob({ name, least = 0, most, set }) {
  const e = el('div', 'volume', `<div role="slider" aria-label="${name}" aria-valuemin="${least}" aria-valuemax="${most}">${LOUD}<p>${Array.from({ length: most }, (_, i) => `<i style="--n:${i}"></i>`).join('')}</p></div>`);
  const slide = e.firstChild, bars = slide.lastChild;
  let finger = null, at = null;
  const to = (ev) => {
    const { left, width } = bars.getBoundingClientRect(), v = Math.min(most, Math.max(least, Math.ceil(((ev.clientX - left) / width) * most))); // on the loudspeaker: the least
    if (v !== at) set((at = v));
  };
  slide.addEventListener('pointerdown', (ev) => (ev.preventDefault(), hold(slide, ev), (finger = ev.pointerId), (at = null), to(ev)));
  slide.addEventListener('pointermove', (ev) => ev.pointerId === finger && to(ev));
  for (const n of ['pointerup', 'pointercancel']) slide.addEventListener(n, (ev) => ev.pointerId === finger && (finger = null));
  e.tell = (v) => {
    slide.setAttribute('aria-valuenow', v);
    bars.querySelectorAll('i').forEach((bar, i) => bar.classList.toggle('on', i < v));
  };
  return e;
}
