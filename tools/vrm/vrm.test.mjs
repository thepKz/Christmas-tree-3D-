import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { Box3, Group, Vector3 } from 'three';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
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
    // optional garment detail geometry: absent here, the character must still load from the .vrm alone
    if (/-(detail\.glb|sleeves\.bin)$/.test(String(url))) return Promise.resolve(new Response(null, { status: 404 }));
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
  assert.doesNotMatch(materials[0].fragmentShader, /studioKey/);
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
  assert.deepEqual(face.material.shadeColorFactor.toArray(), [.779, .626, .633]);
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

const { animate } = await import('../../src/character/animation.ts');
const { motion } = await import('../../src/social/motion.ts');
const { inspect, prepare } = await import('../../src/wardrobe/rig.ts');
const position = node => node.getWorldPosition(new Vector3());
const step = 1 / 30;

function checkHeight(rig, height) {
  const bounds = new Box3().setFromObject(rig.root, true);
  assert.ok(Math.abs(bounds.min.y) < .0001 && Math.abs(bounds.max.y - height) < .0001);
  assert.equal(rig.root.getObjectByName('head'), rig.bones.head);
}

test('VRM 1: both S7 roles, K wave and Q interaction poses reach the actual skin before draw', async () => {
  const ctx = context(1);
  const cast = new Group();
  const actors = [];
  for (const role of ['her', 'him']) {
    const rig = await parseVrm(array(bytes), role, ctx);
    checkHeight(rig, role === 'her' ? 1.7 : 1.8);
    const body = new Group();
    body.name = role;
    body.add(rig.root);
    cast.add(body);
    const skin = rig.root.getObjectByName('herBody').skeleton;
    actors.push({ rig, skin, actor: animate(ctx, body, rig, {}, 0) });
  }
  const scene = motion(ctx, cast, false);
  const player = { character: 'her', position: new Vector3(0, 0, 6), velocity: new Vector3(), yaw: 0 };
  const gait = { speed: 0, turn: 0, vertical: 0, grounded: true, emote: null };
  function pose(kind, elapsed) {
    const time = ctx.uniforms.uTime.value += step;
    gait.emote = kind === 'wave' ? kind : null;
    for (const { actor } of actors) actor.update(step, gait, ctx.camera.position, false);
    if (!gait.emote) scene.update(player, null, { kind, active: true, id: kind, lead: 'her', x: 0, z: 6, yaw: 0 }, elapsed, step, time);
    cast.updateMatrixWorld(true);
    for (const { rig, skin } of actors) {
      for (const joint of ['leftHand', 'rightHand', 'leftFoot', 'rightFoot']) {
        const distance = position(skin.getBoneByName(joint)).distanceTo(position(rig.bones[joint]));
        assert.ok(distance < .001, kind + ' ' + joint + ' drift ' + distance);
      }
    }
  }
  for (let frame = 0; frame < 12; frame++) pose('wave', frame * step);
  const wrists = actors.map(({ rig }) => position(rig.bones.rightHand));
  for (let frame = 12; frame < 24; frame++) pose('wave', frame * step);
  for (const [index, { rig }] of actors.entries()) {
    const wrist = position(rig.bones.rightHand);
    assert.ok(wrist.y > position(rig.bones.rightUpperArm).y && wrist.distanceTo(wrists[index]) > .1);
  }
  pose('hug', 1);
  for (const { rig } of actors) assert.ok(position(rig.bones.leftHand).distanceTo(position(rig.bones.rightHand)) < .52);
  pose('dance', .3);
  const thigh = actors[0].rig.bones.leftUpperLeg.quaternion.clone();
  pose('dance', .9);
  assert.ok(thigh.angleTo(actors[0].rig.bones.leftUpperLeg.quaternion) > .5);
  pose('sit', 1);
  for (const { rig, actor } of actors) {
    assert.ok(rig.bones.leftUpperLeg.rotation.x < -1.5);
    assert.ok(position(rig.bones.leftFoot).z > position(rig.bones.hips).z + .45);
    actor.dispose();
  }
});

for (const who of ['her', 'him']) {
  const source = new URL(`../../public/characters/vrm/${who}.vrm`, import.meta.url);
  test(`VRoid ${who}: atlas after K tuning, expressions, moving hair and hem`, { skip: !existsSync(source) }, async () => {
    const ctx = context(1);
    const rig = await parseVrm(array(await readFile(source)), who, ctx);
    const studio = stage(ctx);
    studio.mount(rig);
    const face = rig.root.getObjectByName('Face');
    const pass = mesh => [mesh.material].flat().find(material => material.isMToonMaterial && !material.isOutline);
    const body = pass(rig.root.getObjectByName('Body'));
    for (const surface of [body, pass(face)]) {
      assert.equal(surface.map.colorSpace, 'srgb');
      assert.equal(surface.shadeMultiplyTexture.colorSpace, 'srgb');
      assert.notEqual(surface.map.source, surface.shadeMultiplyTexture.source);
      assert.equal(surface.normalMap.colorSpace, '');
      assert.equal(surface.outlineWidthMultiplyTexture.colorSpace, '');
      assert.match(surface.fragmentShader, /directionalLight\.color\.b - directionalLight\.color\.r/);
      assert.match(surface.fragmentShader, /irradiance\.b - irradiance\.r/);
      assert.match(surface.fragmentShader, /diffuseLuma/);
      assert.match(surface.fragmentShader, /vec3 studioKey =/);
      assert.match(surface.fragmentShader, /studioKey \+= directLight\.direction/);
      assert.match(surface.fragmentShader, /diffuseLuma[^]*float facing = dot\(normal, normalize\(studioKey\)\)/);
    }
    assert.match(pass(face).fragmentShader, /float blush =/);
    assert.match(pass(face).fragmentShader, /float catchlight =/);
    assert.doesNotMatch(pass(face).fragmentShader, /moonRim/);
    assert.match(body.fragmentShader, /float moonRim =/);
    assert.match(body.fragmentShader, who === 'her' ? /float hood =/ : /float lapel =/);
    assert.doesNotMatch(body.fragmentShader, /catchlight/);
    assert.match(body.fragmentShader, /glint = smoothstep/);
    assert.doesNotMatch(pass(face).fragmentShader, /glint = smoothstep/);
    const weight = key => face.morphTargetInfluences[face.morphTargetDictionary[key]];
    const tick = () => {
      ctx.uniforms.uTime.value += step;
      const state = studio.update(step);
      studio.object.updateMatrixWorld(true);
      return state;
    };
    let idle = 0;
    for (let frame = 0; frame < 180; frame++) {
      tick();
      idle = Math.max(idle, rig.expression.w);
      assert.equal(weight('Fcl_ALL_Joy'), 0);
      assert.equal(weight('Fcl_MTH_A'), 0);
    }
    assert.ok(idle >= .53);
    assert.ok(body.parametricRimColorFactor.r < .02);
    for (const [mood, key] of [['happy', 'Joy'], ['surprised', 'Surprised'], ['shy', 'Fun']]) {
      rig.mood = mood;
      tick();
      assert.ok(weight('Fcl_ALL_' + key) > .85);
      if (mood !== 'happy') assert.equal(weight('Fcl_ALL_Joy'), 0);
    }
    rig.mood = 'neutral';
    rig.blink();
    for (let frame = 0; frame < 4; frame++) tick();
    assert.ok(weight('Fcl_EYE_Close') > .95);
    assert.equal(weight('Fcl_ALL_Fun'), 0);
    const joints = [...rig.root.vrm.springBoneManager.joints];
    const hair = joints.filter(joint => joint.bone.name.startsWith('J_Sec_Hair'));
    assert.ok(joints.length <= (who === 'her' ? 61 : 84) && hair.length > 0);
    const previous = hair.map(joint => joint.bone.quaternion.clone());
    const hem = body.uniforms.hemSwing?.value;
    if (who === 'him') {
      assert.ok(hem);
      assert.match(body.vertexShader, /transformed.z \+= mix\(hemSwing/);
    }
    const states = new Set();
    for (const speed of [1.6, 4.3, 0]) {
      studio.speed(speed);
      if (!speed) studio.jump();
      let maxAngle = 0, swing = 0;
      const start = hem?.clone();
      for (let frame = 0; frame < 60; frame++) {
        states.add(tick());
        if (hem) swing = Math.max(swing, hem.distanceTo(start));
        for (const [index, { bone }] of hair.entries()) {
          maxAngle = Math.max(maxAngle, bone.quaternion.angleTo(previous[index]));
          previous[index].copy(bone.quaternion);
        }
      }
      assert.ok(maxAngle > .001 && maxAngle < .42);
      if (hem) assert.ok(swing > .001 && swing < .11);
      console.log(who, speed || 'jump', joints.length, 'joints, max rad/frame', maxAngle.toFixed(4), 'hem mm', (1000 * swing).toFixed(2));
    }
    assert.ok(['walk', 'run', 'start', 'air', 'land'].every(state => states.has(state)));
    const accessory = rig.root.getObjectByName('WinterKnit');
    const knit = accessory.geometry.index.count / 3;
    assert.ok(knit > 0 && knit <= 1630);
    assert.deepEqual(totals(rig.root), { calls: 3, triangles: (who === 'her' ? 19584 : 17460) + knit });
    assert.deepEqual(totals(rig.root), { calls: rig.calls, triangles: rig.triangles });
    studio.dispose();
  });
}

const { options, dyes, room, winter } = await import('../../src/wardrobe/style.ts');

for (const who of ['her', 'him']) {
  const source = new URL(`../../public/characters/vrm/${who}.vrm`, import.meta.url);
  test(`VRoid ${who}: wardrobe, peer, rollback and worst case budget`, { skip: !existsSync(source) }, async () => {
    const original = array(await readFile(source));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const wings = new Map();
    for (const key of Object.keys(options.wings).filter(key => key !== 'none')) {
      const path = new URL(`../../public/wardrobe/${key}.glb`, import.meta.url);
      const loaded = await loader.parseAsync(array(await readFile(path)), '');
      wings.set(key, { mesh: loaded.scene.getObjectByName(key), texture: null });
    }
    const assets = { get(key) {
      assert.ok(wings.has(key), 'VRM must not load Blender garments or rigid accessories: ' + key);
      return wings.get(key);
    } };
    for (const tier of [0, 1, 2]) {
      const ctx = context(tier), rig = await parseVrm(original.slice(0), who, ctx);
      const model = inspect(rig);
      const mesh = model.winterWear.mesh;
      const standard = mesh.geometry;
      assert.ok(model.vrm && mesh.isSkinnedMesh);
      assert.deepEqual(mesh.skeleton.bones.map(bone => bone.name), ['J_Bip_C_Head', 'J_Bip_C_Neck']);
      const face = rig.root.getObjectByName('Face'), body = rig.root.getObjectByName('Body');
      const surface = body.material[0];
      const dye = surface.uniforms.garmentDye.value;
      assert.equal(face.material[0].uniforms.garmentDye, undefined);
      const fabric = body.geometry, skin = face.material;
      const base = totals(rig.root);
      let maximum = 0, count = 0;
      const sender = new EventTarget(), receiver = new EventTarget(), controller = new AbortController();
      const { signal } = controller;
      let look, remote;
      const send = room(sender, signal, () => ({ character: who, look }), assert.fail);
      room(receiver, signal, () => assert.fail(), (actor, value) => {
        assert.equal(actor, who);
        remote = value;
      });
      sender.addEventListener('net:send', event => receiver.dispatchEvent(new CustomEvent('net:event', {
        detail: { ...structuredClone(event.detail), self: false },
      })), { signal });
      for (const head of Object.keys(options.head)) for (const scarf of Object.keys(options.scarf)) {
        for (const wing of Object.keys(options.wings)) {
          const dyeName = Object.keys(options.dye)[count % Object.keys(options.dye).length];
          const outfit = Object.keys(options.outfit)[count % Object.keys(options.outfit).length];
          look = { outfit, head, scarf, wings: wing, dye: dyeName };
          send();
          assert.deepEqual(remote, look);
          const fit = (await prepare(assets, model, who, remote))(ctx);
          fit.animate(step, true, true);
          rig.root.updateMatrixWorld(true);
          assert.equal(fit.pair.length, wing === 'none' ? 0 : 2);
          assert.equal(mesh.geometry === standard, head === 'none' && scarf === 'none');
          assert.equal(dye.getHexString(), dyeName === 'original' ? '000000' : dyes[dyeName].slice(1));
          assert.equal(body.geometry, fabric);
          assert.equal(body.material[0], surface);
          assert.equal(face.material, skin);
          const { calls, triangles } = totals(rig.root);
          assert.equal(calls, fit.wings ? 5 : 3);
          assert.ok(triangles <= 24998);
          maximum = Math.max(maximum, triangles);
          count++;
          fit.dispose();
          assert.equal(mesh.geometry, standard);
          assert.equal(dye.getHex(), 0);
          assert.deepEqual(totals(rig.root), base);
        }
      }
      controller.abort();
      look = winter;
      send();
      assert.notDeepEqual(remote, winter);
      console.log(who, 'tier', tier, 'looks', count, 'base', base, 'max', maximum);
      rig.dispose();
    }
  });
}

for (const name of ['fleur', 'vulpek']) {
  const source = new URL(`fixtures/${name}.vrm`, import.meta.url);
  test(`optional coordinator VRM 0.x: ${name}`, { skip: !existsSync(source) }, async testCase => {
    const original = await readFile(source);
    const who = name === 'fleur' ? 'her' : 'him';
    const fetch = globalThis.fetch;
    testCase.mock.method(globalThis, 'fetch', (url, options) => url === '/gift/characters/vrm/' + who + '.vrm'
      ? Promise.resolve(new Response(original)) : fetch(url, options));
    const { output, before, after, vrm } = await optimize(original);
    assert.equal(vrm.version, '0');
    assert.ok(vrm.mtoon > 0 && vrm.springs.length > 0 && vrm.expressions.includes('blink'));
    assert.ok(after.bytes < before.bytes);
    console.log(name, before, after, 'springs', vrm.springs.length, 'expressions', vrm.expressions.length);
    for (const file of [original, output]) {
      const ctx = context(1);
      const rig = await parseVrm(array(file), who, ctx);
      checkHeight(rig, who === 'her' ? 1.7 : 1.8);
      const studio = stage(ctx);
      studio.mount(rig);
      studio.update(1 / 60);
      assert.equal(rig.version, '0');
      assert.equal(rig.calls, before.calls);
      assert.equal(rig.triangles, before.triangles);
      const materials = [];
      rig.root.traverse(node => { if (node.isMesh) materials.push(...[node.material].flat()); });
      const hair = materials.find(material => /_HAIR/i.test(material.name));
      assert.match(hair.fragmentShader, /winterLight/);
      assert.equal(hair.shadingShiftFactor, .03);
      assert.equal(hair.shadingToonyFactor, .92);
      const skin = materials.find(material => /Face_00_SKIN/i.test(material.name));
      assert.equal(skin.shadingShiftFactor, .28);
      assert.deepEqual(skin.shadeColorFactor.toArray(), who === 'her' ? [.779, .626, .633] : [.665, .676, .803]);
      if (file === original) {
        const model = inspect({ root: rig.root });
        assert.ok(model.vrm && model.head && model.neck && model.chest);
        const stock = { get: key => assert.fail('unexpected outfit ' + key) };
        const apply = await prepare(stock, model, who, { outfit: 'winter', dye: 'original', head: 'none', wings: 'none', scarf: 'none' });
        apply(ctx).dispose();
        assert.equal(totals(studio.object).calls, before.calls + 1);
        const springBones = vrm.springs.filter(key => /hair/i.test(key)).map(key => rig.root.getObjectByName(key));
        const previous = springBones.map(node => node.quaternion.clone());
        const elbow = rig.root.getObjectByName('J_Bip_L_LowerArm');
        const wrist = rig.root.getObjectByName('J_Bip_L_Hand');
        let maxAngle = 0;
        for (let frame = 0; frame < 180; frame++) {
          if (frame === 30) studio.speed(1.6);
          if (frame === 60) studio.speed(4.25);
          if (frame === 90) studio.jump();
          if (frame === 135) studio.spin();
          ctx.uniforms.uTime.value += step;
          studio.update(step);
          studio.object.updateMatrixWorld(true);
          if (!frame) assert.ok(position(wrist).y < position(elbow).y);
          assert.ok(position(wrist).distanceTo(position(rig.bones.leftHand)) < .001);
          for (const [index, node] of springBones.entries()) {
            maxAngle = Math.max(maxAngle, node.quaternion.angleTo(previous[index]));
            previous[index].copy(node.quaternion);
          }
        }
        assert.ok(maxAngle > .01 && maxAngle < .43);
        console.log(who, springBones.length, 'hair joints at 30 Hz, max rad/frame', maxAngle.toFixed(4));
        assert.equal(await loadVrmCharacter(who, ctx), null);
      }
      studio.dispose();
    }
  });
}
