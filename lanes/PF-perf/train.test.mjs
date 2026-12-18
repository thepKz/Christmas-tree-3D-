import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';

const hooks = registerHooks({
  load(url, context, next) {
    if (!url.endsWith('/src/props/craft.ts')) return next(url, context);
    const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' });
    return { format: 'module', shortCircuit: true, source };
  },
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { railway } = await import('../../src/props/railway.ts');
const { disposeMeshes } = await import('../../src/props/craft.ts');
hooks.deregister();

test('PF5: mobile carriages, linkage, wheels and whistle targets match the unbatched train', () => {
  const fx = { shadow() {}, halo() {}, pool() {}, cloud() {}, glint() {} };
  for (const multi of [true, false]) {
    const ctx = { interactive: [], canvas: new EventTarget(), camera: new THREE.PerspectiveCamera(), quality: { tier: 0 },
      uniforms: { uTime: { value: 0 }, uWind: { value: .35 } }, renderer: { extensions: { has: () => multi } } };
    const { group, update, dispose } = railway(ctx, new THREE.MeshStandardMaterial());
    const batch = group.children.find(child => child.isBatchedMesh);
    assert.equal(!!batch, multi);
    assert.equal(ctx.interactive.length, 3);
    for (const time of [.01, .3, 1.5]) {
      ctx.uniforms.uTime.value = time;
      update(.1, fx);
      group.updateMatrixWorld(true);
      const engine = ctx.interactive[0];
      const center = engine.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(engine.matrixWorld);
      const ray = new THREE.Raycaster(center.clone().add(new THREE.Vector3(0, 2, 0)), new THREE.Vector3(0, -1, 0));
      assert.equal(ray.intersectObjects(ctx.interactive, false)[0]?.object, engine);
      const parts = [group.getObjectByName('Đường ray'), ...ctx.interactive, engine.children[0]];
      for (const [index, part] of parts.entries()) {
        if (!multi) { assert(part.visible); continue; }
        const pose = new THREE.Matrix4();
        batch.getMatrixAt(index, pose);
        const points = part.geometry.attributes.position;
        const point = new THREE.Vector3();
        for (let vertex = 0; vertex < points.count; vertex++) {
          point.fromBufferAttribute(points,vertex).applyMatrix4(pose);
          assert(batch.boundingSphere.containsPoint(point));
        }
        pose.premultiply(group.matrixWorld);
        assert(pose.elements.every((value, slot) => Math.abs(value - part.matrixWorld.elements[slot]) < 1e-6));
      }
      let calls = 0;
      group.traverseVisible(child => { if (child.isMesh) calls++; });
      assert.equal(calls, multi ? 1 : 6);
      const wheels = group.children.find(child => child.isInstancedMesh);
      assert.equal(wheels.count,14);
      if (multi) for (let index = 0; index < wheels.count; index++) {
        const pose = new THREE.Matrix4(), original = new THREE.Matrix4();
        batch.getMatrixAt(parts.length + index,pose);
        wheels.getMatrixAt(index,original);
        assert(pose.equals(original));
      }
    }
    dispose();
    disposeMeshes(group);
    assert.equal(ctx.interactive.length, 0);
  }
});
