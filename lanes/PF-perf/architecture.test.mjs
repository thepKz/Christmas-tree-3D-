import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three';

const hooks = registerHooks({
  resolve(specifier,context,next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) specifier += '.ts';
    return next(specifier,context);
  },
});
const { buildings, triangles } = await import('../../src/village/architecture.ts');
hooks.deregister();

test('PF15: static sites avoid identical uploads but reorder, shrink and restore across LOD changes', () => {
  const camera = new PerspectiveCamera(55, 1.8, .1, 80);
  const ctx = {camera,quality:{tier:1},player:{active:true,anim:'walk'}};
  const group = new Group();
  const sites = [-2,2].map(east => ({kind:'house_01', width:4, height:5, depth:4,
    center:new Vector3(east,0,-8), matrix:new Matrix4().makeTranslation(east,0,-8)}));
  const {refresh} = buildings(ctx,group,sites,{}, {roots:new Map()});
  const near = group.getObjectByName('house_01/craft'), far = group.getObjectByName('house_01/lod');
  const first = mesh => { const matrix = new Matrix4(); mesh.getMatrixAt(0,matrix); return matrix.elements[12]; };
  camera.position.set(-2,1,0);
  refresh(Infinity);
  assert.equal(near.count,2);
  assert.equal(first(near),-2);
  const version = near.instanceMatrix.version;
  const radius = near.boundingSphere.radius;
  camera.position.x = -1;
  refresh(Infinity);
  assert.equal(near.instanceMatrix.version,version);
  camera.position.x = 1;
  refresh(Infinity);
  assert.equal(first(near),2);
  assert.equal(near.instanceMatrix.version,version+1);
  camera.position.z = 9;
  refresh(Infinity);
  assert.equal(near.visible,false);
  assert.equal(far.count,2);
  refresh(triangles(far));
  assert.equal(far.count,1);
  assert.ok(far.boundingSphere.radius < radius);
  ctx.player.active = false;
  refresh(Infinity);
  assert.equal(far.visible,false);
  assert.equal(near.count,2);
  assert.equal(first(near),2);
  assert.equal(near.boundingSphere.radius,radius);
});
