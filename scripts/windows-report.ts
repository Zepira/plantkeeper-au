/* Prints each plant's computed planting window for the reference stations. Run: npm run windows */
import { PLANTS } from '../src/data/catalogue';
import { windows, windowWords, zoneOf } from '../src/domain/windows';
import { STATIONS } from '../src/data/climate';

for (const c of Object.values(STATIONS)) {
  console.log(`\n${c.place} (${zoneOf(c)})`);
  for (const p of PLANTS) console.log(`  ${p.name.padEnd(12)} ${windowWords(windows(p, c))}`);
}
