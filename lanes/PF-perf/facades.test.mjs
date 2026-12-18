import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { facadeBatches } from '../../src/render/facades.ts';
import { Batch, finish } from '../../src/village/batch.ts';
import { facade } from '../../src/village/materials.ts';

function fixture() {
  const scene = new THREE.Scene(), village = new THREE.Group();
  village.name = 'village';
  scene.add(village);
  const uniforms = { uTime: { value: 1 }, uReveal: { value: 1 } };
  const surface = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), normalMap: new THREE.Texture() });
  function add(kind, material) {
    const shape = new Batch();
    shape.box(0,0,0,1,1,1,0xffffff,kind);
    const mesh = new THREE.InstancedMesh(shape.build(), material, 1);
    village.add(mesh);
    return mesh;
  }
  return { scene, village, uniforms, surface, add };
}

test('facades: shared atlas preserves the lamp glass, bench, plain railing and their independent transforms', () => {
  const { scene, village, uniforms, surface, add } = fixture();
  const plain = add(finish.timber, facade(uniforms));
  const bench = add(finish.atlas, facade(uniforms, false, surface));
  const glass = new THREE.Texture();
  const lamp = add(finish.glass, facade(uniforms, false, surface, glass));
  const position = new THREE.Matrix4().makeTranslation(4,2,1);
  lamp.setMatrixAt(0,position);
  const sync = facadeBatches(scene);
  assert.equal(sync.length,1);
  sync[0]();
  const batch = village.children.find(child => child.isBatchedMesh);
  assert.equal(batch.instanceCount,3);
  assert.equal(batch.material.uniforms.glass.value,glass);
  assert.equal(batch.material.uniforms.relief.value,surface.normalMap);
  assert.equal(batch.material.uniforms.atlas.value,surface.map);
  assert.equal(batch.material.uniforms.uTime,uniforms.uTime);
  const matrix = new THREE.Matrix4();
  batch.getMatrixAt(0,matrix);
  assert.ok(matrix.equals(position));
  let writes = 0;
  const update = batch.setMatrixAt.bind(batch);
  batch.setMatrixAt = (id, value) => { writes++; return update(id, value); };
  lamp.instanceMatrix.needsUpdate = true;
  sync[0]();
  assert.equal(writes,0);
  for (const mesh of [lamp,bench,plain]) mesh.visible = false;
  sync[0]();
  assert.equal(batch.visible,false);
  for (const mesh of [lamp,bench,plain]) mesh.visible = true;
  sync[0]();
  assert.equal(batch.visible,true);
  assert.equal(writes,0);
  lamp.count = 0;
  sync[0]();
  assert.equal(batch.getVisibleAt(0),false);
  lamp.count = 1;
  lamp.setMatrixAt(0,position.makeTranslation(7,3,2));
  lamp.instanceMatrix.needsUpdate = true;
  sync[0]();
  batch.getMatrixAt(0,matrix);
  assert.ok(matrix.equals(position) && batch.getVisibleAt(0));
  assert.equal(writes,1);
  lamp.material.dispose();
  assert.equal(batch.parent,null);
  for (const original of [lamp,bench,plain]) assert.ok(original.layers.isEnabled(0));
});

test('PF11: shared alpine textures across GLBs, only with compatible sampler and orientation', () => {
  const { scene, uniforms, surface, add } = fixture();
  surface.map.name = 'alpine';
  surface.normalMap.name = 'alpine_normal';
  const make = () => ({ map: surface.map.clone(), normalMap: surface.normalMap.clone() });
  const market = make(), changed = make(), flipped = make();
  changed.map.wrapS = THREE.RepeatWrapping;
  flipped.normalMap.flipY = !surface.normalMap.flipY;
  const houses = add(finish.atlas, facade(uniforms,false,surface));
  const stall = add(finish.atlas, facade(uniforms,false,market));
  const other = add(finish.atlas, facade(uniforms,false,changed));
  const inverted = add(finish.atlas, facade(uniforms,false,flipped));
  assert.equal(facadeBatches(scene).length,0);
  const sync = facadeBatches(scene,true);
  assert.equal(sync.length,1);
  sync[0]();
  assert(!houses.layers.isEnabled(0) && !stall.layers.isEnabled(0));
  assert(other.layers.isEnabled(0) && inverted.layers.isEnabled(0));
});

test('facades: never substitute sampled maps, near/far variants or unrelated uniforms', () => {
  const { scene, uniforms, surface, add } = fixture();
  const glass = new THREE.Texture();
  add(finish.glass, facade(uniforms, false, surface, glass));
  add(finish.glass, facade(uniforms, false, surface, new THREE.Texture()));
  add(finish.glass, facade(uniforms, false, surface));
  add(finish.atlas, facade(uniforms));
  add(finish.glass, facade(uniforms, true, surface, glass));
  add(finish.atlas, facade({ ...uniforms, uReveal: { value: 0 } }, false, surface));
  add(finish.atlas, facade(uniforms, false, { ...surface, map: new THREE.Texture() }));
  assert.equal(facadeBatches(scene).length,0);
});
