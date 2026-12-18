import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { blender, fringeProfile, hairLayout } from './blender.ts';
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
  const canvas = {height:375};
  const shop = fabrics({scene,camera,canvas,base:'/',quality:{tier},uniforms});
  const her = shop.material('her'), him = shop.material('him');
  context.after(() => { him.dispose(); shop.dispose(); });
  return {shop,head,her,him,scene,camera,canvas,uniforms};
}

test('hair reads lock UV and width only on the hair surface, with atlas and rest fallbacks', () => {
  const geometry = new THREE.BufferGeometry();
  const uv = new THREE.Float32BufferAttribute([0,0, .5,.509, .25,.99],2);
  geometry.setAttribute('_surface',new THREE.Float32BufferAttribute([2,1, 4,.04, 4,.02],2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute([1,1,1, .21,1,.85, .21,1,.02],3));
  assert.equal(hairLayout(geometry),'HAIR_REST');
  geometry.setAttribute('uv',uv);
  assert.equal(hairLayout(geometry),'HAIR_ATLAS');
  uv.setY(1,0);
  assert.equal(hairLayout(geometry),'HAIR_LOCKS');
  geometry.deleteAttribute('color');
  assert.equal(hairLayout(geometry),'HAIR_REST');
  uv.setY(2,0);
  assert.equal(hairLayout(geometry),'HAIR_REST');
});

test('fringe traces only the nearest lower edge of front hair, leaving openings above the eyes', () => {
  const geometry = new THREE.BufferGeometry();
  const positions = [], surfaces = [];
  for (const [kind,depth,left,right,height] of [
    [4,.115,-.09,-.009,.022], [4,.11,.012,.09,.031], [4,.121,.024,.06,.013],
    [4,-.11,-.09,.09,.001], [2,.14,-.09,.09,.002], [4,.14,-.09,.09,-.2],
  ]) {
    positions.push(left,1+height,depth, right,1+height,depth, left,1+height+.03,depth);
    surfaces.push(kind,1, kind,1, kind,1);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('_surface',new THREE.Float32BufferAttribute(surfaces,2));
  geometry.setIndex(Array.from({length:positions.length/3},(_,index) => index));
  const map = fringeProfile(geometry,1);
  const {data,width} = map.image;
  assert.equal(map.colorSpace,THREE.NoColorSpace);
  assert.equal(map.magFilter,THREE.LinearFilter);
  const heightAt = offset => Math.round(data[Math.floor((offset/192+.5)*width)]/2.55-25);
  assert.deepEqual([-35,0,20,40,73].map(heightAt),[22,75,31,13,31]);
  map.dispose();
  geometry.dispose();
});

test('play shading tracks projected size, not distance alone, across zoom and resolution', context => {
  const {camera,canvas,head,her} = fixture(context,1);
  const {play} = her.fill.uniforms;
  assert.equal(her.outline.uniforms.play,play);
  camera.position.set(0,0,4);
  camera.fov = 60;
  camera.updateProjectionMatrix();
  her.update(head);
  assert.equal(play.value,1);
  canvas.height *= 2;
  her.update(head);
  const mid = play.value;
  assert.ok(mid > 0 && mid < 1);
  canvas.height /= 2;
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  her.update(head);
  assert.equal(play.value,mid);
  camera.position.z = .82;
  her.update(head);
  assert.equal(play.value,0);
  her.dispose();
});

test('GLB uses the final passenger transform and camera once per render, even when eyes draw first', async context => {
  const {camera,shop,her} = fixture(context,1);
  context.after(() => her.dispose());
  const folder = new URL('../../public/characters/her/',import.meta.url);
  const contract = JSON.parse(await readFile(new URL('skeleton.json',folder),'utf8'));
  const {fetch,self,createImageBitmap} = globalThis;
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({close(){}});
  context.after(() => {
    if (self) globalThis.self = self; else delete globalThis.self;
    if (createImageBitmap) globalThis.createImageBitmap = createImageBitmap; else delete globalThis.createImageBitmap;
  });
  context.mock.method(globalThis,'fetch',async url => typeof url === 'string' && url.startsWith(folder.href)
    ? new Response(await readFile(new URL(url))) : fetch(url));
  context.mock.method(THREE.TextureLoader.prototype,'loadAsync',async () => new THREE.Texture());
  const rig = await blender(folder.href,contract,shop,new AbortController().signal);
  assert.ok(rig);
  context.after(() => rig.dispose());
  const eyes = rig.root.getObjectByName('eye_over'), face = rig.root.getObjectByName('Face');
  const passes = [];
  rig.root.traverse(mesh => { if (mesh.isSkinnedMesh) passes.push(mesh); });
  assert.equal(passes.length+1,6);
  assert.ok(passes.every(mesh => mesh.material.defines.TWO_WEIGHTS));
  const hulls = passes.filter(mesh => mesh.material.defines.INK);
  assert.equal(hulls.length,2);
  const body = rig.root.getObjectByName('herBody');
  const layout = hairLayout(body.geometry);
  assert.notEqual(layout,'HAIR_REST');
  assert.equal(body.material.defines[layout],1);
  assert.equal(Boolean(body.material.defines.HAIR_RING),Boolean(body.geometry.attributes.uv1));
  assert.equal(eyes.material.defines.FRINGE_INK,undefined,'acting owns the selective brow and lash pass');
  assert.ok(face.material.uniforms.fringeMap.value.image.data.some(sample => sample < 150));
  assert.equal(hulls.find(mesh => mesh.parent === body).material.defines[layout],1);
  for (const hull of hulls) {
    assert.equal(hull.material.side,THREE.BackSide);
    assert.equal(hull.geometry,hull.parent.geometry);
    assert.equal(hull.geometry.attributes._outline.count,hull.geometry.attributes.position.count);
  }
  const {eyeView,glow,play} = eyes.material.uniforms;
  assert.equal(face.material.uniforms.play,play);
  const renderer = {info:{render:{frame:1}}};
  camera.position.set(0,1.6,5);
  rig.update(0);
  face.onBeforeRender(renderer);
  const ground = glow.value.r;
  assert.ok(play.value > .9 && eyeView.value.z > .95);
  rig.root.position.y = 15;
  camera.position.set(0,16.6,-1);
  camera.lookAt(0,16.6,0);
  renderer.info.render.frame++;
  eyes.onBeforeRender(renderer);
  assert.ok(glow.value.r < ground*.2 && eyeView.value.z < -.95);
  assert.equal(play.value,0);
  camera.position.z = 5;
  camera.lookAt(0,16.6,0);
  face.onBeforeRender(renderer);
  assert.equal(play.value,0);
  renderer.info.render.frame++;
  face.onBeforeRender(renderer);
  assert.ok(play.value > .9);

  const {albedo,distanceMap} = face.material.uniforms;
  assert.equal(albedo.value.colorSpace,THREE.SRGBColorSpace);
  assert.equal(distanceMap.value.colorSpace,THREE.NoColorSpace);
  assert.equal(distanceMap.value.flipY,false);
  assert.equal(eyes.material.uniforms.albedo.value.colorSpace,THREE.SRGBColorSpace);
  assert.equal(eyes.material.defines.GLINT,1);
  for (const blink of [0,.5,1,0]) {
    rig.expression.z = blink;
    rig.update(0);
    assert.equal(eyes.material.uniforms.catchlight.value,1-blink);
  }
});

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

test('film ramps keep warm, distinct shadows and share one filtered matcap with a loading fallback', context => {
  const {her,him} = fixture(context,0);
  const {palette,matcap,gilded} = her.fill.uniforms;
  assert.equal(matcap.value,him.fill.uniforms.matcap.value);
  assert.equal(matcap.value.name,'gilt.webp');
  assert.equal(matcap.value.colorSpace,THREE.SRGBColorSpace);
  assert.equal(gilded.value,0);
  assert.equal(palette.value,him.fill.uniforms.palette.value);
  assert.equal(palette.value.minFilter,THREE.LinearFilter);
  const {data,width,height} = palette.value.image;
  assert.equal(height,9);
  const shadows = new Set();
  for (const row of [0,2,4,5,7,8]) {
    const start = row*width*4;
    shadows.add(data.slice(start,start+3).join(','));
    assert.ok(data[start]>data[start+2] && data[start+2]>0);
    assert.ok(data[start+1]<data[start+4*(width-1)+1]);
  }
  assert.equal(shadows.size,6);
  her.dispose();
});

test('a local key steers only the nearby head and removing the room restores moonlight', context => {
  const {her,him,shop,head,scene,uniforms} = fixture(context,1);
  uniforms.uReveal.value = 0;
  const moon = new THREE.DirectionalLight(0xbdd6ff,.36);
  moon.position.set(1,1,-1);
  scene.add(moon);
  shop.scan();
  her.update(head);
  const {lightDir,keyColor,faceLight,shadowHead} = her.fill.uniforms;
  const initial = lightDir.value.clone(), azimuth = faceLight.value.x;
  const lamp = new THREE.PointLight(0xff862d,4.45);
  lamp.position.set(-.6,.3,.55);
  scene.add(lamp);
  scene.updateMatrixWorld();
  shop.scan();
  her.update(head);
  assert.ok(faceLight.value.x<azimuth && faceLight.value.y===1);
  assert.ok(keyColor.value.r>keyColor.value.b);
  const local = lightDir.value.clone(), caster = shadowHead.value.clone();
  const other = new THREE.Object3D();
  other.position.x = 10;
  him.update(other);
  assert.deepEqual(him.fill.uniforms.lightDir.value,initial);
  assert.deepEqual(lightDir.value,local);
  assert.deepEqual(shadowHead.value,caster);
  lamp.removeFromParent();
  shop.scan();
  her.update(head);
  assert.deepEqual(lightDir.value,initial);
  assert.equal(faceLight.value.x,azimuth);
  her.dispose();
});

test('close profile opens the obscured side only, preserving the frontal fringe', context => {
  const {camera,head,her,him} = fixture(context,1);
  const part = her.fill.uniforms.sidePart;
  for (const [lateral,depth,expected] of [[0,1,0],[-.9,.45,1],[.9,.45,0],[-.9,-.45,0]]) {
    camera.position.set(lateral,0,depth);
    her.update(head);
    him.update(head);
    assert.equal(part.value,expected);
    assert.equal(him.fill.uniforms.sidePart.value,0);
  }
  her.dispose();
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
