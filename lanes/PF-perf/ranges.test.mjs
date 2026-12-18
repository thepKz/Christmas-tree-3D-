import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { clipSections, clipVillage } from '../../src/render/ranges.ts';

test('camera changes restore the original index ranges, including rotating pendants at the frame edge', () => {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry());
  const { index } = mesh.geometry;
  const original = [...index.array];
  clipSections(mesh, [
    { end: 3, bounds: new THREE.Sphere(new THREE.Vector3(-1.4,0,-1), .5) },
    { end: 6, bounds: new THREE.Box3(new THREE.Vector3(2,-1,-2), new THREE.Vector3(3,1,-1)) },
  ]);
  const render = (eye, offset = 0) => {
    camera.position.x = eye;
    camera.updateMatrixWorld();
    mesh.matrixWorld.makeTranslation(offset,0,0);
    mesh.onBeforeRender(null, null, camera);
    return [...index.array.slice(0, mesh.geometry.drawRange.count)];
  };
  assert.deepEqual(render(0), original.slice(0,3));
  assert.deepEqual(render(2), original.slice(3));
  const version = index.version;
  assert.deepEqual(render(2.2), original.slice(3));
  assert.equal(index.version, version);
  assert.deepEqual(render(6), []);
  assert.deepEqual(render(6, 6), original.slice(0,3));
  camera.zoom = .25;
  camera.updateProjectionMatrix();
  assert.deepEqual(render(0), original);
});

test('PF15: stopping without moving the camera restores details at the same projection', () => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry());
  const camera = new THREE.PerspectiveCamera(55,1,.1,100);
  const original = [...mesh.geometry.index.array];
  let inspecting = false;
  const bounds = new THREE.Sphere(new THREE.Vector3(0,0,-2),1);
  clipSections(mesh,[{end:3,bounds,enabled:()=>inspecting},{end:6,bounds}]);
  mesh.onBeforeRender(null,null,camera);
  assert.equal(mesh.geometry.drawRange.count,3);
  inspecting = true;
  mesh.onBeforeRender(null,null,camera);
  assert.equal(mesh.geometry.drawRange.count,6);
  assert.deepEqual([...mesh.geometry.index.array],original);
});

test('PF10: only the changed suffix of a visible index buffer is uploaded', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry());
  const { index } = mesh.geometry;
  const original = [...index.array];
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
  const section = (end, east) => ({ end, bounds:new THREE.Sphere(new THREE.Vector3(east,0,-1),.1) });
  clipSections(mesh,[section(12,0),section(24,-.98),section(36,.95)]);
  const move = east => {
    camera.position.x = east;
    camera.updateMatrixWorld();
    mesh.onBeforeRender(null,null,camera);
  };
  move(.4);
  assert.deepEqual(index.updateRanges,[{ start:12,count:12 }]);
  assert.deepEqual([...index.array.slice(0,24)],[...original.slice(0,12),...original.slice(24)]);
  index.clearUpdateRanges();
  move(-.4);
  assert.deepEqual([...index.array.slice(0,24)],original.slice(0,24));
  move(0);
  assert.deepEqual(index.updateRanges,[{ start:12,count:24 }]);
  assert.deepEqual([...index.array],original);
  index.clearUpdateRanges();
  move(-.4);
  assert.equal(mesh.geometry.drawRange.count,24);
  assert.deepEqual(index.updateRanges,[]);
});

test('plaza only clips static surfaces, leaving animated and unrelated meshes unchanged', () => {
  const scene = new THREE.Scene(), village = new THREE.Group();
  village.name = 'village';
  scene.add(village);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(50,50,50,50), new THREE.ShaderMaterial());
  road.name = 'snow/streets';
  const unknown = road.clone();
  unknown.geometry = road.geometry.clone();
  unknown.name = 'new-prop';
  const banks = new THREE.Mesh(road.geometry.clone(),road.material);
  banks.name = 'snow/drifts';
  road.add(banks);
  const actors = new THREE.InstancedMesh(road.geometry, road.material, 3);
  const pond = new THREE.InstancedMesh(road.geometry, new THREE.ShaderMaterial({ defines: { MIRROR: 1 },
    uniforms: { pond: { value: new THREE.Vector4(30,0,6,4) } } }), 2);
  pond.name = 'ice/reflections';
  village.add(road, unknown, actors, pond);
  clipVillage(scene);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 100);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  road.onBeforeRender(null, null, camera);
  banks.onBeforeRender(null,null,camera);
  assert(banks.geometry.drawRange.count > 0 && banks.geometry.drawRange.count < banks.geometry.index.count);
  assert(road.geometry.drawRange.count > 0 && road.geometry.drawRange.count < road.geometry.index.count);
  assert.equal(unknown.onBeforeRender, THREE.Object3D.prototype.onBeforeRender);
  assert.equal(unknown.geometry.drawRange.count, Infinity);
  assert.equal(actors.onBeforeRender, THREE.Object3D.prototype.onBeforeRender);
  assert(pond.boundingSphere.containsPoint(new THREE.Vector3(35, .022, 0)));
});
