import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { io, pack, sharp } from './codec.mjs';
import { fixture } from './fixture.mjs';
import { mergeMaterials, optimize } from './optimize.mjs';
import { context, loadVrmCharacter, parseVrm, stage, totals } from './runtime.mjs';

const bytes = await fixture();
const array = buffer => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length);

test('VRM 1: keep bindings and decoded accessor values, resize to WebP, compress geometry, reload', async () => {
  const { before, after, vrm, output } = await optimize(bytes);
  assert.ok(after.bytes < before.bytes);
  assert.equal(after.triangles, before.triangles);
  assert.equal(after.calls, before.calls);
  assert.equal(vrm.humanoid.length, 55);
  assert.equal(vrm.springs.length, 9);
  assert.deepEqual(vrm.expressions, ['blink', 'happy', 'shy', 'surprised']);
  const { json, resources } = await io.binaryToJSON(output);
  assert.deepEqual(json.extensions, (await io.binaryToJSON(bytes)).json.extensions);
  assert.ok(json.extensionsRequired.includes('EXT_meshopt_compression'));
  for (const image of json.images) {
    const { byteOffset, byteLength } = json.bufferViews[image.bufferView];
    const info = await sharp(resources['@glb.bin'].subarray(byteOffset, byteOffset + byteLength)).metadata();
    assert.equal(info.format, 'webp');
    assert.ok(Math.max(info.width, info.height) <= 1024);
  }
  const rig = await parseVrm(array(output), 'her', context(2));
  assert.equal(rig.version, '1');
  rig.dispose();
  await assert.rejects(optimize(output), /original/);
  await assert.rejects(optimize(bytes, 4096), /Face size/);
});

test('desktop preserves 2048 face and caps clothing at 1024, mobile caps both', async () => {
  const { json, resources } = await io.binaryToJSON(bytes);
  const texture = await sharp({ create: { width: 2304, height: 128, channels: 3, background: '#872438' } }).png().toBuffer();
  let data = Buffer.from(resources['@glb.bin']);
  for (const image of json.images) {
    const byteOffset = (data.length + 3) & ~3;
    json.bufferViews[image.bufferView] = { buffer: 0, byteOffset, byteLength: texture.length };
    data = Buffer.concat([data, Buffer.alloc(byteOffset - data.length), texture]);
  }
  json.buffers[0].byteLength = data.length;
  for (const limit of [1024, 2048]) {
    const { output } = await optimize(pack(json, data), limit);
    const rig = await parseVrm(array(output), 'her', context(2));
    const width = name => [rig.root.getObjectByName(name).material].flat()[0].map.image.width;
    assert.equal(width('herBody'), 1024);
    assert.equal(width('Face'), limit);
    rig.dispose();
  }
});

test('deduplicate only identical materials outside expression bindings', () => {
  const json = {
    extensions: { VRMC_vrm: { expressions: { preset: { happy: { materialColorBinds: [{ material: 1 }] } } } } },
    materials: [{}, {}, {}, {}], meshes: [{ primitives: [0, 1, 2, 3].map(material => ({ material })) }],
  };
  mergeMaterials(json);
  assert.equal(json.materials.length, 3);
  assert.deepEqual(json.meshes[0].primitives.map(primitive => primitive.material), [0, 1, 2, 2]);
});

test('production: subdirectory, valid GLB, 404, SPA HTML, truncated or wrong GLB, offline and abort', async testCase => {
  const fetchBlob = globalThis.fetch;
  let next;
  testCase.mock.method(globalThis, 'fetch', (url, options) => {
    if (String(url).startsWith('blob:')) return fetchBlob(url, options);
    return next(url, options);
  });
  const ctx = context(0);
  let path;
  next = url => { path = url; return new Response(bytes); };
  const rig = await loadVrmCharacter('him', ctx);
  assert.equal(path, '/gift/characters/vrm/him.vrm');
  assert.equal(rig?.version, '1');
  rig.dispose();
  for (const response of [new Response(null, { status: 404 }), new Response('HTML', { headers: { 'content-type': 'text/html' } }),
    new Response(bytes.subarray(0, 24)), new Response('x'.repeat(80))]) {
    next = () => response;
    assert.equal(await loadVrmCharacter('her', ctx), null);
  }
  next = () => { throw new TypeError('offline'); };
  assert.equal(await loadVrmCharacter('her', ctx), null);
  await assert.rejects(loadVrmCharacter('her', ctx, AbortSignal.abort()), { name: 'AbortError' });
});

for (const tier of [0, 1, 2]) test(`preview: animation, face, spring pose and draw budget, tier ${tier}`, async () => {
  const ctx = context(tier);
  const studio = stage(ctx);
  const rig = await parseVrm(array(bytes), 'her', ctx);
  studio.mount(rig);
  const pose = () => {
    ctx.uniforms.uTime.value += 1 / 60;
    const state = studio.update(1 / 60);
    studio.object.updateMatrixWorld(true);
    return state;
  };
  assert.equal(pose(), 'idle');
  const budget = totals(studio.object);
  console.log(`tier ${tier}`, budget);
  assert.ok(budget.calls <= 6 && budget.triangles <= 25000);
  assert.deepEqual(budget, { calls: rig.calls + 1, triangles: rig.triangles + 2 });
  const materials = [rig.root.getObjectByName('herBody').material].flat();
  const ink = materials.find(material => material.isOutline);
  assert.equal(ink.visible, tier > 0);
  const shade = materials[0].shadeColorFactor;
  assert.ok(shade.r > shade.b);
  const eyes = rig.root.getObjectByName('leftEye');
  const initialLook = eyes.quaternion.clone();
  const face = rig.root.getObjectByName('Face');
  const eyesLayer = rig.root.getObjectByName('eye_over') ?? rig.root.getObjectByName('FaceBrows');
  assert.ok(eyesLayer?.isSkinnedMesh);
  const weight = name => face.morphTargetInfluences[face.morphTargetDictionary[name]];
  for (const [mood, name] of [['happy', 'smile'], ['surprised', 'surprised'], ['shy', 'shy']]) {
    rig.mood = mood;
    pose();
    assert.ok(weight(name) > .8);
  }
  rig.mood = 'neutral';
  rig.blink();
  for (let frame = 0; frame < 8; frame++) pose();
  assert.ok(weight('blinkLeft') > .9 && weight('blinkRight') > .9);
  for (const key of ['blinkLeft', 'blinkRight']) {
    const index = eyesLayer.morphTargetDictionary[key];
    if (index != null) assert.ok(eyesLayer.morphTargetInfluences[index] > .9);
  }
  studio.speed(1.6);
  assert.equal(pose(), 'walk');
  studio.speed(4.25);
  assert.equal(pose(), 'run');
  const spring = rig.root.getObjectByName('scarf_back_1');
  const initial = spring.quaternion.clone();
  studio.spin();
  studio.jump();
  const states = Array.from({ length: 66 }, pose);
  assert.ok(['start', 'air', 'land', 'run'].every(state => states.includes(state)));
  assert.ok(studio.body.rotation.y > .5 && spring.quaternion.angleTo(initial) > 0);
  assert.ok(eyes.quaternion.angleTo(initialLook) > 0);
  assert.ok(rig.bones.leftUpperLeg.quaternion.angleTo(rig.bones.rightUpperLeg.quaternion) > .01);
  studio.portrait();
  pose();
  assert.ok(ctx.camera.fov < 25);
  studio.dispose();
  assert.equal(rig.root.parent, null);
  assert.equal(ctx.camera.fov, 40);
});

for (const name of ['fleur', 'vulpek']) {
  const source = new URL(`fixtures/${name}.vrm`, import.meta.url);
  test(`optional coordinator VRM 0.x: ${name}`, { skip: !existsSync(source) }, async () => {
    const original = await readFile(source);
    const { output, before, after, vrm } = await optimize(original);
    assert.equal(vrm.version, '0');
    assert.ok(vrm.mtoon > 0 && vrm.springs.length > 0 && vrm.expressions.includes('blink'));
    assert.ok(after.bytes < before.bytes);
    console.log(name, before, after, 'springs', vrm.springs.length, 'expressions', vrm.expressions.length);
    for (const file of [original, output]) {
      const ctx = context(1);
      const rig = await parseVrm(array(file), 'her', ctx);
      const studio = stage(ctx);
      studio.mount(rig);
      studio.update(1 / 60);
      assert.equal(rig.version, '0');
      assert.equal(rig.calls, before.calls);
      assert.equal(rig.triangles, before.triangles);
      studio.dispose();
    }
  });
}
