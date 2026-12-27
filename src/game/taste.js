// In which of the two ways the driver wants to hear passengers, if they have said so in the menu (ui/options.js): A or B. What those are only the server knows (lib/drama.ts), and what somebody hears who has said nothing.
const STORE = 'tarifas-voices';
let { pick = null, rides = 0 } = {};
try {
  ({ pick = null, rides = 0 } = JSON.parse(localStorage.getItem(STORE)) || {});
} catch {} // no storage, or nonsense in it: nothing was chosen
if (pick !== 'A' && pick !== 'B') pick = null;
const keep = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify({ pick, rides }));
  } catch {}
};

export const taste = {
  get pick() {
    return pick;
  },
  /** With how many passengers they have heard this one. */
  get rides() {
    return rides;
  },
  choose(to) {
    pick = to, rides = 0;
    keep();
  },
  heard() {
    rides++;
    keep();
  },
};
