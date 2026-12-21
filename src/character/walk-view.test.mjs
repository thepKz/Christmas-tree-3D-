import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { World } from '../core/world.ts';
import { skeleton } from './rig.ts';
import { fabrics } from './toon.ts';

const local = registerHooks({ resolve(specifier,context,next) {
  return next(['./rig','./physics','./blender'].includes(specifier) ? specifier+'.ts' : specifier,context);
} });
const { follow } = await import('./camera.ts');
const { avatar } = await import('./avatar.ts');
await import('./blender.ts');

function fixture(context,tier=2) {
  const camera = new THREE.PerspectiveCamera(40,667/375,.05,400);
  const uniforms = {uReveal:{value:1},uWind:{value:0},uTime:{value:0}};
  const ctx = {camera,uniforms,world:new World(),base:'/',quality:{tier},scene:new THREE.Scene()};
  context.mock.method(THREE.TextureLoader.prototype,'load', () => new THREE.Texture());
  context.mock.method(THREE.TextureLoader.prototype,'loadAsync', async () => new THREE.Texture());
  const shop = fabrics(ctx);
  context.after(() => shop.dispose());
  return {ctx,shop};
}

test('walk keeps a 1.68 m actor in the 30–40% band, preserves portrait zoom and resets', context => {
  const {ctx} = fixture(context);
  const orbit = follow(ctx), anchor = new THREE.Vector3(0,0,7);
  const actorHeight = () => (new THREE.Vector3(0,1.68,7).project(ctx.camera).y-anchor.clone().project(ctx.camera).y)/2;
  for (const aspect of [667/375,1366/768,390/844]) {
    ctx.camera.aspect = aspect;
    ctx.camera.updateProjectionMatrix();
    orbit.reset();
    assert.ok(orbit.update(0,anchor,Math.PI,false) < 4.45);
    assert.ok(ctx.camera.position.y < 1.76);
    assert.ok(actorHeight() > .30 && actorHeight() < .40, 'actor '+actorHeight());
    orbit.zoom(-4000);
    orbit.update(0,anchor,Math.PI,false);
    assert.equal(ctx.camera.fov,43);
  }
});

function pair(context, {tier=2,wrongBind=false,missing='',suffix='_lod1',winter=false,landmarks}={}) {
  const {shop} = fixture(context,tier);
  const bones = {...skeleton(true),leftEye:new THREE.Bone(),rightEye:new THREE.Bone()};
  for (const name of ['leftEye','rightEye']) {
    bones[name].name = name;
    bones.head.add(bones[name]);
  }
  bones.hips.updateMatrixWorld();
  const manifest = {character:'her',faceGuide:{eyeLine:1.451},bones:{}};
  for (const [name,bone] of Object.entries(bones)) manifest.bones[name]={matrixWorld:bone.matrixWorld.toArray()};
  const calls = [];
  const header = new Uint32Array([0x46546c67,2,12]);
  context.mock.method(globalThis,'fetch',async url => {
    calls.push(url);
    if (url.endsWith('skeleton.json')) return Response.json(manifest);
    if (url.includes(missing || 'not-a-file') || url.endsWith('.vrm')) return new Response('',{status:404});
    return new Response(header);
  });
  const clips = ['Idle_01','Idle_Cold','Walk_Forward','Run_Forward','Jump_Start','Jump_Air','Jump_Land',
    'Turn_L','Turn_R','Wave','Hug'].map(name => new THREE.AnimationClip(name,1,[]));
  let first=true;
  context.mock.method(GLTFLoader.prototype,'parseAsync',async () => {
    const scene = new THREE.Group();
    const geometry = new THREE.BoxGeometry();
    geometry.setAttribute('_outline',geometry.attributes.normal);
    geometry.setAttribute('_surface',geometry.attributes.uv);
    const mesh = new THREE.SkinnedMesh(geometry,new THREE.MeshStandardMaterial({map:new THREE.Texture()}));
    const head = bones.head.clone(false);
    head.position.copy(bones.head.getWorldPosition(new THREE.Vector3()));
    if (wrongBind) head.position.y += .01;
    mesh.name = first ? 'Body' : 'Face';
    scene.add(first ? bones.hips : head,mesh);
    scene.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(first ? Object.values(bones) : [head]));
    mesh.morphTargetDictionary = {blinkLeft:1,blinkRight:0,A:2,smile:3};
    mesh.morphTargetInfluences = [0,0,0,0];
    if (!first && winter) {
      const eyes = new THREE.SkinnedMesh(geometry.clone(),mesh.material);
      eyes.name = 'eye_over';
      eyes.userData.eyeLine = 1.459835;
      if (landmarks) {
        const {position,uv} = geometry.attributes;
        position.setXYZ(0,0,eyes.userData.eyeLine-landmarks.nose,.124);
        position.setXYZ(1,0,eyes.userData.eyeLine-landmarks.mouth,.1);
        position.setXYZ(2,.035,eyes.userData.eyeLine-.02,.14);
        uv.setXY(0,.5,.48);
        uv.setXY(1,.55,.77);
        uv.setXY(2,.6,.31);
      }
      eyes.geometry.setAttribute('_glint',new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count),1));
      eyes.bind(mesh.skeleton,mesh.bindMatrix);
      eyes.morphTargetDictionary = {laugh:0,blinkLeft:1,blinkRight:2};
      eyes.morphTargetInfluences = [0,0,0];
      scene.add(eyes);
    }
    first=false;
    return {scene,animations:clips};
  });
  const load = async signal => {
    const rig = await avatar('/gift/','her',signal ?? new AbortController().signal,shop);
    if (rig) {
      assert.ok(calls.includes('/gift/characters/her/her'+suffix+'.glb'));
      assert.ok(calls.includes('/gift/characters/her/face'+suffix+'.glb'));
      context.after(() => rig.dispose());
    }
    return rig;
  };
  return {load,calls,bones};
}

test('bind by name before playback, preserve morph indices and share them with the outline', async context => {
  const {load,bones} = pair(context);
  const rig = await load();
  const face = rig.root.getObjectByName('Face');
  assert.equal(face.skeleton.bones[0],bones.head);
  assert.equal(face.material.uniforms.distanceMap.value.flipY,false);
  assert.equal(face.material.uniforms.distanceMap.value.colorSpace,THREE.NoColorSpace);
  assert.equal(rig.baked.turnRight.name,'Turn_R');
  rig.expression.set(.18,0,1,.5);
  rig.update(.016);
  assert.deepEqual(face.morphTargetInfluences,[1,1,.24,.385]);
  assert.equal(face.children[0].morphTargetInfluences,face.morphTargetInfluences);
  assert.ok(bones.leftEye.rotation.y>0);
});

test('face paint follows the nose tip and lip seam of different rest meshes', async context => {
  for (const [nose,mouth] of [[.038,.069],[.071,.085]]) {
    await context.test(String(nose),async scope => {
      const { load } = pair(scope,{winter:true,landmarks:{nose,mouth}});
      const rig = await load();
      const {levels,eyeLevel} = rig.root.getObjectByName('Face').material.uniforms;
      assert.ok(Math.abs(eyeLevel.value-levels.value.x-nose)<1e-6);
      assert.ok(Math.abs(eyeLevel.value-levels.value.y-mouth)<1e-6);
    });
  }
});

test('winter eye order, opacity, glint and blink survive a missing SDF', async context => {
  const {load} = pair(context,{winter:true});
  THREE.TextureLoader.prototype.loadAsync.mock.mockImplementation(async () => {throw Error('404');});
  const rig = await load();
  const face = rig.root.getObjectByName('Face'), eyes = rig.root.getObjectByName('eye_over');
  assert.equal(face.material.defines.NO_SDF,1);
  assert.ok(face.material.uniforms.levels.value.toArray().every(Number.isFinite));
  assert.equal(face.material.defines.WINTER_FACE,1);
  assert.equal(face.material.vertexColors,false);
  assert.equal(eyes.material.defines.GLINT,1);
  assert.ok(eyes.material.depthTest && eyes.material.depthWrite && !eyes.material.transparent);
  assert.ok(eyes.renderOrder > face.renderOrder && eyes.renderOrder > rig.root.getObjectByName('Body').renderOrder);
  assert.equal(eyes.material.uniforms.eyeLevel.value,1.459835);
  assert.equal(eyes.material.uniforms.faceLight,face.material.uniforms.faceLight);
  rig.expression.z = 1;
  rig.update(.016);
  assert.deepEqual(eyes.morphTargetInfluences,[0,1,1]);
  assert.equal(eyes.material.uniforms.catchlight.value,0);
  rig.expression.z = 0;
  eyes.morphTargetInfluences[0] = 1;
  rig.update(.016);
  assert.equal(eyes.material.uniforms.catchlight.value,0);
  eyes.morphTargetInfluences[0] = 0;
  rig.update(.016);
  assert.equal(eyes.material.uniforms.catchlight.value,1);
});

test('a base pair without LOD1 is supported; tier 0 has no outline', async context => {
  const {load} = pair(context,{missing:'_lod1',suffix:'',tier:0});
  const rig = await load();
  assert.equal(rig.root.getObjectByName('Face').children.length,0);
});

test('no partial swap after missing face or wrong rest matrix', async context => {
  context.mock.method(console,'warn',()=>{});
  for (const options of [{missing:'face'}, {wrongBind:true}]) {
    const {load,calls} = pair(context,options);
    assert.equal(await load(),null);
    assert.equal(calls.at(-1),'/gift/characters/her.vrm');
  }
});

test('cancellation does not initiate another fetch', async context => {
  const {load,calls} = pair(context);
  await assert.rejects(load(AbortSignal.abort()),{name:'AbortError'});
  assert.equal(calls.length,0);
});

test.after(() => local.deregister());
