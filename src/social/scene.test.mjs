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
const { dedication, parcel, shower } = await import('./keepsake.ts');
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

test('solo greets from a rear shoulder, waves back and returns after disconnect', () => {
  const { director, player, cast, remote } = fixture(1, 844 / 390);
  const step = (guest, time) => director.update(player, guest, undefined, 0, 1/60, time);
  const buddy = cast.getObjectByName('him');
  assert.ok(step(null, 0).near && buddy.visible);
  assert.ok(buddy.position.z > player.position.z && buddy.position.x < -1);
  assert.ok(buddy.position.distanceTo(player.position) >= 1.2);
  assert.ok(buddy.getWorldDirection(new THREE.Vector3()).dot(player.position.clone().sub(buddy.position).normalize()) > .99);
  player.emote = 'wave';
  assert.ok(step(null, 1).wave);
  assert.ok(buddy.getObjectByName('rightLowerArm').rotation.z < -1);
  assert.ok(!step(null, 1.1).wave);
  assert.ok(step(remote, 2).other.equals(remote.position));
  assert.ok(step(null, 3).near && buddy.visible && buddy.position.x < -.7);
});

test('solo: hand formation owns the follower until release, then the partner steps out from that shoulder', () => {
  const { director, player, active } = fixture();
  for (const role of ['him', 'her']) {
    player.character = active.lead = role;
    director.reset();
    director.update(player, null, undefined, 0, 1/60, 0);
    player.velocity.set(0, 0, -1.5);
    for (let frame = 0; frame < 90; frame++) {
      player.position.addScaledVector(player.velocity, 1/60);
      const stage = director.update(player, null, active, frame/60, 1/60, frame/60);
      assert.ok(Math.abs(stage.other.distanceTo(player.position) - .84) < 1e-6);
    }
    player.velocity.setScalar(0);
    director.release();
    const previous = player.position.clone().add(new THREE.Vector3(-.84, 0, 0));
    for (let frame = 0; frame < 60; frame++) {
      const stage = director.update(player, null, undefined, 0, 1/60, 2 + frame/60);
      assert.ok(stage.other.distanceTo(player.position) >= .7 && stage.near);
      assert.ok(previous.distanceTo(stage.other) < .05);
      previous.copy(stage.other);
    }
    assert.ok(previous.distanceTo(player.position) >= 1.2);
  }
});

test('solo fallback: stance ankle stays planted on runs and idle head turns toward the leader', () => {
  const { director, player, cast } = fixture();
  const partner = cast.getObjectByName('him');
  const ankles = ['leftFoot', 'rightFoot'].map(name => partner.getObjectByName(name));
  const head = partner.getObjectByName('head');
  const point = new THREE.Vector3();
  const lowest = () => Math.min(...ankles.map(ankle => ankle.getWorldPosition(point).y));
  const rest = lowest();
  const angles = [];
  for (let index = 0; index < 540; index++) {
    if (index < 120) player.position.z -= 5.6 / 60;
    director.update(player, null, undefined, 0, 1/60, index/60);
    assert.ok(Math.abs(lowest() - rest) < .001);
    if (index > 240) angles.push(Math.abs(head.rotation.y));
  }
  assert.ok(Math.max(...angles) > .38 && Math.min(...angles) < .02);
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
        const host = { ...guest.player, character: 'him', position: remote.position.clone(), yaw: remote.yaw };
        const mirror = guest.director.update(host, player, { ...pair, mine: false }, 4, 1/60, 4);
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

test('carry: he steers for either inviter; the offline companion follows local input', () => {
  for (const lead of ['her', 'him']) {
    const { director, active, player, cast, remote } = fixture(1, 667 / 375);
    const pair = { ...active, kind: 'carry', lead, mine: lead === 'him' };
    player.character = 'him';
    director.update(player, remote, pair, 1, 1/60, 1);
    const start = player.position.clone();
    for (let frame = 1; frame <= 60; frame++) {
      player.position.x += 5.6 / 60;
      player.velocity.x = 5.6;
      const stage = director.update(player, remote, pair, 1 + frame / 60, 1/60, 1 + frame / 60);
      assert.equal(stage.blocked, false);
      assert.ok(stage.other.y - stage.local.y > .35);
      assert.ok(player.velocity.x <= 1.481);
    }
    assert.ok(Math.abs(player.position.distanceTo(start) - 1.48) < .001);
    pair.mine = lead === 'her';
    director.update(player, remote, pair, 2.1, 1/60, 2.1);
    assert.ok(player.position.equals(remote.position));
    director.release();
    player.character = lead;
    pair.mine = true;
    director.update(player, null, pair, 2.2, 1/60, 2.2);
    assert.ok(cast.getObjectByName('him').position.equals(player.position));
    director.release();
    assert.equal(cast.getObjectByName('leftUpperLeg').rotation.z, 0);
  }
});

test('gift lines are short, safe text, stable for the pair and optional', () => {
  assert.equal(dedication({ gifts: [null, {}, ' ', 'Ễ'.repeat(61), { line: '  Tặng Em  ' }] }, 'a'), 'Tặng Em');
  assert.equal(dedication({ gifts: ['Anh', 'Em'] }, 'ab'), 'Em');
  assert.equal(dedication({}, 'abc'), dedication({ gifts: true }, 'abc'));
});

test('duets: render counts, shooting-star repeat, clean release and no orphan meshes', context => {
  context.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  for (const tier of [0, 1, 2]) {
    const { ctx, director, active, player, cast } = fixture(tier, 667 / 375);
    ctx.canvas = { height: 375 };
    const group = new THREE.Group();
    const visuals = effects(ctx, group, false);
    const gift = parcel(ctx, group);
    const meteors = shower(ctx, group);
    function count() {
      let calls = 0, triangles = 0;
      group.traverseVisible(node => {
        if (!node.isMesh) return;
        const geometry = node.geometry;
        calls++;
        triangles += (geometry.index ?? geometry.attributes.position).count / 3 * (node.count ?? geometry.instanceCount ?? 1);
      });
      return [calls, triangles];
    }
    meteors.update(0);
    gift.update(new THREE.Vector3(), 0, 4, false);
    const open = count();
    assert.equal(open[0], 6);
    gift.box.visible = false;
    const pair = { ...active, kind: 'stars' };
    const step = time => {
      ctx.uniforms.uTime.value = time;
      const stage = director.update(player, null, pair, time, 1/60, time);
      visuals.update(stage, [0,0], pair, time);
      meteors.update(time);
      return count();
    };
    assert.deepEqual(step(1), [2,4]);
    assert.deepEqual(step(3.5), [1,2]);
    assert.deepEqual(step(5.7), [2,4]);
    director.release();
    for (const body of cast.children) assert.equal(body.rotation.x, 0);
    pair.kind = 'kiss';
    meteors.update(0);
    visuals.update(director.update(player, null, pair, 2, 1/60, 2), [0,0], pair, 2);
    console.log('Q9 tier', tier, 'gift', open, 'stars [2, 4] kiss', count());
    assert.equal(count()[0], 1);
    gift.dispose();
    meteors.dispose();
    visuals.dispose();
    assert.equal(group.children.length, 0);
  }
});

test('hug masks both faces after the final camera move, including gem edges, then restores kiss hearts', context => {
  context.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  for (const tier of [0, 1, 2]) {
    const { ctx, director, cast, active, player, remote } = fixture(tier, tier ? 667/375 : 375/812);
    const group = new THREE.Group();
    const visuals = effects(ctx, group, tier === 0);
    const pair = { ...active, kind: 'hug' };
    const { camera, scene } = ctx;
    const finalShot = () => {
      camera.position.set(.2, 1.56, 9.04);
      camera.lookAt(.43, 1.38, 7);
      camera.updateMatrixWorld();
    };
    scene.onBeforeRender = finalShot;
    director.hugShot(visuals.maskHug);
    const stage = director.update(player, remote, pair, 1.96, 1/60, 1.96);
    visuals.update(stage, [0,0], pair, 1.96);
    const batches = group.children.filter(child => child.visible);
    assert.equal(batches.length, 1);
    const [hearts] = batches;
    assert.equal(hearts.count, [6,11,17][tier]);
    assert.equal(hearts.count * hearts.geometry.index.count / 3, [12,22,34][tier]);
    const alpha = index => hearts.geometry.getAttribute('color').getW(index);
    const [her, him] = cast.children.map(body => body.getObjectByName('head').localToWorld(new THREE.Vector3(0,.07,.085)));
    finalShot();
    const stamp = new THREE.Object3D();
    function place(index, face, depth, rise, size) {
      stamp.position.copy(face).applyMatrix4(camera.matrixWorldInverse);
      stamp.position.y += rise;
      stamp.position.multiplyScalar(depth).applyMatrix4(camera.matrixWorld);
      stamp.scale.setScalar(size);
      stamp.updateMatrix();
      hearts.setMatrixAt(index, stamp.matrix);
    }
    place(0, her, .65, 0, .08);
    place(1, him, 1.3, 0, .08);
    place(2, her, .8, .19, .1);
    place(3, her, .8, .19, .02);
    place(4, him, 1, .55, .1);
    camera.position.x += 2;
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera.clone());
    assert.equal(alpha(0), 1);
    scene.onBeforeRender(null, scene, camera);
    assert.deepEqual([alpha(0), alpha(1), alpha(2), alpha(4)], [0,0,0,1]);
    assert(alpha(3) > 0 && alpha(3) < 1);
    director.release();
    assert.equal(scene.onBeforeRender, finalShot);
    visuals.update(stage, [0,0], { ...pair, kind: 'kiss' }, 2);
    for (let index = 0; index < hearts.count; index++) assert.equal(alpha(index), 1);
    visuals.dispose();
  }
});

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
