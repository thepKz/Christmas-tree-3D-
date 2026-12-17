import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';
import { layout } from '../village/layout.ts';
import { cost } from './forest.ts';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('.') && !specifier.endsWith('.ts') ? specifier + '.ts' : specifier, context);
  },
});
const { landscape } = await import('../village/landscape.ts');
const { dressStreets } = await import('./streets.ts');
hooks.deregister();

for (const tier of [0,1,2]) {
  test(`tier ${tier}: the village and drifts share one shader, restore on either teardown order`, () => {
    const scene = new THREE.Scene(), village = new THREE.Group();
    village.name = 'village';
    const atlas = new THREE.Texture();
    const reveal = { value: .47 };
    const sites = layout(tier);
    const street = landscape(tier,sites,{ uReveal: reveal });
    const { material, geometry } = street;
    const original = material.fragmentShader;
    const base = cost(street);
    let released = 0, disposed = 0;
    atlas.addEventListener('dispose', () => released++);
    const restore = dressStreets({ scene, quality: { tier } },atlas);
    village.add(street);
    scene.add(village);
    assert.equal(material.uniforms.uReveal,reveal);
    assert.equal(material.uniforms.streetAtlas.value,atlas);
    assert.equal(material.fragmentShader.includes('float facets('),tier !== 0);
    assert.equal(street.geometry,geometry);
    const total = cost(street);
    assert.equal(total.draws-base.draws,tier ? 1 : 0);
    assert.ok(total.triangles-base.triangles <= [0,13000,25000][tier]);
    const banks = street.getObjectByName('snow/drifts');
    if (tier) {
      assert.equal(banks.material,material);
      banks.geometry.addEventListener('dispose', () => disposed++);
      const { position, normal, pools, approaches } = banks.geometry.attributes;
      for (const attribute of [position, normal, pools, approaches]) {
        assert.equal(attribute.count,position.count);
        assert.ok(attribute.array.every(Number.isFinite));
      }
      const ray = new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
      const clearance = (east,south) => {
        ray.ray.origin.set(east,4,south);
        const ground = ray.intersectObject(street,false)[0].point;
        return (ray.intersectObject(banks,false)[0]?.point.y ?? ground.y) - ground.y;
      };
      for (const {kind,center} of sites) {
        if (kind === 'lamp_post' || kind === 'bench') assert.ok(clearance(center.x,center.z) > .065);
      }
      assert.equal(clearance(-1.4444,-32),0);
      assert.ok(clearance(-3.62,-32.45) > .15);
      assert.equal(clearance(0,6),0);
    }
    if (tier === 1) scene.remove(village);
    restore();
    assert.equal(material.fragmentShader,original);
    assert.equal(material.uniforms.streetAtlas,undefined);
    assert.equal(released,1);
    assert.equal(disposed,tier ? 1 : 0);
    assert.deepEqual(cost(street),base);
    scene.remove(village);
    scene.add(village);
    assert.equal(material.fragmentShader,original);
    material.dispose();
    geometry.dispose();
  });
}

test('missing atlas, missing village or incompatible ground keeps the original surface', () => {
  const scene = new THREE.Scene(), village = new THREE.Group();
  village.name = 'village';
  const ctx = { scene, quality: { tier: 1 } };
  const street = landscape(1,[],{});
  const original = street.material.fragmentShader;
  village.add(street);
  const skip = dressStreets(ctx,null);
  scene.add(village);
  assert.equal(street.material.fragmentShader,original);
  skip();
  scene.remove(village);
  const release = dressStreets(ctx,new THREE.Texture());
  street.material.fragmentShader = 'void main() {}';
  scene.add(new THREE.Group(),village);
  assert.equal(street.material.fragmentShader,'void main() {}');
  assert.equal(street.children.length,0);
  release();
  street.material.dispose();
  street.geometry.dispose();
});
