// The voice reads every letter that is written, and Greek is not said as it is written: «στην πρίζα» is «στη μπρίζα» to everybody, and «στον χάρτη» is «στο χάρτη». So the voices, recorded or live, are given it the way it is said. What stands on the screen stays as it is.
const LETTER = 'Α-Ωα-ωΆ-Ώά-ώϊϋΐΰ';
/** Before these they lose their last letter, and what follows is voiced. */
const VOICED: Record<string, string> = { κ: 'γκ', π: 'μπ', τ: 'ντ' };
/** «τον» and «έναν» are also him, and there the ν is what tells him from it: «τον βλέπω» is not «το βλέπω». So before a verb it stays, unless the next sound swallows it anyway. */
const VERB = /(ω|ώ|εις|είς|ει|εί|ουμε|ούμε|ετε|είτε|άτε|ουν|ούν|άει|άς|άμε|άνε|ησα|ισα|αψα|εψα|ασα|ησε|ισε|αψε|εψε|ασε|ηκα|ηκε|ηκαν|αμε|ατε|αν|νε)$/;
const HARD = /^[κπ]τ/; // «στην Πτολεμαίων»: nobody can voice only the first of these
const HIM = /^(τον|έναν|αυτόν|εκείνον)$/i;
const WORDS = 'τον|την|στον|στην|έναν|δεν|μην|αυτόν|αυτήν|εκείνον|εκείνην';
const FIRST = new RegExp(`(?<![${LETTER}])(${WORDS}) (?=([${LETTER}]+))`, 'giu');
const OPEN = new RegExp(`(?<![${LETTER}])(?:(?:${WORDS}) )?[${LETTER}]*$`, 'iu');

/** One line, as it is said. */
export function natural(text: string) {
  return text.replace(FIRST, (all, word: string, next: string) => {
    const low = next.toLowerCase();
    if (/^[αεηιουωάέήίόύώϊϋΐΰ]/.test(low) || low === 'και' || (next.length > 1 && next === next.toUpperCase())) return all; // ΚΤΕΛ is read by its letters
    const said = word.slice(0, -1) + ' ';
    if (low.startsWith('τσ')) return said + '\0'; // «στη Τζιμισκή»
    if (VOICED[low[0]] && !/^(μπ|ντ|γκ|τζ)/.test(low) && !HARD.test(low)) return said + '\0';
    return HIM.test(word) && VERB.test(low) ? all : said;
  }).replace(/\0(τσ)/giu, (_, c: string) => c[0] + 'ζ').replace(new RegExp(`\\0([${LETTER}])`, 'gu'), (_, c: string) => {
    const v = VOICED[c.toLowerCase()];
    return c === c.toLowerCase() ? v : v[0].toUpperCase() + v[1];
  });
}

/** The same for a line that comes piece by piece: what is not yet sure waits for the next piece, a word or two. */
export function naturally() {
  let rest = '';
  return {
    more(bit: string) {
      const all = rest + bit, at = OPEN.exec(all)!.index;
      rest = all.slice(at);
      return natural(all.slice(0, at));
    },
    end() {
      const last = natural(rest);
      rest = '';
      return last;
    },
  };
}
