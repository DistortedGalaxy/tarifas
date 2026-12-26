import { shared as says } from '@/lib/site';

/** What a link of ours looks like in a chat, 1200 × 630: one cab on one colour and few words, since most chats show it as small as a stamp. ?3: X and the others keep a picture by its address, so a new one gets the next number. Here and not in lib, because the city servers start again whenever something changes there (made() in deploy/up.sh). */
const card = (url: string, alt: string) => ({ url: `/icons/${url}`, width: 1200, height: 630, alt });
export const PICTURES = {
  athens: card('share.jpg?3', 'Ένα κίτρινο ταξί από ψηλά. Ταρίφας: οδηγείτε ταξί στην αληθινή Αθήνα'),
  thessaloniki: card('share-thessaloniki.jpg?2', 'Ένα μπλε ταξί δίπλα στον Λευκό Πύργο. Ταρίφας: οδηγείτε ταξί στην αληθινή Θεσσαλονίκη'),
  called: card('share-called.jpg', 'Ένα κίτρινο ταξί από ψηλά. Σας κάλεσαν ταξί, οδηγείτε εσείς'), // of the link that somebody sends to friends (app/f)
  friends: card('share-friends.jpg', 'Τρεις φίλοι δίπλα σε ένα ταξί. Φέρτε τρεις φίλους, παίρνετε πάσο για 3 μέρες'),
};

/** What a page says about itself, also when its link is shared. */
export const shared = (title: string, description: string, path: string, picture = PICTURES.athens) => says(title, description, path, picture);
