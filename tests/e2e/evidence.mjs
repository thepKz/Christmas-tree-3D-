import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const round = process.argv.includes('--r5') ? 'r5' : 'r4';
const directory = `lanes/V-qa/${round}`;
const cases = round === 'r5' ? [667, 844, 1366].flatMap(width => [`r5-${width}`, `r5-font-${width}`]) :
  ['844x390', '915x412', '667x375', '390x844', '1366x768', '1920x1080',
  'passcode', 'lifecycle', 'desktop', 'background', 'social', 'control', 'slow', 'offline', 'offline1x', 'doors'];
const perf = [], results = {}, messages = new Map();
for (const name of cases) {
  const record = JSON.parse(readFileSync(`assets-src/V-qa/${round}/${name}.json`, 'utf8'));
  assert(record.completed && record.name === name, `Review incomplete run: ${name}`);
  for (const item of record.console) {
    const key = `${item.type}: ${item.text.replaceAll('\n', ' ')}`;
    if (!messages.has(key)) messages.set(key, []);
    messages.get(key).push(`${name}/${item.tab}×${item.count}`);
  }
  delete record.console;
  for (const stage of ['portraitPerf', 'explore', 'village', 'walk']) {
    if (!record[stage]) continue;
    const portrait = name === '390x844' && stage !== 'portraitPerf';
    const { width, height } = record.load;
    perf.push({ name, stage, viewport: portrait ? `${height}x${width}` : `${width}x${height}`, report: record[stage] });
    delete record[stage];
  }
  results[name] = record;
}
mkdirSync(directory, { recursive: true });
const log = [...messages.entries()].map(([key, where]) => `${key}\n  ${where.join(', ')}`);
writeFileSync(`${directory}/console.log`, log.join('\n') + '\n');
writeFileSync(`${directory}/perf.json`, JSON.stringify(perf, null, 2) + '\n');
writeFileSync(`${directory}/flows.json`, JSON.stringify(results, null, 2) + '\n');
console.log(`${cases.length} runs, ${perf.length} reports, ${messages.size} unique console/network messages`);
