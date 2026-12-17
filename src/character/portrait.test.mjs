import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fabrics } from './toon.ts';
import { tuneMToon } from './mtoon.ts';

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
  assert.equal(her.fill.uniforms.silk.value,null);
  assert.equal(her.fill.defines.LOW,1);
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

test('directional target, mirror side and vertical hold are independent per animated head', context => {
  const {scene,head,shop,her,him} = fixture(context,2);
  const sun = new THREE.DirectionalLight();
  sun.target.position.set(1,1,1);
  sun.position.set(2,1,2);
  scene.add(sun,sun.target);
  shop.scan();
  const left = her.fill.uniforms.faceLight.value;
  const right = him.fill.uniforms.faceLight.value;
  assert.equal(her.fill.uniforms.silk.value,him.fill.uniforms.silk.value);
  her.update(head);
  head.rotation.y = Math.PI/2;
  him.update(head);
  assert.ok(Math.abs(left.x-.25)<1e-6 && left.y===0);
  assert.ok(Math.abs(right.x-.25)<1e-6 && right.y===1);
  sun.position.set(1,3,1);
  him.update(head);
  assert.ok(Math.abs(right.x-.25)<1e-6 && right.y===1);
  sun.position.set(0,1,1);
  him.update(head);
  assert.ok(Math.abs(right.x-1)<1e-6);
  assert.equal(left.x,.25);
  assert.equal(her.outline.uniforms.faceLight.value,left);
  her.dispose();
});

test('MToon keeps authored face textures, eye paint and non-VRM materials untouched', () => {
  const shaded = {name:'Face',isMToonMaterial:true,shadeMultiplyTexture:{},shadeColorFactor:new THREE.Color()};
  const skin = {...shaded,shadeMultiplyTexture:null,shadeColorFactor:new THREE.Color()};
  const hair = {name:'Hair_Front',isMToonMaterial:true};
  const eye = {name:'Face_Eyebrow',isMToonMaterial:true};
  const cloth = {name:'Winter',isMToonMaterial:true};
  const base = {name:'Skin'};
  const root = new THREE.Mesh(new THREE.BufferGeometry(),[skin,shaded,hair,eye,base,cloth]);
  tuneMToon(root);
  assert.deepEqual(skin.shadeColorFactor.toArray(),[.779,.626,.633]);
  tuneMToon(root,'him');
  assert.deepEqual(skin.shadeColorFactor.toArray(),[.665,.676,.803]);
  assert.equal(shaded.shadeColorFactor.getHex(),0xffffff);
  assert.equal(skin.shadingShiftFactor,.28);
  assert.equal(hair.shadingToonyFactor,.92);
  assert.equal(cloth.giEqualizationFactor,.70);
  assert.equal(eye.shadingToonyFactor,undefined);
  assert.equal(base.shadingToonyFactor,undefined);
  root.geometry.dispose();
});

test('MToon isolates Winter hair UVs, keeps eye paint and lets W drive the outline fade', () => {
  const shader = name => ({name,isMToonMaterial:true,fragmentShader:'col += totalEmissiveRadiance;'});
  const body = shader('Winter'), eyes = shader('eye_over'), coat = shader('Winter'), iris = shader('Iris');
  const ink = {...shader('Winter (Outline)'),isOutline:true,outlineColorFactor:new THREE.Color(),
    vertexShader:'outlineWidthFactor * worldNormalLength',outlineWidthFactor:.0026};
  const root = new THREE.Mesh(new THREE.BufferGeometry(),[body,body,ink]);
  root.name = 'herBody';
  root.add(new THREE.Mesh(root.geometry,[coat,iris,eyes]));
  tuneMToon(root,'her');
  tuneMToon(root,'her');
  assert.match(body.fragmentShader,/uv.x < .5 && uv.y > .5/);
  assert.equal(body.fragmentShader.match(/float winterLight/g).length,1);
  assert.match(eyes.fragmentShader,/dot\(wet,wet\)/);
  assert.match(iris.fragmentShader,/diffuseColor.rgb/);
  assert.equal(coat.fragmentShader,'col += totalEmissiveRadiance;');
  assert.equal(ink.outlineWidthFactor,.0026);
  assert.match(ink.vertexShader,/outlineWidthFactor \* .68/);
  assert.deepEqual(ink.outlineColorFactor.toArray(),[.046,.018,.037]);
  root.geometry.dispose();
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
