import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { createOrnaments } = await import('../../src/ornaments/index.ts');
hooks.deregister();

test('PF5: a swaying ornament and its raycast target retain the same local transform after a tap', async context => {
  context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async () => new THREE.Texture());
  const ctx = { base: '/', quality: { tier: 0 }, config: { memories: Array(6) }, envMap: null,
    bus: new EventTarget(), canvas: new EventTarget(), interactive: [], camera: new THREE.PerspectiveCamera(),
    uniforms: { uWind: { value: .35 }, uTime: { value: 0 }, uReveal: { value: 1 } } };
  const module = await createOrnaments(ctx);
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  module.object.getObjectByName('mercury').material.onBeforeCompile(shader);
  const poses = shader.uniforms.uHooks.value.image.data;
  assert.equal(ctx.interactive.length, 60);
  const offset = index => {
    const target = ctx.interactive[index];
    target.updateWorldMatrix(true, false);
    return new THREE.Matrix4().fromArray(poses, index * 16).invert().multiply(target.matrixWorld);
  };
  const before = ctx.interactive.map((target, index) => offset(index));
  const point = ctx.interactive[0].getWorldPosition(new THREE.Vector3());
  ctx.bus.dispatchEvent(new CustomEvent('tree:touch', { detail: { point, strength: 1 } }));
  ctx.uniforms.uTime.value = .15;
  module.update(.15, .15);
  assert(point.distanceTo(ctx.interactive[0].getWorldPosition(new THREE.Vector3())) > .01);
  for (const [index, original] of before.entries()) {
    const current = offset(index);
    assert(current.elements.every((value, slot) => Math.abs(value - original.elements[slot]) < .0001));
  }
  module.dispose();
  assert.equal(ctx.interactive.length, 0);
});
