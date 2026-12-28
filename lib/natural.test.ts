import assert from 'node:assert/strict';
import { test } from 'node:test';
import { natural, naturally } from './talk/natural';

const SAID: [string, string][] = [
  ['Στρίψτε στον χάρτη, στην πρίζα, στον τόνο.', 'Στρίψτε στο χάρτη, στη μπρίζα, στο ντόνο.'],
  ['Στην Πλάκα, στην Καλλιθέα ή στον Ταύρο;', 'Στη Μπλάκα, στη Γκαλλιθέα ή στο Νταύρο;'],
  ['Δεν πειράζει, δεν θέλω. Μην το λέτε.', 'Δε μπειράζει, δε θέλω. Μη ντο λέτε.'],
  ['Έναν καφέ στην μπανιέρα.', 'Ένα γκαφέ στη μπανιέρα.'],
  ['Στην Τσιμισκή, στην τσάντα, στην Ξάνθου.', 'Στη Τζιμισκή, στη τζάντα, στη Ξάνθου.'],
  ['στην Πτολεμαίων', 'στη Πτολεμαίων'],
];
const SAME = ['Στον ουρανό, στην Αθήνα, δεν είναι.', 'Τον βλέπω. Τον λένε Θανάση, τον ψάχνουν.', 'στην ΚΤΕΛ', 'Έναν και καλό.', 'Δεν, πάω.', 'των πελατών, παιδεν ποτέ', 'στην 3η', 'Σεπτέμβριος τώρα'];

test('the voice reads what is said, and not what is written', () => {
  for (const [written, said] of SAID) assert.equal(natural(written), said);
  for (const line of SAME) assert.equal(natural(line), line);
  for (const [, said] of SAID) assert.equal(natural(said), said, 'twice is the same as once');
});
test('wherever a live line is cut, it is said as if it were whole', () => {
  const line = [...SAID.map(([l]) => l), ...SAME].join(' '), whole = natural(line);
  for (let n = 1; n < 30; n++) {
    const g = naturally();
    let said = '';
    for (let i = 0; i < line.length; i += n) said += g.more(line.slice(i, i + n));
    assert.equal(said + g.end(), whole, `pieces of ${n}`);
  }
  const g = naturally();
  assert.equal(g.more('Καλά. Πάμε στην πλ'), 'Καλά. Πάμε ', 'only the last words wait');
});
