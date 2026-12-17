import { readFile, readdir, stat, utimes, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const files = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && !/\.(br|gz)$/i.test(entry.name))
  .map(entry => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/')).sort();

const config = await readFile(join(root, 'gift/config.json'), 'utf8');
let gift;
try { gift = JSON.parse(config); } catch { throw new Error('Invalid JSON in gift/config.json'); }
if (!Array.isArray(gift?.letter) || !gift.letter.length || !gift.letter.every(line => typeof line === 'string') ||
    typeof gift.fromName !== 'string' || (gift.passcode !== undefined && typeof gift.passcode !== 'string') ||
    !Array.isArray(gift.memories) || !gift.memories.every(item => item?.src && ['image', 'video'].includes(item.type))) {
  throw new Error('Invalid gift/config.json');
}
const media = gift.memories.flatMap(item => [item.src, item.poster]).concat(gift.music);
if (media.some(name => name && !files.includes(`gift/${name}`))) throw new Error('Missing file referenced by gift/config.json');

await import('./stamp-sw.mjs');
const sizes = new Map();
const total = [0, 0, 0];
let count = 0;
for (const path of files) {
  const name = join(root, path);
  const { size, mtime } = await stat(name);
  const folder = path.includes('/') ? path.split('/')[0] : '.';
  sizes.set(folder, (sizes.get(folder) ?? 0) + size);
  total[0] += size;
  if (path.startsWith('gift/') || !/\.(?:html|js|mjs|css|svg|json|webmanifest|wasm|gltf)$/i.test(path)) continue;
  const data = await readFile(name);
  const gzip = gzipSync(data, { level: 9 });
  const brotli = brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
  for (const [suffix, compressed] of [['.gz', gzip], ['.br', brotli]]) {
    await writeFile(name + suffix, compressed);
    await utimes(name + suffix, mtime, mtime);
  }
  total[1] += gzip.length;
  total[2] += brotli.length;
  count++;
}
const mb = bytes => (bytes / 1e6).toFixed(3);
console.log('MB (original):', [...sizes].map(([folder, size]) => `${folder}=${mb(size)}`).join(' '));
console.log(`${files.length} files, ${count} pairs | bytes: original=${total[0]} gzip=${total[1]} br=${total[2]} disk=${total[0] + total[1] + total[2]}`);
