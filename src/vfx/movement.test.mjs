import { registerHooks } from 'node:module';
import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  Texture, TextureLoader, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { locomotion } from '../character/physics.ts';
import { skeleton } from '../character/rig.ts';
import { cueVfx } from './cue.ts';
import { shape } from './shaders.ts';

const hooks = registerHooks({ resolve(specifier, context, next) {
  if (specifier === './doors.css') return { shortCircuit:true, url:'data:text/javascript,export default {}' };
  return next(/^\.\.?\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
} });
const { createVfx } = await import('./index.ts');
const { thresholds } = await import('../village/doors.ts');
const { layout } = await import('../village/layout.ts');
const { animate } = await import('../character/animation.ts');
hooks.deregister();
let seed = 6422;
mock.method(Math, 'random', () => (seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
mock.method(TextureLoader.prototype, 'load', (url, ready) => {
  assert.equal(url, '/gift/textures/vfx/frost.webp');
  ready();
  return new Texture();
});
after(() => mock.restoreAll());

async function fixture(tier = 1, hz = 60, models = new Map()) {
  const bus = new EventTarget(), world = new World(), body = new Group();
  const camera = new PerspectiveCamera(59.5, 844/390);
  const motion = locomotion(world, body.position);
  motion.spawn();
  const player = { active:true, position:body.position, yaw:Math.PI, velocity:motion.velocity, anim:'idle' };
  body.rotation.y = player.yaw;
  const send = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  const uniforms = { uTime:{ value:0 }, uReveal:{ value:1 }, uWind:{ value:.35 } };
  const ctx = { player, world, camera, bus, scene:new Scene(), emit:send, base:'/gift/', quality:{ tier }, uniforms };
  const village = new Group();
  village.name = 'village';
  for (const [kind, model] of models) {
    const mesh = model.clone();
    mesh.name = `${kind}/glb`;
    village.add(mesh);
  }
  ctx.scene.add(village);
  const gait = animate(ctx, body, { root:new Group(), bones:skeleton(true), update() {} }, {}, 0);
  const module = await createVfx(ctx);
  const { geometry, material } = module.object;
  assert.equal(material.uniforms.uTime, uniforms.uTime);
  const attribute = geometry.getAttribute('style');
  const active = kind => Array.from({ length:geometry.instanceCount }, (_, index) => index)
    .filter(index => attribute.getX(index) === kind);
  const target = new Vector3();
  const frame = (speed = 0, jump = false, emote = null) => {
    const dt = 1/hz;
    uniforms.uTime.value += dt;
    const step = motion.advance(dt, 0, -speed, jump);
    if (step.jumped) send('sound:sfx', { name:'jump' });
    player.anim = gait.update(dt, { ...step, vertical:motion.velocity.y, turn:0, emote }, target, true);
    module.update(dt, uniforms.uTime.value);
    return step;
  };
  frame();
  return { ctx, player, send, frame, module, geometry, attribute, active, camera };
}

for (const tier of [0,1,2]) test(`tier ${tier}: one batch, distance trail, jump and bounded glide`, async () => {
  const { ctx, player, frame, send, module, geometry, active, attribute, camera } = await fixture(tier);
  assert.equal(module.object.visible, false);
  let contacts = 0, peak = 0;
  ctx.bus.addEventListener('sound:sfx', event => {
    if (event.detail.name === 'step-snow') cueVfx(ctx, { kind:'step', left:contacts++ % 2 === 0 });
  });
  for (let index = 0; index < 120; index++) frame(4.35);
  assert.equal(active(shape.PRINT).length, contacts);
  assert.ok(contacts >= 6 && active(shape.GLINT).length && active(shape.POWDER).length);
  assert.ok(camera.fov > 62 && camera.fov <= 62.5);
  assert.deepEqual(active(shape.PRINT).map(index => Math.sign(attribute.getY(index))),
    Array.from({length:contacts}, (_, index) => index % 2 ? -1 : 1));
  frame(4.35, true);
  assert.equal(player.anim, 'start');
  assert.ok(active(shape.POWDER).length >= 3);
  send('wings:open');
  for (let index = 0; index < 29; index++) {
    frame(4.35);
    peak = Math.max(peak,geometry.instanceCount);
    assert.equal(active(shape.PRINT).length, contacts);
  }
  assert.ok(active(shape.SILK).length >= 2);
  send('wings:close');
  for (let index = 0; index < 16; index++) frame(4.35);
  assert.equal(active(shape.WAVEFRONT).length, 1);
  for (let index = 0; index < 60; index++) frame();
  assert.equal(active(shape.SILK).length, 0);
  assert.equal(active(shape.WAVEFRONT).length, 0);
  assert.ok(Math.abs(camera.fov - 59.5) < .01);
  for (let index = 0; index < 100; index++) cueVfx(ctx, { kind:'door', point:player.position, yaw:0 });
  frame();
  const capacity = attribute.data.count;
  assert.equal(geometry.instanceCount, capacity);
  assert.ok(capacity <= [48,112,224][tier]);
  assert.equal(module.object.material.forceSinglePass, true);
  console.log(`tier ${tier}: contacts=${contacts}, glidePeak=${peak}, calls=${Number(module.object.visible)}, max=${capacity}, tris=${capacity * geometry.index.count / 3}`);
  for (let index = 0; index < 900; index++) frame();
  assert.equal(module.object.visible, false);
  assert.equal(geometry.instanceCount, 0);
  module.dispose();
});

const sites = layout(1);
const craftDoors = thresholds(sites, new Map());
const models = new Map(craftDoors.map(({ site }) => [site.kind, new Group()]));
const allDoors = [...craftDoors, ...thresholds(sites, models)];
for (const door of allDoors) test(`${door.house} (${door.arched ? 'glb' : 'craft'}): approach, room and return`, async () => {
  const { house, site, point, arched } = door;
  const { ctx, player, frame, send, module, active, geometry, camera } = await fixture(1, 60, arched ? models : undefined);
  const room = new Group(), exit = new Group();
  room.name = house.replace('house','interior');
  room.position.copy(site.center).setY(0);
  room.rotation.y = Math.round(site.yaw / (Math.PI/2)) * Math.PI/2;
  exit.name = 'exit_door';
  exit.position.set(0,0,door.depth);
  room.add(exit);
  ctx.scene.add(room);
  const origin = geometry.getAttribute('origin');
  const front = new Vector3(Math.sin(site.yaw), 0, Math.cos(site.yaw));
  const porch = point.clone().addScaledVector(front, 1.35).setY(0);
  const church = arched && site.kind === 'church';
  const height = church ? 1.29 : 1;
  const positionOf = index => new Vector3().fromBufferAttribute(origin,index);
  function checkOutside() {
    const halos = active(shape.HALO);
    assert.equal(halos.length,1);
    const center = point.clone().addScaledVector(front, .08);
    center.y += .32 * height;
    assert.ok(positionOf(halos[0]).distanceTo(center) < .0001);
    const jewels = active(shape.JEWEL).map(positionOf);
    assert.equal(jewels.length,3);
    assert.ok(Math.abs(jewels[0].distanceTo(jewels[1]) - (church ? 1.94 : 1.24)) < .0001);
    assert.ok(Math.abs(jewels[2].y - point.y - (arched ? 2.68 : 2.06) * height) < .0001);
    return origin.getW(halos[0]);
  }
  player.position.copy(porch);
  frame();
  assert.ok(Math.abs(checkOutside() - ctx.uniforms.uTime.value) < .0001);
  const count = geometry.instanceCount;
  for (let index = 0; index < 12; index++) frame();
  assert.equal(geometry.instanceCount,count);
  player.position.copy(room.localToWorld(exit.position.clone().setZ(exit.position.z - 1.62)));
  camera.rotation.y = room.rotation.y;
  send('world:enter',{ house });
  frame();
  assert.equal(geometry.instanceCount,0);
  camera.rotation.y += Math.PI;
  frame();
  const interior = room.getObjectByName('vfx:threshold');
  assert.equal(interior.geometry, geometry);
  assert.ok(interior.visible && !module.object.visible);
  const halos = active(shape.HALO);
  assert.equal(halos.length,1);
  const inner = room.localToWorld(new Vector3(0,.32,exit.position.z - .25));
  assert.ok(positionOf(halos[0]).distanceTo(inner) < .0001);
  for (let index = 0; index < 125; index++) frame();
  assert.equal(interior.parent,null);
  assert.equal(geometry.instanceCount,0);
  player.position.copy(porch);
  const leave = ctx.uniforms.uTime.value;
  send('world:exit',{ house });
  frame();
  assert.equal(interior.parent,null);
  assert.ok(Math.abs(checkOutside() - leave - .32) < .0001);
  for (let index = 0; index < 145; index++) frame();
  assert.equal(geometry.instanceCount,0);
  module.dispose();
});

test('a full tier 0 trail yields space to an interaction without growing the batch', async () => {
  const { ctx, frame, active, geometry, module, player } = await fixture(0);
  for (let index=0; index<10; index++) cueVfx(ctx, { kind:'door',point:player.position,yaw:0 });
  frame();
  assert.equal(geometry.instanceCount,48);
  cueVfx(ctx,{kind:'hug',point:player.position});
  assert.equal(active(shape.HEART).length,3);
  assert.equal(geometry.instanceCount,48);
  module.dispose();
});

test('Santa burst uses the moving parcel at handover, never a generic gift or a cancelled visit', async () => {
  const { ctx, frame, send, module, active, geometry } = await fixture();
  const parcel = new Group();
  parcel.name = 'Quà Noel';
  ctx.scene.add(parcel);
  send('gift:open',{});
  send('sound:sfx',{ name:'sparkle' });
  for (let index = 0; index < 60; index++) frame();
  assert.equal(geometry.instanceCount,0);
  send('sound:sfx',{ name:'santa' });
  for (let index = 0; index < 45; index++) frame();
  assert.equal(geometry.instanceCount,0);
  parcel.position.set(4,1,8);
  frame();
  const crystals = active(shape.CRYSTAL);
  assert.equal(crystals.length,4);
  assert.equal(active(shape.GLINT).length,8);
  const origin = geometry.getAttribute('origin');
  assert.ok(crystals.every(index => Math.abs(origin.getX(index) - 4) < .16));
  for (let index = 0; index < 90; index++) frame();
  send('sound:sfx',{ name:'santa' });
  parcel.visible = false;
  for (let index = 0; index < 60; index++) frame();
  assert.equal(geometry.instanceCount,0);
  module.dispose();
});

test('wave, hug, memory and door pulse once; preserve story camera and release listeners', async () => {
  const { frame, active, send, ctx, module, camera } = await fixture();
  frame(0,false,'wave');
  const stars = active(shape.JEWEL).length;
  send('net:emote', { emote:'wave', local:true });
  frame(0,false,'wave');
  assert.ok(stars > 0);
  assert.equal(active(shape.JEWEL).length, stars);
  frame(0,false,'hug');
  assert.ok(active(shape.HEART).length > 0);
  cueVfx(ctx, { kind:'door', point:new Vector3(2,0,3), yaw:1 });
  assert.equal(active(shape.HALO).length, 1);
  send('world:enter');
  for (let index = 0; index < 60; index++) frame(4.35);
  assert.equal(module.object.visible, false);
  send('world:exit');
  frame(4.35);
  frame(4.35);
  assert.ok(camera.fov > 59.5);
  camera.fov = 41;
  ctx.player = null;
  send('mode:change', { mode:'story' });
  send('memory:open', { object:new Group() });
  frame();
  assert.equal(active(shape.HALO).length, 1);
  assert.equal(camera.fov, 41);
  module.dispose();
  send('memory:open', { object:new Group() });
  assert.equal(active(shape.HALO).length, 0);
});

test('no trail across respawn; no camera kick or shake with reduced motion', async () => {
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches:true });
  try {
    const { frame, send, active, camera, player, module } = await fixture();
    send('wings:open');
    for (let index = 0; index < 35; index++) frame(4.35);
    assert.ok(active(shape.SILK).length > 0);
    player.position.x += 5;
    frame();
    assert.equal(active(shape.SILK).length, 0);
    frame(0,true);
    for (let index = 0; index < 45; index++) {
      frame(4.35);
      assert.equal(camera.fov, 59.5);
      assert.equal(camera.quaternion.w, 1);
    }
    module.dispose();
  } finally {
    if (previous) globalThis.matchMedia = previous;
    else delete globalThis.matchMedia;
  }
});

test('wardrobe handshake, real wing tips and late close', async () => {
  const { ctx, frame, geometry, active, module, send } = await fixture();
  const actors = new Group(), her = new Group();
  actors.name = 'character';
  her.name = 'her';
  ctx.scene.add(actors);
  actors.add(her);
  const wing = new BufferGeometry();
  wing.setAttribute('position', new Float32BufferAttribute([0,0,0, 1.3,1.44,1, .1,0,0],3));
  const material = new ShaderMaterial({ uniforms:{ magic:{value:1} } });
  for (const sign of [1,-1]) {
    const mesh = new Mesh(wing,material);
    mesh.name = 'wardrobe:ice';
    mesh.scale.x = sign;
    her.add(mesh);
  }
  const event = new CustomEvent('wings:open',{ cancelable:true, detail:{character:'her'} });
  assert.equal(ctx.bus.dispatchEvent(event),false);
  frame(0,true);
  her.position.z += .12;
  frame(); frame();
  const origins = geometry.getAttribute('origin');
  const segments = active(shape.SILK);
  assert.equal(segments.length,2);
  assert.deepEqual(segments.map(index => origins.getX(index).toFixed(2)),['1.30','-1.30']);
  send('wings:close');
  for (let index=0; index<32; index++) frame();
  assert.equal(active(shape.SILK).length,0);
  module.dispose();
  wing.dispose(); material.dispose();
});

test('pre-impact shake decays, corrected pose survives; no print on ice or raised surfaces', async () => {
  const { player, camera, module, ctx, active, frame } = await fixture();
  player.position.y = 3;
  let contact;
  for (let index = 0; index < 60; index++) {
    frame();
    if (active(shape.WAVEFRONT).length) { contact = index; break; }
  }
  assert.ok(contact > 0);
  assert.ok(Math.abs(camera.quaternion.x) > .0005);
  for (let index=0; index<20; index++) frame();
  assert.equal(camera.quaternion.w,1);
  for (const surface of [new Vector3(30,0,-11),new Vector3(1,.4,3)]) {
    cueVfx(ctx, { kind:'step', left:true, point:surface });
    frame(4.35);
    assert.equal(active(shape.PRINT).length,0);
  }
  const disposed = [];
  const { geometry, material } = module.object;
  for (const resource of [geometry,material,material.uniforms.atlas.value]) {
    resource.addEventListener('dispose', () => disposed.push(resource));
  }
  camera.rotation.y = .7;
  const restored = camera.quaternion.clone();
  module.dispose();
  assert.equal(disposed.length,3);
  assert.ok(camera.quaternion.equals(restored));
});
