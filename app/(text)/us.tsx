import { key } from '@/lib/keys';
import { MAIL } from '@/lib/site';

/** The day of the last change to what the two pages below say: move it along with every change that means something. */
export const CHANGED = '26 Δεκεμβρίου 2026';

/** Who makes the game: name, tax number and address stand in the key SELLER of the server, with | for a new line, because this repository is public. */
export const Us = () => {
  const who = key('SELLER');
  return <p style={{ whiteSpace: 'pre-line' }}>{who && who.replaceAll('|', '\n') + '\n'}<a href={`mailto:${MAIL}`}>{MAIL}</a></p>;
};
