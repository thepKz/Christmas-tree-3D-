import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const paths = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile() && !/\.(md|br|gz)$/i.test(file.name))
  .map(file => join(file.parentPath, file.name).slice(root.length).replaceAll('\\', '/'))
  .filter(path => /^(?:(assets|models|textures|sound|characters|wardrobe|gift|icons|ui)\/|manifest\.webmanifest$)/.test(path)).sort();
if (!paths.some(path => path.startsWith('assets/'))) throw new Error('Build dist/ first');
const hash = createHash('sha256').update(source);
for (const path of ['index.html', ...paths]) {
  hash.update(path);
  for await (const chunk of createReadStream(join(root, path))) hash.update(chunk);
}
const id = hash.digest('hex').slice(0, 20);
const release = JSON.stringify({ id, paths: paths.map(path => path.split('/').map(encodeURIComponent).join('/').replaceAll('%40', '@')) });
await writeFile(join(root, 'sw.js'), source.replace('const release = null;', () => `const release = ${release};`));
console.log(`sw ${id}: index.html + ${paths.length} resources`);
