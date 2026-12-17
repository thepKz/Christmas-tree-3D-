import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fabrics } from './toon.ts';

function fixture(context, tier) {
  const scene = new THREE.Scene(), head = new THREE.Object3D();
  scene.add(head);
  const uniforms = { uReveal:{value:1}, uWind:{value:.35}, uTime:{value:0} };
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(1,2,4);
  context.mock.method(THREE.TextureLoader.prototype,'load', name => {
    const map = new THREE.Texture();
    map.name = name;
    return map;
  });
  const shop = fabrics({scene,camera,base:'/',quality:{tier},uniforms});
  const her = shop.material('her'), him = shop.material('him');
  context.after(() => { him.dispose(); shop.dispose(); });
  return {shop,head,her,him,scene,uniforms};
}

test('shared atlas survives a single VRM swap; expressions are independent, tier zero has no ink', context => {
  const {her,him} = fixture(context,0);
  const portrait = her.fill.uniforms.portrait.value;
  assert.equal(portrait.name,'expressions.webp');
  assert.equal(portrait,him.fill.uniforms.portrait.value);
  assert.equal(her.outline,null);
  assert.notEqual(her.expression,him.expression);
  assert.equal(her.fill.uniforms.ready.value,0);
  let disposed = false;
  portrait.addEventListener('dispose', () => { disposed = true; });
  her.dispose();
  assert.equal(disposed,false);
});

test('face light rotates with the head and a nearby lantern adds warm rim without a point light', context => {
  const {scene,head,her,shop,uniforms} = fixture(context,2);
  const {headLight,glow} = her.fill.uniforms;
  head.position.set(20,1.4,0);
  shop.scan();
  her.update(head);
  const away = glow.value.r;
  const lantern = new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),1);
  lantern.name = 'lanterns/glints';
  lantern.setMatrixAt(0,new THREE.Matrix4().makeScale(2.73,2.73,2.73).setPosition(20,3,1));
  scene.add(lantern);
  shop.scan();
  her.update(head);
  assert.ok(glow.value.r > away && glow.value.r > glow.value.b);
  const incidence = headLight.value.x;
  head.rotation.y = Math.PI;
  her.update(head);
  assert.notEqual(headLight.value.x,incidence);
  uniforms.uReveal.value = 0;
  her.update(head);
  assert.equal(glow.value.r,0);
  her.dispose();
  lantern.geometry.dispose(); lantern.material.dispose(); lantern.dispose();
});

test('breath uses the scene clock, separate phases, no depth writes and one quad per actor', context => {
  const {shop,uniforms,her:portrait} = fixture(context,1);
  const her = shop.breath('her'), him = shop.breath('him');
  assert.equal(her.geometry.index.count,6);
  assert.equal(him.geometry,her.geometry);
  assert.equal(her.material.depthWrite,false);
  assert.equal(her.material.uniforms.uTime,uniforms.uTime);
  assert.notEqual(her.material.uniforms.phase.value,him.material.uniforms.phase.value);
  portrait.dispose(); her.material.dispose(); him.material.dispose();
});
