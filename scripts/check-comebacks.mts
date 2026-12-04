// Run: node scripts/check-comebacks.mts  (Node 22.18+/24 strips TS types natively)
import { COMEBACKS, pickComeback } from '../src/lib/comebacks.ts';

const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exit(1);
};
if (COMEBACKS.length !== 15) fail(`expected 15 comebacks, got ${COMEBACKS.length}`);
if ((COMEBACKS as readonly string[]).includes('Five more minutes')) fail('"Five more minutes" must not be used');
if (!(COMEBACKS as readonly string[]).includes('Alright, alright')) fail('"Alright, alright" missing');
let prev: string | null = null;
const seen = new Set<string>();
for (let i = 0; i < 100_000; i++) {
  const c = pickComeback(prev);
  if (c === prev) fail(`repeat at ${i}: ${c}`);
  seen.add(c);
  prev = c;
}
if (seen.size !== 15) fail(`only ${seen.size} labels ever picked`);
// Edge: rand() → 0.999999 and 0 stay in range
if (!pickComeback('Stop it', () => 0.9999999) || pickComeback('Stop it', () => 0) === 'Stop it') fail('edge');
console.log('OK: 15 comebacks, no repeats in 100k picks, all labels reachable');
