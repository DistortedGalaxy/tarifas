import { shared as says } from '@/lib/site';

/** What a link of ours looks like in a chat, 1200 × 630: the front of a cab with the real view through its windscreen, and few words, since most chats show it as small as a stamp. ?3: X and the others keep a picture by its address, so a new one gets the next number. Here and not in lib, because the city servers start again whenever something changes there (made() in deploy/up.sh). */
const card = (url: string, alt: string) => ({ url: `/icons/${url}`, width: 1200, height: 630, alt });
export const PICTURES = {
  athens: card('share.jpg?3', 'Ταρίφας: κίτρινο ταξί, και στο παρμπρίζ του η Αιόλου με την Ακρόπολη, όπως τη βλέπει ο οδηγός'),
  thessaloniki: card('share-thessaloniki.jpg?2', 'Ταρίφας: μπλε ταξί, και στο παρμπρίζ του η Νίκης με τον Λευκό Πύργο, όπως τη βλέπει ο οδηγός'),
  called: card('share-called.jpg', 'Σας κάλεσαν ταξί. Οδηγείτε εσείς. Κίτρινο ταξί, και στο παρμπρίζ του η Αθήνα από τη θέση του οδηγού'), // of the link that somebody sends to friends (app/f)
  friends: card('share-friends.jpg', 'Φέρτε τρεις φίλους, παίρνετε πάσο για 3 μέρες. Κίτρινο ταξί, και στο παρμπρίζ του η Αθήνα από τη θέση του οδηγού'),
};

/** What a page says about itself, also when its link is shared. */
export const shared = (title: string, description: string, path: string, picture = PICTURES.athens) => says(title, description, path, picture);
