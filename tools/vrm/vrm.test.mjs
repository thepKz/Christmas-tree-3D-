import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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

test('MToon: keep the painted shade at face resolution and preserve UV mask pixels', async () => {
  const { json, resources } = await io.binaryToJSON(bytes);
  const toon = json.materials.find(material => material.name === 'FacePaint').extensions.VRMC_materials_mtoon;
  let data = Buffer.from(resources['@glb.bin']);
  function texture(png) {
    const byteOffset = (data.length + 3) & ~3;
    const bufferView = json.bufferViews.push({ buffer: 0, byteOffset, byteLength: png.length }) - 1;
    data = Buffer.concat([data, Buffer.alloc(byteOffset - data.length), png]);
    const source = json.images.push({ bufferView, mimeType: 'image/png' }) - 1;
    return { index: json.textures.push({ source }) - 1 };
  }
  const shade = await sharp({ create: { width: 2150, height: 64, channels: 3, background: '#e9a2a1' } }).png().toBuffer();
  const mask = Buffer.from(Array.from({ length: 16 * 16 * 3 }, (_, index) => index * 53 % 256));
  toon.shadeMultiplyTexture = texture(shade);
  toon.uvAnimationMaskTexture = texture(await sharp(mask, { raw: { width: 16, height: 16, channels: 3 } }).png().toBuffer());
  json.buffers[0].byteLength = data.length;
  const { output } = await optimize(pack(json, data), 2048);
  const ctx = context(2);
  const studio = stage(ctx);
  const rig = await parseVrm(array(output), 'her', ctx);
  studio.mount(rig);
  const material = rig.root.getObjectByName('Face').material;
  assert.equal(material.shadeMultiplyTexture.image.width, 2048);
  assert.deepEqual(material.shadeColorFactor.toArray(), toon.shadeColorFactor);
  const pixels = material.uvAnimationMaskTexture.image.data;
  assert.deepEqual(pixels.filter((_, index) => index % 4 !== 3), mask);
  studio.dispose();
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
  const info = testCase.mock.method(console, 'info', () => {});
  let path;
  next = url => { path = url; return new Response(bytes); };
  const rig = await loadVrmCharacter('him', ctx);
  assert.equal(path, '/gift/characters/vrm/him.vrm');
  assert.equal(rig?.version, '1');
  rig.dispose();
  assert.equal(info.mock.callCount(), 0);
  const parse = testCase.mock.method(GLTFLoader.prototype, 'parseAsync');
  const html = '<!doctype html><html><body>SPA fallback</body></html>';
  const badChunk = Buffer.from(bytes);
  badChunk.write('HTML', 16);
  const failures = [new Response(null, { status: 404 }), new Response(bytes, { status: 206 }),
    new Response(html, { headers: { 'content-type': 'Text/HTML; charset=UTF-8' } }),
    new Response(bytes, { headers: { 'content-type': 'application/xhtml+xml' } }),
    new Response(html, { headers: { 'content-type': 'application/octet-stream' } }),
    new Response(bytes.subarray(0, 24)), new Response(badChunk), new Response(new Uint8Array(0))];
  for (const response of failures) {
    next = () => response;
    assert.equal(await loadVrmCharacter('her', ctx), null);
  }
  assert.equal(failures[2].bodyUsed, false);
  assert.equal(parse.mock.callCount(), 0);
  assert.equal(info.mock.callCount(), failures.length);
  next = () => { throw new TypeError('offline'); };
  assert.equal(await loadVrmCharacter('her', ctx), null);
  await assert.rejects(loadVrmCharacter('her', ctx, AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(info.mock.callCount(), failures.length + 1);
  next = () => new Response(bytes, { headers: { 'content-type': 'model/gltf-binary' } });
  parse.mock.mockImplementationOnce(async () => { throw new SyntaxError('invalid JSON'); });
  assert.equal(await loadVrmCharacter('her', ctx), null);
  assert.equal(info.mock.callCount(), failures.length + 2);
  const recovered = await loadVrmCharacter('her', ctx);
  assert.equal(recovered.version, '1');
  recovered.dispose();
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
  assert.equal(materials[0].ignoreVertexColor, false);
  assert.match(materials[0].fragmentShader, /diffuseColor\.rgb \*= vColor\.rgb;/);
  const ink = materials.find(material => material.isOutline);
  assert.equal(ink.visible, tier > 0);
  const shade = materials[0].shadeColorFactor;
  assert.ok(shade.r > shade.b);
  const eyes = rig.root.getObjectByName('leftEye');
  const initialLook = eyes.quaternion.clone();
  const face = rig.root.getObjectByName('Face');
  assert.equal(face.material.shadingShiftFactor, .28);
  assert.equal(face.material.shadingToonyFactor, .86);
  assert.deepEqual(face.material.shadeColorFactor.toArray(), [.815, .521, .646]);
  const width = ink.outlineWidthFactor;
  const rim = materials[0].parametricRimColorFactor.clone();
  ctx.uniforms.uReveal.value = 0;
  ctx.camera.position.z += 12;
  rig.update(1 / 60);
  if (tier) assert.ok(width > 0 && ink.outlineWidthFactor === 0);
  assert.ok(materials[0].parametricRimColorFactor.r < rim.r);
  pose();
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
      const materials = [];
      rig.root.traverse(node => { if (node.isMesh) materials.push(...[node.material].flat()); });
      const hair = materials.find(material => /_HAIR/i.test(material.name));
      assert.equal(hair.shadingShiftFactor, .03);
      assert.equal(hair.shadingToonyFactor, .92);
      assert.equal(materials.find(material => /Face_00_SKIN/i.test(material.name)).shadingShiftFactor, .28);
      studio.dispose();
    }
  });
}
