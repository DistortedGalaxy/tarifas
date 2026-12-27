// The post at a petrol station with the price of today on it: what is painted once, in the signs of its piece of the map (station.js), and where the red digits go that change (street/petrol.js).
import { type } from './letters.js';

/** Its board: half as wide and half as high as it is, how high its middle hangs, and half of how thick it is. */
export const TOTEM = { hw: 0.8, hh: 1.5, y: 3.35, thick: 0.13 };
/** The two rows: how high the middle of the digits is, from the middle of the board. */
export const ROWS = [0.16, -0.98];
/** One digit: how wide and high it is, from one to the next, how thick its strokes are, where the first of the four is, and how much room the point takes behind that. */
export const DIGIT = { w: 0.23, h: 0.44, step: 0.335, thick: 0.052, from: -0.53, point: 0.085 };

/** Which of its seven strokes each digit from 0 to 9 has: across at the top, in the middle, at the bottom, and up and down on the left and the right, above and below. */
export const STROKES = ['1011111', '0000101', '1110110', '1110101', '0101101', '1111001', '1111011', '1000101', '1111111', '1111101'];

/** What is painted on it, once for both sides. col: that of the station. */
export function paintTotem(g, W, H, col, cream) {
  const X = (x) => W / 2 + (x / TOTEM.hw) * (W / 2), Y = (y) => H / 2 - (y / TOTEM.hh) * (H / 2), m = W / 2 / TOTEM.hw;
  g.fillStyle = col, g.fillRect(0, 0, W, H);
  // a petrol pump, as on the road signs
  g.fillStyle = cream;
  const p = (x, y, w, h) => g.fillRect(X(x), Y(y), w * m, h * m);
  p(-0.21, 1.36, 0.27, 0.46), p(-0.26, 0.92, 0.37, 0.05);
  g.fillStyle = col, p(-0.165, 1.31, 0.18, 0.14);
  g.strokeStyle = cream, g.lineWidth = 0.035 * m, g.lineJoin = g.lineCap = 'round';
  g.beginPath(), g.moveTo(X(0.06), Y(1.1)), g.lineTo(X(0.13), Y(1.1)), g.lineTo(X(0.13), Y(0.96)), g.lineTo(X(0.21), Y(0.96)), g.lineTo(X(0.21), Y(1.22)), g.lineTo(X(0.13), Y(1.33)), g.stroke();
  [['ΑΠΛΗ 95', ROWS[0]], ['PREMIUM 100', ROWS[1]]].forEach(([word, y]) => {
    g.fillStyle = '#0b0c0d', g.fillRect(X(-0.71), Y(y + 0.31), 1.42 * m, 0.62 * m);
    g.fillStyle = cream, g.textAlign = 'center', g.textBaseline = 'alphabetic', g.font = type('plain', 0.2 * m);
    g.fillText(word, W / 2, Y(y + 0.375), W - 14);
  });
}
