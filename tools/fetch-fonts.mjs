import { mkdir, readFile, writeFile } from 'node:fs/promises';

const mode = process.argv[2] ?? '--check';
if (!['--check', '--download'].includes(mode)) throw new Error('Use --check or --download');

const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const href = index.match(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^" ]+)"/)?.[1];
if (!href) throw new Error('Google Fonts CSS2 link missing in index.html');
const directory = new URL('../public/fonts/', import.meta.url);
const agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function request(url) {
  const response = await fetch(url, { headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
}

const response = await request(href.replaceAll('&amp;', '&'));
const css = await response.text();
const entries = new Map();
const families = new Set();
for (const [block, subset] of css.matchAll(/\/\* (vietnamese|latin) \*\/\s*@font-face\s*\{[^}]+\}/g)) {
  const family = block.match(/font-family: '([A-Za-z ]+)'/)?.[1];
  const style = block.match(/font-style: (normal|italic);/)?.[1];
  const weight = block.match(/font-weight: (\d+);/)?.[1];
  const url = block.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\) format\('woff2'\)/)?.[1];
  if (!family || !style || !weight || !url || !block.includes('unicode-range:') || !block.includes('font-display: swap')) {
    throw new Error(`Unexpected CSS2 response for ${family} (${subset})`);
  }
  const slug = family.toLowerCase().replaceAll(' ', '');
  const file = `${slug}-${style}-${weight}-${subset}.woff2`;
  families.add(slug);
  entries.set(file, { url, rule: block.replace(url, `./${file}`) });
}
const faces = ['bevietnampro-normal-400', 'bevietnampro-normal-500', 'cormorantgaramond-normal-600',
  'cormorantgaramond-italic-600', 'greatvibes-normal-400'];
for (const face of faces) {
  for (const subset of ['latin', 'vietnamese']) {
    if (!entries.has(`${face}-${subset}.woff2`)) throw new Error(`Missing ${face} ${subset}`);
  }
}
if (entries.size !== faces.length * 2) throw new Error('Unexpected extra faces in CSS2 response');
console.log(`CSS2: ${faces.length} faces, ${entries.size} WOFF2 rules (latin + vietnamese)`);

if (mode === '--download') {
  await mkdir(directory, { recursive: true });
  for (const family of families) {
    const license = await request(`https://raw.githubusercontent.com/google/fonts/main/ofl/${family}/OFL.txt`);
    await writeFile(new URL(`${family}-OFL.txt`, directory), await license.text());
  }
  for (const [file, { url }] of entries) {
    const bytes = Buffer.from(await (await request(url)).arrayBuffer());
    if (bytes.toString('ascii', 0, 4) !== 'wOF2' || bytes.length < 48 || bytes.readUInt32BE(8) !== bytes.length) {
      throw new Error(`Invalid WOFF2: ${file}`);
    }
    await writeFile(new URL(file, directory), bytes);
  }
  const sheet = Array.from(entries.values(), entry => entry.rule).join('\n\n');
  await writeFile(new URL('fonts.css', directory), `${sheet}\n`);
  console.log('Ready: public/fonts/fonts.css and OFL notices. index.html unchanged.');
} else {
  console.log('Check only. No font files downloaded or written.');
}
