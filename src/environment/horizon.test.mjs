import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';
import { disposeWorld, landscape } from './assets.ts';
import { cost } from './forest.ts';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '../render/ranges') return next('../render/ranges.ts', context);
    return next(specifier === './assets' ? './assets.ts' : specifier, context);
  },
});
const { horizon } = await import('./horizon.ts');
hooks.deregister();

for (const tier of [0, 1, 2]) {
  test(`tier ${tier}: horizon texture selection, geometry budget and disposal`, async context => {
    const loaded = [];
    context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async path => {
      loaded.push(path.split('/').pop());
      return new THREE.Texture();
    });
    const uniforms = { uTime: { value: 1 }, uWind: { value: .35 }, uReveal: { value: 1 } };
    const ctx = { quality: { tier }, base: '/', uniforms };
    const maps = await landscape(ctx);
    const root = new THREE.Group();
    horizon(ctx, root, maps, new THREE.Vector3(-.114, .193, -1).normalize());
    const high = tier === 2 ? '-hd' : '';
    const expected = tier ? [`quay${high}.webp`, `ridge${high}.webp`, 'spruce.webp'] : ['horizon.webp'];
    assert.deepEqual(loaded.filter(name => /^(quay|ridge|spruce|horizon)/.test(name)).sort(), expected);
    const { draws, triangles } = cost(root);
    assert.equal(draws, tier ? 3 : 1);
    assert(triangles > 0 && triangles <= [600, 20000, 37000][tier]);
    const textures = new Set(Object.values(maps));
    const tracked = new Set(textures);
    for (const mesh of root.children) {
      const { geometry, material } = mesh;
      assert(geometry.attributes.position.array.every(Number.isFinite));
      assert(geometry.attributes.uv.array.every(Number.isFinite));
      geometry.computeBoundingSphere();
      assert(geometry.boundingSphere.radius < 320);
      if (!tier) {
        assert.equal(material.map, maps.ridge);
        const { uv } = geometry.attributes;
        for (let first = 0; first < uv.count; first += 3) {
          const panel = Math.floor(uv.getY(first) * 3);
          for (let index = first; index < first + 3; index++) {
            assert.equal(Math.floor(uv.getY(index) * 3), panel);
            assert(uv.getX(index) > 0 && uv.getX(index) < 1);
          }
        }
        continue;
      }
      assert.equal(material.uniforms.uTime, uniforms.uTime);
      assert(!material.transparent || material.forceSinglePass);
      if (material.uniforms.shade) tracked.add(material.uniforms.shade.value);
      if (material.name === 'Alpine skyline') {
        const { position, blade } = geometry.attributes;
        const layers = new Set();
        let firs = 0;
        for (let index = 0; index < position.count; index++) {
          if (!blade.getX(index)) {
            layers.add(blade.getY(index));
            continue;
          }
          assert(Math.abs(blade.getX(index)) <= 5);
          if (index % 4) continue;
          firs++;
          assert(Math.hypot(position.getX(index), position.getZ(index)) >= 79.99);
          assert(position.getY(index + 2) > position.getY(index));
        }
        assert(firs > 3000);
        assert.deepEqual(layers, new Set([-1, 0, 1]));
      }
    }
    const disposals = new Map();
    for (const texture of tracked) texture.addEventListener('dispose', () => {
      disposals.set(texture, (disposals.get(texture) ?? 0) + 1);
    });
    disposeWorld(root, textures);
    for (const texture of tracked) assert.equal(disposals.get(texture), 1);
  });
}

test('a missing quay falls back to one painted draw and releases partially loaded layers', async context => {
  const disposed = [];
  context.mock.method(THREE.TextureLoader.prototype, 'loadAsync', async path => {
    if (path.endsWith('/quay.webp')) throw new Error('offline');
    const texture = new THREE.Texture();
    texture.addEventListener('dispose', () => disposed.push(texture.name));
    return texture;
  });
  const ctx = { quality: { tier: 1 }, base: '/' };
  const maps = await landscape(ctx);
  const root = new THREE.Group();
  horizon(ctx, root, maps, new THREE.Vector3());
  assert.deepEqual(disposed.sort(), ['ridge', 'spruce']);
  assert.equal(maps.ridge.name, 'horizon');
  assert.equal(cost(root).draws, 1);
  disposeWorld(root, new Set(Object.values(maps)));
});
