// A bougatsa in the cab: whoever stops before a shop whose sign says so (street/bougatsa.js) can have one, at any hour. The driver eats it at the wheel, piece by piece (cab/bougatsa.js), the icing sugar
// goes everywhere, and for a few rides passengers say something to that. All that it does to a ride is in Smell, as with the souvlaki.
import { TALK } from '#talk';
import { bought, PRICES } from './bought.js';
import { quiet, THERE } from './carols.js';
import { choose, lines, Smell } from './souvlaki.js';

export const NEAR = 24; // metres from the middle of the cab to the door of the shop: across a wide pavement, or from the lane beside whoever has parked there
const AGAIN = 3 * 60; // seconds that whoever has just refused one is left alone, by all of them

/** What the one from the shop says. again: to a driver who has had one before, though it was somewhere else. */
export const SAY = {
  bougatsa: ['Μπουγάτσα με κρέμα; Τρία ευρώ, κομμένη.'],
  again: ['Πάλι με κρέμα; Τρία ευρώ.'],
  bougatsa_sold: ['Μη φυσήξετε. Η άχνη πάει παντού.'],
  no: ['Καλά. Το βράδυ θα τη σκέφτεστε.'],
  late: ['Σκεφτείτε το. Εδώ δεν βιαζόμαστε.'],
  left: ['Πού πάτε; Είναι ζεστή.'],
};
export const TAKE = 'Με κρέμα', REFUSE = 'Έχω φάει'; // on the buttons
export const YES = /(^| )(παιρνω|παρω|βαλ\S*|δωσ\S*|φερ\S*|κοψ\S*|πεινα\S*|κρεμα\S*|μια)( |$)/; // said to him that is a yes

/** What passengers say, as REMARKS in souvlaki.js. left: how many pieces there are. home: only where there is more than one kind of it (`snack.bougatsa` in src/cities/<id>/talk.js). */
export const REMARKS = [
  { id: 'piece', if: (is) => is.left > 1, say: ['Μπουγάτσα είναι αυτή; Να πάρω ένα κομμάτι;', 'Is that a bougatsa? May I have a piece?'], answers: [
    [['Πάρτε.', 'Go ahead.'], ['Ευχαριστώ. Πήρα το μεσαίο, με την πολλή κρέμα.', 'Thank you. I took the middle one, with the most custard.'], 1, 1],
    [['Τα έχω μετρημένα.', 'I have counted them.'], ['Το ξέρω. Τα μέτρησα κι εγώ.', 'I know. So have I.'], 0]] },
  { id: 'trousers', say: ['Έχω άχνη στο παντελόνι. Φάγατε μπουγάτσα;', 'There is icing sugar on my trousers. Did you have a bougatsa?'], answers: [
    [['Ναι, με κρέμα.', 'Yes, with custard.'], ['Καλά κάνατε. Το παντελόνι ήταν μαύρο.', 'Good for you. The trousers were black.'], 0],
    [['Χιόνι είναι.', "It's snow."], ['Χιόνι με κανέλα. Πρώτη φορά.', 'Snow with cinnamon. That is new.'], 0]] },
  { id: 'cinnamon', say: ['Μυρίζει μπουγάτσα. Κανέλα βάλατε;', 'It smells of bougatsa. Did you put cinnamon on it?'], answers: [
    [['Έβαλα.', 'I did.'], ['Ωραία. Σας εμπιστεύομαι.', 'Good. I trust you.'], 1],
    [['Όχι.', 'No.'], ['Κρίμα. Κι οδηγούσατε ωραία.', 'A pity. And you were driving so well.'], 0]] },
  { id: 'cheese', if: (is) => is.home, away: true, say: ['Στην Αθήνα η μπουγάτσα έχει μόνο κρέμα.', 'In Athens a bougatsa has custard in it, and nothing else.'], answers: [
    [['Εδώ έχει και τυρί.', 'Here there is one with cheese.'], ['Αυτό είναι τυρόπιτα.', 'That is a cheese pie.'], 0],
    [['Το ξέρω. Λυπάμαι.', 'I know. I am sorry.'], ['Ευχαριστώ. Συνηθίζεται.', 'Thank you. One gets used to it.'], 1]] },
  { id: 'dessert', tourist: true, say: ['Αυτό είναι πρωινό ή επιδόρπιο;', 'Is that breakfast or dessert?'], answers: [
    [['Πρωινό.', 'Breakfast.'], ['Κρέμα για πρωινό. Μετακομίζω εδώ.', "Custard for breakfast. I'm moving here."], 1],
    [['Επιδόρπιο.', 'Dessert.'], ["Στο ξενοδοχείο το είχαν για πρωινό. Έφαγα δύο φορές.", 'At the hotel it was breakfast. So I had it twice.'], 0]] },
];
/** A passenger who sees such a shop ahead, to a driver who has never had to do with one. */
export const TIPS = [["Εδώ έχει καλή μπουγάτσα. Σταματάτε απ' έξω και σας τη φέρνουν.", 'They have good bougatsa here. Stop outside and they bring it to you.']];
export const LINES = lines([...REMARKS, ...TIPS.map((say) => ({ say }))]);

/** Whether he comes out to a cab that has stopped there, or why not. As in souvlaki.js. */
export function may({ money, since, ...now }, has = bought) {
  if (has.slices) return 'has one';
  if (money < PRICES.bougatsa) return 'no money';
  if (since < AGAIN) return 'too soon';
  return quiet({ ...now, alone: Infinity }, THERE);
}
/** What this passenger would say to it, or undefined. */
export const remark = (is, said) => choose(REMARKS, { ...is, home: !!TALK.snack.bougatsa }, said);

/** Part of Fares, beside the one for the souvlaki, and only one of them speaks in a ride. R.sugar: for how many rides it still lay about when they got in. */
export class Sugar extends Smell {
  what = 'bougatsa';
  trace = 'sugar';
  tips = TIPS;
  shops = ['bougatsa', 'pie']; // the last yes there, and the last no
  get rides() { return bought.sugary; }
  get left() { return bought.slices; }
  get ahead() { return this.f.g.street?.bougatsa?.ahead; }
  air() { bought.sweep(); }
  take(n) { bought.slice(n); }
  pick(is) { return remark(is, bought.said); }
}
