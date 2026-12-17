// Gate: user-visible text must not contain U+00B7 (·) or U+2014 (—).
// Scans string/template literals in src/**/*.ts, text nodes in index.html, and public/gift/config.json.
import fs from 'node:fs';
import path from 'node:path';

const BAD = /[·—]/;
const hits = [];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);

for (const file of walk('src').filter((f) => /\.(ts|css)$/.test(f))) {
  const src = fs.readFileSync(file, 'utf8');
  // string literals only: '...', "...", `...` (comments are allowed to use any punctuation)
  const re = file.endsWith('.css') ? /content\s*:\s*(["'])(.*?)\1/g : /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  for (const m of src.matchAll(re)) if (BAD.test(m[2])) {
    hits.push(`${file}:${src.slice(0, m.index).split('\n').length}: ${m[2].slice(0, 70)}`);
  }
}
const html = fs.readFileSync('index.html', 'utf8').replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '');
html.split('\n').forEach((l, i) => { if (BAD.test(l)) hits.push(`index.html:${i + 1}: ${l.trim().slice(0, 70)}`); });
const cfg = fs.readFileSync('public/gift/config.json', 'utf8');
cfg.split('\n').forEach((l, i) => { if (BAD.test(l)) hits.push(`public/gift/config.json:${i + 1}: ${l.trim().slice(0, 70)}`); });

if (hits.length) { console.error(`check-dau: ${hits.length} hit(s)\n` + hits.join('\n')); process.exit(1); }
console.log('check-dau: 0 hits');
