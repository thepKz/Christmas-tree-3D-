import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { World } from '../core/world.ts';
import { skeleton } from '../character/rig.ts';
import { durations } from '../../server/social-rules.ts';
import { effects, snowPaper } from './effects.ts';

const loader = registerHooks({
  load(url, context, next) {
    if (url.endsWith('/props/craft.ts')) return { format: 'module', shortCircuit: true,
      source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }) };
    return next(url, context);
  },
  resolve(request, context, next) {
    if (request.startsWith('.') && !/\.[a-z]+$/.test(request)) return next(`${request}.ts`, context);
    return next(request, context);
  },
});
const { motion } = await import('./motion.ts');
const { snowman } = await import('../props/welcome.ts');
const { layout } = await import('../village/layout.ts');
loader.deregister();

function fixture(tier = 0, aspect = 375 / 812) {
  const scene = new THREE.Scene(), cast = new THREE.Group(), world = new World();
  scene.add(cast);
  for (const role of ['her', 'him']) {
    const body = new THREE.Group(), rig = new THREE.Group();
    const bones = skeleton(role === 'her');
    body.name = role;
    body.add(rig);
    rig.add(bones.hips);
    rig.scale.setScalar(role === 'her' ? .975 : 1.055);
    cast.add(body);
  }
  const ctx = { world, scene, camera: new THREE.PerspectiveCamera(43, aspect, .1, 100),
    quality: { tier }, uniforms: { uTime: { value: 0 }, uReveal: { value: 1 } } };
  const player = { character: 'her', position: new THREE.Vector3(0, 0, 7), velocity: new THREE.Vector3(), yaw: Math.PI };
  const remote = { position: new THREE.Vector3(.86, 0, 7), velocity: new THREE.Vector3(), yaw: 0 };
  const active = { id: 'one', kind: 'hands', x: .43, z: 7, yaw: Math.PI, active: true, mine: true, lead: 'her' };
  return { ctx, cast, player, remote, active, director: motion(ctx, cast, false) };
}

test('solo greets between spawn and tree, waves back and returns after disconnect', () => {
  const { director, player, cast, remote } = fixture(1, 844 / 390);
  const step = (guest, time) => director.update(player, guest, undefined, 0, 1/60, time);
  const buddy = cast.getObjectByName('him');
  assert.ok(step(null, 0).near && buddy.visible);
  assert.ok(buddy.position.z < player.position.z && buddy.position.x < -.7);
  assert.ok(Math.cos(buddy.rotation.y) > .5);
  player.emote = 'wave';
  assert.ok(step(null, 1).wave);
  assert.ok(buddy.getObjectByName('rightLowerArm').rotation.z < -1);
  assert.ok(!step(null, 1.1).wave);
  assert.ok(step(remote, 2).other.equals(remote.position));
  assert.ok(step(null, 3).near && buddy.visible && buddy.position.x < -.7);
});

test('bench hint uses the invitation midpoint for peers, player position for a companion', () => {
  const { director, player, remote } = fixture(1, 667 / 375);
  const { center } = layout(1).find(site => site.kind === 'bench');
  const hint = guest => director.update(player, guest, undefined, 0, 1/60, 0).byBench;
  player.position.copy(center).x += 2.6;
  remote.position.copy(center).x += 1.6;
  assert.equal(hint(remote), true);
  assert.equal(hint(null), false);
  player.position.x -= .6;
  assert.equal(hint(null), true);
  remote.position.x += 1.4;
  assert.equal(hint(remote), false);
  remote.position.x -= 3;
  assert.equal(hint(remote), false);
});

test('solo follows; measured hand IK, matching feet, blocked formation releases', () => {
  const { ctx, director, player, remote, active, cast } = fixture();
  for (let frame = 0; frame < 120; frame++) {
    player.position.x += .024;
    const stage = director.update(player, null, undefined, 0, 1/60, frame/60);
    assert.equal(stage.near, true);
  }
  const hand = new THREE.Vector3(), other = new THREE.Vector3();
  player.velocity.z = 1.5;
  let peak = 0;
  for (let frame = 0; frame < 120; frame++) {
    player.yaw = frame / 20;
    director.update(player, remote, active, frame / 60, 1/60, frame/60);
    const [lead, follower] = cast.children;
    lead.getObjectByName('leftHand').getWorldPosition(hand);
    follower.getObjectByName('rightHand').getWorldPosition(other);
    peak = Math.max(peak, hand.distanceTo(other));
    assert.equal(lead.getObjectByName('leftUpperLeg').rotation.x, follower.getObjectByName('leftUpperLeg').rotation.x);
  }
  console.log('IK peak wrist gap (m):', peak);
  assert.ok(peak < .025);
  player.yaw = 0;
  ctx.world.addBox(3.3, 6.5, 4.12, 7.5, 4);
  assert.ok(director.update(player, remote, active, 3, 1/60, 3).blocked);
});

for (const aspect of [375/812, 1366/768]) {
  test(`all poses finite; bench, waltz, shared camera and photo framing at ${aspect.toFixed(3)}`, () => {
    const { ctx, director, player, remote, active } = fixture(1, aspect);
    const bench = layout(1).find(site => site.kind === 'bench');
    const guest = fixture(1, aspect);
    for (const kind of Object.keys(durations)) {
      const pair = { ...active, id: kind, kind };
      if (kind === 'sit') Object.assign(pair, { x: bench.center.x, z: bench.center.z });
      const pose = director.update(player, remote, pair, 4, 1/60, 4);
      assert.ok(Number.isFinite(pose.local.length() + pose.other.length()));
      if (kind !== 'hands') {
        const mirror = guest.director.update({ ...guest.player, character: 'him' }, guest.remote, { ...pair, mine: false }, 4, 1/60, 4);
        assert.ok(mirror.local.distanceTo(pose.other) < .0001);
        assert.ok(mirror.other.distanceTo(pose.local) < .0001);
      }
      if (kind === 'sit') assert.ok(pose.center.distanceTo(bench.center) < .001);
      if (kind === 'dance') assert.ok(Math.abs(pose.center.length() - 5.6) < .0001);
      if (kind === 'photo') for (const landmark of [pose.local, pose.other, pose.head, pose.partnerHead]) {
        const screen = landmark.clone().project(ctx.camera);
        assert.ok(Math.abs(screen.x) < .9 && Math.abs(screen.y) < .9 && Math.abs(screen.z) < 1);
      }
    }
  });
}

test('instancing counts with full splat, mic rings, five inscriptions and J snowman', context => {
  context.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  const bytes = readFileSync(new URL('../../public/models/snowman.glb', import.meta.url));
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const triangles = primitives.reduce((sum, primitive) => sum + gltf.accessors[primitive.indices].count / 3, 0);
  for (const tier of [0, 1, 2]) {
    const { ctx, director, player, remote, active } = fixture(tier);
    const group = new THREE.Group();
    const particles = effects(ctx, group, false);
    const pair = { ...active, kind: 'throw' };
    const levels = [.8,.6];
    const step = frame => {
      const time = frame / 60;
      const stage = director.update(player, remote, pair, time, 1/60, time);
      particles.update(stage, levels, pair, 1.93);
    };
    for (let frame = 0; frame < 600; frame++) step(frame);
    const timings = [];
    for (let batch = 0; batch < 40; batch++) {
      const start = performance.now();
      for (let frame = 0; frame < 100; frame++) step(frame);
      timings.push((performance.now() - start) / 100);
    }
    timings.sort((left, right) => left - right);
    let draws = 0, faces = 0;
    for (const mesh of group.children.filter(item => item.visible)) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count);
      draws++;
      faces += mesh.count * (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;
    }
    assert.equal(draws, 2);
    const fallback = snowman(ctx, new THREE.MeshBasicMaterial()).geometry;
    const packed = (fallback.index ?? fallback.attributes.position).count / 3;
    const model = tier ? triangles : packed;
    const marks = 5, paper = snowPaper();
    const inscriptionFaces = paper.index.count / 3;
    paper.dispose();
    console.log(`tier ${tier}: splat+rings ${draws}/${faces}, J ${tier ? primitives.length : 1}/${model}, fallback ${packed}, total ${draws + (tier ? primitives.length : 1) + marks}/${faces + model + inscriptionFaces * marks}, CPU median ${timings[20].toFixed(4)} ms`);
    particles.dispose();
  }
});
