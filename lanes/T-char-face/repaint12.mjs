import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { io, pack, sharp } from '../../tools/vrm/codec.mjs';
import { optimize } from '../../tools/vrm/optimize.mjs';

const art = join(import.meta.dirname, 'paint12');
const work = 'assets-src/T-char-face/t12';
const layouts = [
  ['her', 'her-lite2.vrm', '2cf173a2ec0cb5d2bb1326b0e44ac04e6f73983cf72a6b78407cd50c4acadb7b'],
  ['him', 'him-lite.vrm', 'ba05aa6946d79c4e2724e6341acab015fbe3147dfb7be0b672a37d895e6f35d1'],
];

function views({ json, resources }) {
  return json.bufferViews.map(({ byteOffset = 0, byteLength }) =>
    resources['@glb.bin'].subarray(byteOffset, byteOffset + byteLength));
}

async function repaint(who, file, checksum) {
  const source = await readFile(join('assets-src/vroid', file));
  assert.equal(createHash('sha256').update(source).digest('hex'), checksum, `Check UV layout of ${file}`);
  const asset = await io.binaryToJSON(source);
  const { json } = asset;
  const chunks = views(asset);
  const maps = { face: 0, faceShade: 7, body: 3, bodyShade: 10 };
  const prefix = join(work, who);
  for (const [name, index] of Object.entries(maps)) {
    await writeFile(`${prefix}-${name}.png`, chunks[json.images[index].bufferView]);
  }
  await sharp(join(art, `${who}.svg`)).png().toFile(`${prefix}-ink.png`);
  execFileSync('python', [join(art, 'paint.py'), prefix, who], { stdio: 'inherit' });
  for (const [name, index] of Object.entries(maps)) {
    chunks[json.images[index].bufferView] = await readFile(`${prefix}-${name}-paint.png`);
  }

  const binary = [];
  let offset = 0;
  for (const [index, bytes] of chunks.entries()) {
    Object.assign(json.bufferViews[index], { byteOffset: offset, byteLength: bytes.length });
    const padding = (4 - bytes.length % 4) % 4;
    binary.push(bytes, Buffer.alloc(padding));
    offset += bytes.length + padding;
  }
  json.buffers[0].byteLength = offset;
  const { output, after, vrm } = await optimize(pack(json, Buffer.concat(binary)), 2048);
  assert.ok(output.length <= 3_000_000, `${file} exceeds 3 MB`);
  const optimized = await io.binaryToJSON(output);
  const packed = views(optimized);
  let textureBytes = 0;
  for (const [index, image] of optimized.json.images.entries()) {
    const bytes = packed[image.bufferView];
    textureBytes += bytes.length;
    const { width, height } = await sharp(bytes).metadata();
    if ([maps.face, maps.faceShade].includes(index)) assert.deepEqual([width, height], [2048, 2048]);
    else assert.ok(Math.max(width, height) <= 1024);
    if ([maps.body, maps.bodyShade].includes(index)) assert.deepEqual([width, height], [1024, 1024]);
  }
  console.log(who, after, textureBytes, 'image bytes,', vrm.expressions.length, 'expressions,', vrm.springs.length, 'joints');
  await writeFile(`${prefix}.vrm`, output);
  return { who, output, textureBytes };
}

await mkdir(work, { recursive: true });
const pair = [];
for (const layout of layouts) pair.push(await repaint(...layout));
assert.ok(pair[0].textureBytes + pair[1].textureBytes <= 2_500_000);
if (process.argv.includes('--ship')) {
  for (const { who, output } of pair) await writeFile(`public/characters/vrm/${who}.vrm`, output);
}
