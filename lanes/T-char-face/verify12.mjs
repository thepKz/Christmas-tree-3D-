import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { io, sharp, snapshot } from '../../tools/vrm/codec.mjs';
import { context, parseVrm, totals } from '../../tools/vrm/runtime.mjs';

const { tuneMToon } = await import('../../src/character/mtoon.ts');
const baseline = 'c6e7ca7';

async function inspect(bytes) {
  const { json, resources } = await io.binaryToJSON(bytes);
  const blocks = json.bufferViews.map(view => {
    const block = view.extensions?.EXT_meshopt_compression ?? view;
    assert.equal(block.buffer, 0);
    const chunk = resources['@glb.bin'].subarray(block.byteOffset, block.byteOffset + block.byteLength);
    assert.equal(chunk.length, block.byteLength);
    delete block.byteOffset;
    return chunk;
  });
  delete json.buffers[0].byteLength;
  return { json, blocks };
}

for (const who of ['her', 'him']) {
  const file = `public/characters/vrm/${who}.vrm`;
  const original = execFileSync('git', ['show', `${baseline}:${file}`], { maxBuffer: 3_000_000 });
  const output = await readFile(file);
  assert.ok(output.length <= 3_000_000);
  assert.deepEqual(await snapshot(output), await snapshot(original));
  const before = await inspect(original), after = await inspect(output);
  const changed = [];
  for (const [index, chunk] of after.blocks.entries()) {
    if (Buffer.compare(before.blocks[index], chunk) === 0) continue;
    if (index === 1) {
      const decode = bytes => sharp(bytes).ensureAlpha().raw().toBuffer();
      assert.equal(Buffer.compare(await decode(chunk), await decode(before.blocks[index])), 0, 'Emissive pixels changed');
      console.log('emissive WebP', before.blocks[index].length, '->', chunk.length, 'bytes, decoded pixels identical');
    }
    changed.push(index);
    for (const { json } of [before, after]) delete json.bufferViews[index].byteLength;
  }
  assert.deepEqual(changed.filter(index => index !== 1), [0, 3, 7, 10]);
  assert.deepEqual(after.json, before.json);
  console.log(who, 'metadata, snapshot OK; identical', after.blocks.length - changed.length,
    '/', after.blocks.length, 'views; delta', changed, 'sha256', createHash('sha256').update(output).digest('hex'));
  for (const { bufferView } of after.json.images) {
    const image = sharp(after.blocks[bufferView]);
    const { width, height, format } = await image.metadata();
    assert.equal(format, 'webp');
    if (changed.includes(bufferView)) {
      const size = [0, 7].includes(bufferView) ? 2048 : 1024;
      assert.equal(width, size);
      assert.equal(height, size);
      console.log(bufferView, width, height, after.blocks[bufferView].length);
      if (process.argv.includes('--maps')) {
        const work = 'assets-src/T-char-face/t12';
        await mkdir(work, { recursive: true });
        await image.png().toFile(`${work}/${who}-final${bufferView}.png`);
      }
    } else assert.ok(Math.max(width, height) <= 1024);
  }
  for (const tier of [0, 1, 2]) {
    const stats = [];
    for (const bytes of [original, output]) {
      const rig = await parseVrm(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), who, context(tier));
      tuneMToon(rig.root, who);
      stats.push(totals(rig.root));
      rig.dispose();
    }
    assert.deepEqual(stats[0], stats[1]);
    console.log('tier', tier, 'before=after', stats[0]);
  }
}
