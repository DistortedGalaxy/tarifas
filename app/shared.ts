import { shared as says } from '@/lib/site';

/** What a link of ours looks like in a chat, 1200 × 630: the game on a phone and a laptop and few words, since most chats show it as small as a stamp. ?3: X and the others keep a picture by its address, so a new one gets the next number. Here and not in lib, because the city servers start again whenever something changes there (made() in deploy/up.sh). */
const card = (url: string, alt: string) => ({ url: `/icons/${url}`, width: 1200, height: 630, alt });
export const PICTURES = {
  athens: card('share.jpg?3', 'Το παιχνίδι σε κινητό και υπολογιστή: πίσω από το τιμόνι ενός ταξί στην Αιόλου, μπροστά η Ακρόπολη'),
  thessaloniki: card('share-thessaloniki.jpg?2', 'Το παιχνίδι σε κινητό και υπολογιστή: πίσω από το τιμόνι ενός ταξί στη Νίκης, μπροστά ο Λευκός Πύργος'),
  called: card('share-called.jpg', 'Σας κάλεσαν ταξί. Οδηγείτε εσείς. Το παιχνίδι σε κινητό και υπολογιστή'), // of the link that somebody sends to friends (app/f)
  friends: card('share-friends.jpg', 'Φέρτε τρεις φίλους, παίρνετε πάσο για 3 μέρες. Το παιχνίδι σε κινητό και υπολογιστή'),
};

/** What a page says about itself, also when its link is shared. */
export const shared = (title: string, description: string, path: string, picture = PICTURES.athens) => says(title, description, path, picture);
