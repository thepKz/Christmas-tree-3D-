import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');

// Regression guard (21/12): a load-time reshape moved garment vertices by height thresholds. It turned her hoodie into
// a box with sleeves hanging from mid-chest and widened the shoulder joints by 3 cm. Garments must stay as authored in
// VRoid/Blender; fixes belong in the source model, never in a per-vertex pass at load.
test('VRoid garments are not reshaped vertex by vertex at load', () => {
  for (const file of ['./studio.ts', './index.ts', './body.ts']) {
    const source = read(file);
    assert.doesNotMatch(source, /position\.set[XYZ]\(/, `${file} moves mesh vertices`);
    assert.doesNotMatch(source, /fitLayers|SHOULDER_SHIFT|squareShoulders/, `${file} brings back the old reshape`);
  }
});

test('relaxed hands curl every finger, distal joints included', () => {
  const body = read('./body.ts');
  assert.match(body, /\['Proximal', 'Intermediate', 'Distal'\]/);
  const curl = body.match(/index \? \(([\d.]+) \+ ([\d.]+) \* index\)/);
  assert.ok(curl, 'finger curl formula missing');
  assert.ok(Number(curl[1]) + Number(curl[2]) >= .3, 'index finger nearly straight: hands read as flat cut-outs');
});

// Garment detail (lapels, buttons, pocket flaps, ribbed cuffs/hem, pocket) is real geometry built in Blender by
// tools/blender/garments/build.py. It must ship for both characters and be a valid skinned GLB.
test('garment detail geometry ships for both characters', () => {
  for (const who of ['her', 'him']) {
    const bytes = readFileSync(new URL(`../../../public/characters/vrm/${who}-detail.glb`, import.meta.url));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    assert.equal(view.getUint32(0, true), 0x46546c67, `${who}-detail.glb is not a GLB`);
    const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + view.getUint32(12, true))));
    assert.ok(json.skins?.length, `${who}-detail.glb has no skin`);
    assert.ok(!json.images?.length, `${who}-detail.glb carries textures; it must reuse the garment atlas`);
  }
});

// 21/12: rings authored around a rest-pose arm axis (cuffs) took mixed forearm/hand weights and stood off the wrist
// or boxed the forearm when posed. Sleeve ends are fixed in the shell (sleeves.py) instead; no arm-axis rings.
test('garment build adds no rings around the arm axis', () => {
  const build = readFileSync(new URL('../../../tools/blender/garments/build.py', import.meta.url), 'utf8');
  const calls = build.split('\n').filter(line => /^\s*ring\(/.test(line));
  for (const line of calls) assert.ok(!/\(1, 0, 0\)/.test(line), `arm-axis ring still built: ${line.trim()}`);
});

// Her shipped model is VRoid's reduced export, whose sleeves are saw-toothed in the rest pose. The offline
// correction table must ship, be well-formed and stay a gentle fix (no vertex moved more than 2 cm).
test('her sleeve correction table ships and is bounded', () => {
  const bytes = readFileSync(new URL('../../../public/characters/vrm/her-sleeves.bin', import.meta.url));
  assert.equal(bytes.byteLength % 36, 0);
  const rows = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.ok(rows.length / 9 > 100, 'too few sleeve vertices corrected');
  for (let row = 0; row < rows.length; row += 9) {
    const moved = Math.hypot(rows[row + 3] - rows[row], rows[row + 4] - rows[row + 1], rows[row + 5] - rows[row + 2]);
    assert.ok(moved <= .0201, `vertex moved ${moved} m`);
    assert.ok(Math.abs(Math.hypot(rows[row + 6], rows[row + 7], rows[row + 8]) - 1) < .01, 'normal not unit');
  }
});
