import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';
import { World } from '../core/world.ts';
import { MEMORY_CLEAR_RADIUS, memorySlots, radiusAt } from './profile.ts';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(/^\.\.?\/[a-z/]+$/.test(specifier) ? specifier + '.ts' : specifier, context);
  },
});
const { createTree } = await import('./index.ts');
const { createLights } = await import('../lights/index.ts');
const { createOrnaments } = await import('../ornaments/index.ts');
const { layout } = await import('../ornaments/hanging.ts');
const { cascades } = await import('../ornaments/crown.ts');
hooks.deregister();

function fixture(tier, memories) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 1.75, radiusAt(1.75) + 2);
  return {
    camera, canvas: new EventTarget(), world: new World(), scene: new THREE.Scene(), envMap: null,
    quality: { tier }, config: { memories: Array(memories) }, base: '', bus: new EventTarget(), interactive: [],
    uniforms: { uTime: { value: 0 }, uReveal: { value: 1 }, uWind: { value: 0.35 } },
  };
}

function cost(module) {
  let calls = 0, triangles = 0;
  module.object.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    calls++;
    triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) * (mesh.count ?? 1) / 3;
  });
  return { calls, triangles };
}

for (const tier of [0, 1, 2]) {
  test('tier ' + tier + ': branch and bulb LOD, beat, star and cleanup', async context => {
    context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async () => new THREE.Texture());
    const ctx = fixture(tier, 6);
    const tree = await createTree(ctx);
    const ornaments = await createOrnaments(ctx);
    const lights = await createLights(ctx);
    const halo = lights.object.getObjectByName('Fairy light halation');
    const bulbs = lights.object.getObjectByName('Garland');
    const rhythm = halo.material.uniforms.uRhythm.value;
    const star = ornaments.object.getObjectByName('star');
    const mantle = tree.object.getObjectByName('Snow-laden tips');
    const tick = time => {
      ctx.uniforms.uTime.value = time;
      for (const module of [tree, lights, ornaments]) module.update(0);
    };
    const beat = () => ctx.bus.dispatchEvent(new CustomEvent('sound:beat', { detail: { beat: 1, bar: 1, bpm: 120 } }));
    tick(0);
    assert.ok(mantle.visible && mantle.count > 300);
    const close = cost(tree);
    assert.ok(close.calls <= 10 && close.triangles <= [45000, 90000, 220000][tier]);
    assert.ok(bulbs.visible && bulbs.count > 0 && bulbs.count < halo.count);
    assert.ok(cost(lights).calls <= 6 && cost(lights).triangles < 50000);
    assert.equal(rhythm.x, 0);
    beat();
    tick(0.07);
    assert.ok(rhythm.x > 0.3);
    ctx.camera.position.z += 2;
    tick(1);
    assert.equal(rhythm.x, 0);
    assert.ok(halo.visible && !bulbs.visible && mantle.visible);
    assert.ok(Math.abs(star.rotation.y) > 0.01);
    ctx.camera.position.z = 17;
    tick(2);
    assert.ok(!mantle.visible && cost(tree).triangles < close.triangles);
    ctx.camera.position.z = radiusAt(1.75) + 2;
    tick(3);
    assert.deepEqual(cost(tree), close);
    assert.ok(bulbs.visible && bulbs.count > 0);
    for (const module of [tree, lights, ornaments]) module.dispose();
    assert.equal(ctx.interactive.length, 0);
  });

  test('tier ' + tier + ': ornaments keep photo clearance and budget for 6 to 12 memories', async context => {
    context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async () => new THREE.Texture());
    const count = [60, 110, 180][tier];
    const fabric = cascades(tier);
    for (let memories = 6; memories <= 12; memories++) {
      const slots = layout(count, fabric.centers, memories);
      assert.equal(new Set(slots).size, count);
      for (const kind of ['round', 'gingerbread', 'nutcracker', 'bow']) {
        assert.ok(slots.some(slot => slot.kind === kind && slot.center.z > 1.9));
      }
      for (const { position } of memorySlots(memories)) {
        assert.ok(slots.every(slot => slot.position.distanceTo(position) >= MEMORY_CLEAR_RADIUS));
      }
      const ctx = fixture(tier, memories);
      const tree = await createTree(ctx);
      assert.ok(cost(tree).triangles <= [45000, 90000, 220000][tier]);
      tree.dispose();
      const ornaments = await createOrnaments(ctx);
      const { calls, triangles } = cost(ornaments);
      assert.ok(calls <= 7 && triangles <= [40000, 80000, 160000][tier], memories + ' memories: ' + triangles);
      assert.equal(ctx.interactive.length, count);
      ornaments.dispose();
    }
    fabric.geometry.dispose();
  });
}

test('reduced motion holds the crown and suppresses beat changes, including without rime', async context => {
  context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async file => {
    if (file === 'rime.webp') throw Error('offline');
    return new THREE.Texture();
  });
  const original = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  context.after(() => {
    if (original) globalThis.matchMedia = original;
    else delete globalThis.matchMedia;
  });
  const ctx = fixture(1, 6);
  const tree = await createTree(ctx);
  const lights = await createLights(ctx);
  const ornaments = await createOrnaments(ctx);
  ctx.bus.dispatchEvent(new CustomEvent('sound:beat', { detail: { beat: 0, bpm: 120, bar: 0 } }));
  ctx.uniforms.uTime.value = 0.07;
  for (const module of [tree, lights, ornaments]) module.update(0);
  assert.equal(ornaments.object.getObjectByName('star').rotation.y, 0);
  assert.equal(lights.object.getObjectByName('Garland').material.uniforms.uRhythm.value.x, 0);
  assert.ok(tree.object.getObjectByName('Snow-laden tips').material.map);
  for (const module of [tree, lights, ornaments]) module.dispose();
});
