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
