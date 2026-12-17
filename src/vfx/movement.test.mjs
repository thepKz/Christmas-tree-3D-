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
  return next(/^\.\.?\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
} });
const { createVfx } = await import('./index.ts');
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

async function fixture(tier = 1, hz = 60) {
  const bus = new EventTarget(), world = new World(), body = new Group();
  const camera = new PerspectiveCamera(59.5, 844/390);
  const motion = locomotion(world, body.position);
  motion.spawn();
  const player = { active:true, position:body.position, yaw:Math.PI, velocity:motion.velocity, anim:'idle' };
  body.rotation.y = player.yaw;
  const send = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  const uniforms = { uTime:{ value:0 }, uReveal:{ value:1 }, uWind:{ value:.35 } };
  const ctx = { player, world, camera, bus, scene:new Scene(), emit:send, base:'/gift/', quality:{ tier }, uniforms };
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
