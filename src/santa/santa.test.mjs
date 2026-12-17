import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { World } from '../core/world.ts';
import { layout, register, walls } from '../village/layout.ts';
import { setTimeout as delay } from 'node:timers/promises';

registerHooks({
  resolve(specifier,context,next) {
    if (specifier.endsWith('?inline')) return next('data:text/javascript,export default ""',context);
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) specifier += '.ts';
    return next(specifier,context);
  },
});
const { createSanta, santaFly } = await import('./index.ts');

function count(object) {
  let calls = 0, triangles = 0;
  object.traverseVisible(mesh => {
    if (!mesh.geometry) return;
    calls++;
    if (mesh.isMesh) triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)*(mesh.count ?? 1)/3;
  });
  return { calls, triangles };
}

function checkAsset(model, name) {
  const mesh = model.scene.getObjectByProperty('isMesh',true);
  const attributes = mesh.geometry.attributes;
  const limit = {santa:20000,deer:8000,sleigh:10000,present:320}[name];
  const triangles = mesh.geometry.index.count/3;
  assert.ok(triangles <= limit);
  for (const key of ['color','normal','uv','position']) assert.ok(attributes[key].array.every(Number.isFinite));
  if (name === 'deer' || name === 'santa') {
    assert.ok(mesh.isSkinnedMesh && mesh.bindMatrix.equals(new THREE.Matrix4()));
    const weights = attributes.skinWeight;
    for (let index=0;index<weights.count;index++) {
      assert.ok(Math.abs(weights.getX(index)+weights.getY(index)-1)<.0001);
      if (name === 'deer') {
        const bone = mesh.skeleton.bones[attributes.skinIndex.getX(index)];
        if (bone.name.endsWith('Hoof')) assert.ok(attributes.position.getY(index)<=.13001, 'hoof and 13 cm fur cuff only');
      }
    }
    const expected = name === 'deer' ? ['Idle','Graze','Head_Shake','Trot','Fly'] : ['Idle','Wave','Laugh','Give_Gift','Walk','Ride'];
    for (const clip of expected) {
      const action = THREE.AnimationClip.findByName(model.animations,clip);
      assert.ok(action?.duration > 0 && action.tracks.some(track=>new Set(track.values).size>4),clip);
    }
  }
  return triangles;
}

for (const tier of [0,1,2]) test(`tier ${tier}: village, handoff, moon and teardown`,async context => {
  const world = new World(), scene = new THREE.Scene(), bus = new EventTarget();
  register(world,layout(tier),walls([]),new Map());
  const fixtures = world.colliders.slice();
  const camera = new THREE.PerspectiveCamera(40,tier===0 ? .56 : 1.78,.05,400);
  camera.position.set(0,5.7,18);
  camera.lookAt(0,3.5,0);
  const moon = new THREE.Vector3(-.17,.2,-1).normalize();
  scene.add(new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({
    uniforms:{moonDirection:{value:moon},moonRadius:{value:.067}},
  })));
  const sounds = [], triangles = {}, prompts = [], received = [];
  bus.addEventListener('sound:sfx', event => {
    sounds.push(event.detail.name);
    if (tier === 2 && event.detail.name === 'sleigh-bells') event.preventDefault();
  });
  bus.addEventListener('prompt:show', event => {
    prompts.push(event.detail);
    if (tier === 2) event.preventDefault();
  });
  bus.addEventListener('prompt:hide', event => prompts.push({id:event.detail.id}));
  bus.addEventListener('inventory:add', event => received.push(event.detail));
  let bytes = 0, headIndex;
  const ctx = { world,scene,camera,bus,base:'public/',quality:{tier},player:null,config:{herName:'Công Túa'},
    uniforms:{uTime:{value:0},uReveal:{value:1},uWind:{value:.3}},
    emit(type,detail) {
      bus.dispatchEvent(new CustomEvent(type,{detail}));
    },
  };
  context.mock.method(GLTFLoader.prototype,'loadAsync',async function(path) {
    assert.equal(path.includes('_lod1'),tier < 2 && !path.endsWith('present.glb'));
    const raw = readFileSync(path);
    bytes += raw.length;
    const asset = await this.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
    const name = path.split('/').pop().split('.')[0].split('_')[0];
    triangles[name] = checkAsset(asset,name);
    if (name==='deer') headIndex = asset.scene.getObjectByProperty('isSkinnedMesh',true).skeleton.bones.findIndex(bone=>bone.name==='head');
    return asset;
  });
  context.mock.method(THREE.TextureLoader.prototype,'loadAsync',async path => {
    bytes += statSync(path).size;
    assert.equal(readFileSync(path).toString('ascii',8,12),'WEBP');
    return new THREE.Texture();
  });
  const {object,update,dispose} = await createSanta(ctx);
  scene.add(object);
  for (const phase of ['intro','reveal','explore']) ctx.emit('story:phase',{phase});
  assert.equal(bytes,0);
  assert.deepEqual(world.colliders,fixtures);
  ctx.emit('mode:change',{mode:'walk'});
  ctx.emit('mode:change',{mode:'story'});
  ctx.emit('mode:change',{mode:'walk'});
  for (let attempt=0; !object.children.length && attempt<200; attempt++) await delay(10);
  assert.equal(object.children.length,1);
  assert.equal(GLTFLoader.prototype.loadAsync.mock.callCount(),4);
  const coach = object.getObjectByName('Xe trượt tuyết');
  const herd = object.getObjectByName('Bốn tuần lộc');
  const present = object.getObjectByName('Quà Noel');
  const home = coach.position.clone();
  assert.ok(herd.isInstancedMesh && herd.count===4);
  const palette = herd.material.uniforms.poses.value.image.data;
  const initial = palette.slice();
  const baseline = count(object);
  const circles = world.colliders.filter(item=>item.tag==='santa');
  assert.equal(circles.length,12);
  for (const circle of circles) {
    assert.ok(Math.hypot(circle.x,circle.z)+circle.r<12);
    assert.ok(world.groundHeight(circle.x,circle.z)===0);
    for (const obstacle of fixtures) {
      const gap = obstacle.kind==='circle' ? Math.hypot(circle.x-obstacle.x,circle.z-obstacle.z)-obstacle.r :
        Math.hypot(circle.x-THREE.MathUtils.clamp(circle.x,obstacle.minX,obstacle.maxX),
          circle.z-THREE.MathUtils.clamp(circle.z,obstacle.minZ,obstacle.maxZ));
      assert.ok(gap >= circle.r, `overlaps ${obstacle.tag} at ${circle.x}, ${circle.z}`);
    }
  }
  let tick = 0, maxCalls = 0;
  function advance(frames) {
    for (let step=0;step<frames;step++) {
      ctx.uniforms.uTime.value = ++tick/30;
      update(1/30,tick/30);
      scene.updateMatrixWorld(true);
      maxCalls = Math.max(maxCalls,count(object).calls);
      assert.ok(maxCalls <= 6);
    }
  }
  const noses = [];
  function muzzles() {
    const pose = new THREE.Matrix4();
    const instance = new THREE.Matrix4();
    for (let member=0;member<2;member++) {
      herd.getMatrixAt(member,instance);
      pose.fromArray(palette,16*headIndex+member*palette.length/4);
      noses[member] = new THREE.Vector3(0,1.205,.998).applyMatrix4(pose).applyMatrix4(instance);
    }
    return noses[0].distanceTo(noses[1]);
  }
  advance(20);
  assert.notDeepEqual(initial,palette);
  assert.ok(muzzles()>1);
  advance(55);
  const near = muzzles();
  assert.ok(near > .13 && near < .16, 'noses touch without crossing');
  assert.ok(palette.every(Number.isFinite));
  assert.equal(present.visible,false);
  const station = circles[2];
  for (let step=0; step<=35; step++) {
    const east = -step/10, south = 7+east;
    assert.deepEqual(world.resolve(east,south,0,.276),{x:east,z:south});
  }
  const matrix = new THREE.Matrix4();
  const harness = Array.from({length:4},(_,index)=>{
    herd.getMatrixAt(index,matrix);
    return coach.localToWorld(new THREE.Vector3().setFromMatrixPosition(matrix));
  });
  for (const target of [home, ...harness]) {
    const sign = target.x<home.x ? -1 : 1;
    let next = {x:target.x+sign*1.65,z:target.z};
    for (let step=0;step<42;step++) next = world.resolve(next.x-sign*.05,next.z,0,.276);
    assert.ok(sign*(next.x-target.x)>.35,'sleigh and deer block movement');
  }
  const character = new THREE.Group(), actor = new THREE.Group(), hand = new THREE.Bone();
  character.name = 'character'; actor.name = 'her'; hand.name = 'leftHand';
  actor.position.set(station.x+1.45,0,station.z);
  hand.position.set(.2,.92,.2);
  scene.add(character); character.add(actor); actor.add(hand);
  ctx.player = {active:true,character:'her',position:actor.position,yaw:0};
  advance(212);
  assert.equal(prompts.length,1);
  assert.equal(prompts[0].label,'Gặp ông già Noel');
  assert.equal(present.visible,false,'no auto handoff');
  actor.position.x += 4;
  advance(1);
  assert.equal(prompts[1].id,'santa');
  assert.equal(prompts[0].action(),undefined,'out of range');
  actor.position.x -= 4;
  advance(1);
  const declined = prompts.at(-1).action();
  declined.cancel();
  declined.next();
  advance(1);
  const invite = prompts.at(-1);
  const dialogue = invite.action();
  assert.equal(invite.action(),undefined,'no duplicate prompt');
  dialogue.next();
  dialogue.next();
  advance(80);
  assert.equal(present.visible,false,'wait for consent on the third line');
  dialogue.next();
  dialogue.next();
  advance(30);
  assert.ok(present.visible);
  const peak = count(object);
  assert.equal(peak.triangles,triangles.santa+4*triangles.deer+triangles.sleigh+triangles.present+12);
  assert.deepEqual(sounds,['santa','santa']);
  advance(25);
  hand.position.x += .3;
  advance(1);
  const point = hand.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.145,.06,.03));
  assert.ok(present.position.distanceTo(point)<.0001);
  actor.position.x += .4;
  advance(1);
  assert.ok(present.visible && Math.abs(present.position.x-point.x-.4)<.0001);
  advance(38);
  const dest = present.position.clone().project(camera);
  assert.ok(Math.abs(dest.x-.36)<.01 && Math.abs(dest.y-.48)<.01,'enters the pouch');
  advance(20);
  assert.equal(present.visible,false);
  assert.deepEqual(sounds,['santa','santa','sparkle']);
  assert.equal(received.length,1);
  assert.deepEqual(object.userData.inventory,received);
  assert.ok(coach.position.equals(home),'goodbye before departure');
  advance(43);
  assert.deepEqual(sounds.slice(3),tier===2 ? ['sleigh-bells'] : ['sleigh-bells','sleigh']);
  assert.deepEqual(world.colliders,fixtures);
  advance(96);
  assert.ok(coach.position.y>4);
  advance(313);
  const passing = coach.localToWorld(new THREE.Vector3(0,.94,2.15)).sub(camera.position);
  assert.ok(moon.angleTo(passing)<.01,'farewell crosses the moon');
  advance(145);
  assert.equal(object.children[0].visible,false);
  actor.position.x += 5;
  advance(10);
  actor.position.x -= 5;
  advance(125);
  assert.equal(received.length,1);
  assert.equal(prompts.length,6,'one visit, no re-arm by distance');
  assert.equal(sounds.filter(name=>name==='sleigh-bells').length,1);
  ctx.player.active = false;
  ctx.emit('mode:change',{mode:'story'});
  assert.ok(coach.position.equals(home));
  assert.equal(object.userData.inventory.length,0);
  ctx.player.active = true;
  ctx.emit('mode:change',{mode:'walk'});
  advance(1);
  assert.equal(prompts.length,7);
  const interrupted = prompts.at(-1).action();
  ctx.player.active = false;
  ctx.emit('mode:change',{mode:'story'});
  interrupted.next();
  advance(1);
  assert.equal(received.length,1);
  ctx.emit('story:phase',{phase:'finale'});
  assert.deepEqual(world.colliders,fixtures);
  advance(97);
  assert.ok(coach.position.y>4);
  const flight = count(object);
  santaFly();
  advance(314);
  const alignment = coach.localToWorld(new THREE.Vector3(0,.94,2.15)).sub(camera.position).normalize();
  assert.ok(moon.angleTo(alignment)<.001, 'team centre must cross the moon');
  advance(135);
  assert.ok(coach.position.equals(home));
  assert.equal(world.colliders.length,fixtures.length+circles.length);
  ctx.emit('story:phase',{phase:'explore'});
  santaFly();
  advance(74);
  assert.ok(coach.position.distanceTo(home)>1);
  dispose();
  ctx.emit('story:phase',{phase:'finale'});
  assert.deepEqual(world.colliders,fixtures);
  assert.equal(object.parent,null);
  const bytesPerVisit = bytes;
  const loaded = GLTFLoader.prototype.loadAsync.mock.callCount();
  ctx.player = null;
  const direct = await createSanta(ctx);
  ctx.emit('story:phase',{phase:'finale'});
  for (let attempt=0; !direct.object.children.length && attempt<200; attempt++) await delay(10);
  assert.equal(GLTFLoader.prototype.loadAsync.mock.callCount(),loaded+4);
  assert.equal(direct.object.getObjectByName('Ánh sao').material.uniforms.flight.value,true);
  assert.deepEqual(world.colliders,fixtures);
  direct.dispose();
  assert.equal(bytes,bytesPerVisit*2);
  console.log(JSON.stringify({tier,bytes:bytesPerVisit,triangles,baseline,peak,flight,maxCalls}));
});
