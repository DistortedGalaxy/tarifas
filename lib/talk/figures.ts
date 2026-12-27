// Figures as Greek words. Drama 3 (./drama.ts) cannot read them: «Σόλωνος 73» ends in sounds that are no language at all, in every voice, while «Σόλωνος εβδομήντα τρία» is right. ElevenLabs needs none of this.

const ONES = ['μηδέν', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'εφτά', 'οχτώ', 'εννιά', 'δέκα', 'έντεκα', 'δώδεκα', 'δεκατρία', 'δεκατέσσερα', 'δεκαπέντε', 'δεκαέξι', 'δεκαεφτά', 'δεκαοχτώ', 'δεκαεννιά'];
const TENS = ['', '', 'είκοσι', 'τριάντα', 'σαράντα', 'πενήντα', 'εξήντα', 'εβδομήντα', 'ογδόντα', 'ενενήντα'];
const HUNDREDS = ['', '', 'διακόσι', 'τριακόσι', 'τετρακόσι', 'πεντακόσι', 'εξακόσι', 'εφτακόσι', 'οχτακόσι', 'εννιακόσι'];
/** n: τρία. f: τρεις, μία, διακόσιες. m: τρεις, ένας, διακόσιοι. of: τριών, ενός. */
export type Kind = 'n' | 'f' | 'm' | 'of';
const BENT: Record<number, Record<Kind, string>> = {
  1: { n: 'ένα', f: 'μία', m: 'ένας', of: 'ενός' },
  3: { n: 'τρία', f: 'τρεις', m: 'τρεις', of: 'τριών' },
  4: { n: 'τέσσερα', f: 'τέσσερις', m: 'τέσσερις', of: 'τεσσάρων' },
  13: { n: 'δεκατρία', f: 'δεκατρείς', m: 'δεκατρείς', of: 'δεκατριών' },
  14: { n: 'δεκατέσσερα', f: 'δεκατέσσερις', m: 'δεκατέσσερις', of: 'δεκατεσσάρων' },
};
const LAST: Record<Kind, string> = { n: 'α', f: 'ες', m: 'οι', of: 'ων' };

export function words(n: number, kind: Kind = 'n'): string {
  const more = (left: number) => (left ? ' ' + words(left, kind) : '');
  if (n < 20) return BENT[n]?.[kind] ?? ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + more(n % 10);
  if (n < 200) return n === 100 ? 'εκατό' : 'εκατόν' + more(n - 100);
  if (n < 1000) return HUNDREDS[Math.floor(n / 100)] + LAST[kind] + more(n % 100);
  if (n < 2000) return 'χίλι' + LAST[kind] + more(n - 1000);
  if (n < 1e6) return words(Math.floor(n / 1000), 'f') + ' χιλιάδες' + more(n % 1000);
  if (n < 2e6) return 'ένα εκατομμύριο' + more(n - 1e6);
  return words(Math.floor(n / 1e6)) + ' εκατομμύρια' + more(n % 1e6);
}

const FIRST = ['', 'πρώτ', 'δεύτερ', 'τρίτ', 'τέταρτ', 'πέμπτ', 'έκτ', 'έβδομ', 'όγδο', 'ένατ', 'δέκατ', 'ενδέκατ', 'δωδέκατ'], TENTH = ['', 'δέκατ', 'εικοστ', 'τριακοστ', 'τεσσαρακοστ', 'πεντηκοστ', 'εξηκοστ', 'εβδομηκοστ', 'ογδοηκοστ', 'ενενηκοστ'];
const STRESSED: Record<string, string> = { ο: 'ό', ος: 'ός', ου: 'ού', η: 'ή', ης: 'ής', α: 'ά', ες: 'ές', οι: 'οί' };
/** 3ης Σεπτεμβρίου: τρίτης. */
const nth = (n: number, end: string) => {
  if (n < 13) return FIRST[n] + end;
  const ten = Math.floor(n / 10), left = n % 10;
  return TENTH[ten] + (ten > 1 ? STRESSED[end] : end) + (left ? ' ' + FIRST[left] + end : '');
};

const AGES = /^\s+(χρονών|χρόνων|ετών|ωρών|ημερών|μηνών|λεπτών|μέτρων|χιλιομέτρων|ατόμων)/, HERS = /^\s+(ώρα|μέρα|ημέρα|φορά|εβδομάδα|στροφή|νύχτα|βραδιά|χρονιά|γενιά|κούρσα|στάση|βόλτα)(?!\p{L})/u;
const kindOf = (before: string, after: string): Kind => {
  if (AGES.test(after)) return 'of';
  if (/(^|\s)(στις|τις|στη|στην)\s+$/i.test(before) || HERS.test(after) || /^\s+\p{L}+[εέ]ς(?!\p{L})/u.test(after)) return 'f';
  return /^\s+\p{L}+(οι|οί|ους|ούς)(?!\p{L})/u.test(after) ? 'm' : 'n';
};
/** 7:30, as one says it. */
const hour = (h: number, m: number) => words(h, 'f') + (!m ? '' : m === 30 ? ' και μισή' : m === 15 ? ' και τέταρτο' : ' και ' + words(m));

/** What it stumbles over as well, of what passengers say: for «ΑΦΜ» it said «αφαίο». */
const SHORT: [RegExp, string][] = [
  [/(?<!\p{L})(σ?τον) κ\.(?=\s|$)/giu, '$1 κύριο'], [/(?<!\p{L})(του) κ\.(?=\s|$)/giu, '$1 κυρίου'], [/(?<!\p{L})(της) κ\.(?=\s|$)/giu, '$1 κυρίας'], [/(?<!\p{L})(σ?την?|η) κ\.(?=\s|$)/giu, '$1 κυρία'], [/(?<!\p{L})κ\.(?=\s+\p{Lu})/gu, 'κύριος'],
  [/(?<!\p{L})π\.\s?χ\./gu, 'παραδείγματος χάρη'], [/(?<!\p{L})κ\.?λπ\.?(?!\p{L})/gu, 'και λοιπά'], [/(?<!\p{L})χλμ\.?(?!\p{L})/gu, 'χιλιόμετρα'],
  [/(?<!\p{L})ΑΦΜ(?!\p{L})/gu, 'άλφα φι μι'], [/(?<!\p{L})ΟΑΣΑ(?!\p{L})/gu, 'Οάσα'], [/(?<!\p{L})ΕΝΦΙΑ(?!\p{L})/gu, 'Ένφια'], [/(?<!\p{L})AI(?!\p{L})/gu, 'έι άι'], [/(?<=\d)G(?!\p{L})/gu, ' τζι'],
];

/** The same line without a figure in it, or a word that is not written as it is said. */
export function spelled(text: string): string {
  for (const [short, long] of SHORT) text = text.replace(short, long);
  if (!/[\d€%]/.test(text)) return text;
  return text
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1') // 1.500
    .replace(/(?<![\d:.,])([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d:.,]*\d)/g, (_, h, m) => hour(+h, +m))
    .replace(/(\d+),(\d\d)\s*(€|ευρώ)/g, (_, a, b) => `${words(+a)} ευρώ${+b ? ' και ' + words(+b) : ''}`)
    .replace(/(\d)\s*€/g, '$1 ευρώ').replace(/€\s*(\d+)/g, '$1 ευρώ').replace(/€/g, 'ευρώ')
    .replace(/\s*%/g, ' τοις εκατό')
    .replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 με ')
    .replace(/(\d+),(?=\d)/g, (_, a) => `${words(+a)} κόμμα `)
    .replace(/(\d{1,2})(ος|ου|ο|ης|ην|η|ες|οι|α)(?!\p{L})/gu, (all, n, end) => (+n ? nth(+n, end === 'ην' ? 'η' : end) : all))
    .replace(/\d+/g, (n, at: number, all: string) => {
      const before = all.slice(0, at), after = all.slice(at + n.length);
      const said = n.length > 7 || (n.length > 1 && n[0] === '0') ? [...n].map((d) => ONES[+d]).join(' ') : words(+n, kindOf(before, after)); // a telephone number goes figure by figure
      return (/\p{L}$/u.test(before) ? ' ' : '') + said + (/^\p{L}/u.test(after) ? ' ' : '');
    });
}
