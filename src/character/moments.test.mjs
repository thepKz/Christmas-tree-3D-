import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
import { CylinderGeometry, Group, Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { World } from '../core/world.ts';
import { joints, skeleton } from './rig.ts';

const hooks = registerHooks({resolve(specifier,context,next) {
  return next(specifier.startsWith('.') && !specifier.endsWith('.ts') ? specifier+'.ts' : specifier,context);
}});
const { follow } = await import('./camera.ts');
const { moments } = await import('./moments.ts');
const { motion } = await import('../social/motion.ts');
const { layout, register } = await import('../village/layout.ts');
const { doorView } = await import('../village/doorView.ts');
const { animate } = await import('./animation.ts');
test.after(() => hooks.deregister());

function stage(context,tier=1,models) {
  const scene = new Scene(), bus = new EventTarget(), world = new World(), cast = new Group();
  const camera = new PerspectiveCamera(40,667/375,.05,400);
  const position = new Vector3(0,0,7);
  world.addCircle(0,0,3.34,8.4,'tree');
  const player = {active:true,character:'her',position,yaw:Math.PI,velocity:new Vector3()};
  const clock = {value:0};
  const ctx = {scene,camera,bus,world,player,quality:{tier},uniforms:{uTime:clock}};
  const control = new AbortController();
  cast.name = 'character';
  scene.add(cast);
  function actor(name,eyeLine) {
    const body = models?.[name] ?? new Group();
    const bones = models ? Object.fromEntries(joints.map(joint=>[joint,body.getObjectByName(joint)])) : skeleton(name === 'her');
    body.name = name;
    if (!models) body.add(bones.hips);
    cast.add(body);
    return {body,bones,eyeLine,relight(){}};
  }
  const her = actor('her',1.58), him = actor('him',1.67);
  const porch = models ? doorView(ctx) : undefined;
  const before = scene.onBeforeRender;
  const orbit = follow(ctx), director = moments(ctx,cast,{her,him},control.signal);
  const social = motion(ctx,cast,false);
  const dialogue = {open:false};
  let pair, elapsed = 0;
  globalThis.document = {querySelector:selector => selector === '.noel-talk' ? dialogue : Boolean(pair)};
  context.after(() => {
    delete globalThis.document;
    control.abort();
    assert.equal(scene.onBeforeRender,before);
    porch?.dispose();
    assert.ok(!cast.getObjectByName('Portrait focus'));
  });
  function start(kind) {
    elapsed = 0;
    pair = kind ? {id:kind,kind,lead:'her',mine:true,active:true,x:0,z:7,yaw:Math.PI} : undefined;
    if (kind === 'hug') bus.dispatchEvent(new CustomEvent('vfx:cue',{detail:{kind}}));
  }
  function ticks(count,dt=1/60) {
    let turn = 0, jump = 0;
    for (let index=0;index<count;index++) {
      const previous = camera.position.clone(), rotation = camera.quaternion.clone();
      clock.value += dt;
      elapsed += dt;
      const radius = orbit.update(dt,position,player.yaw,false,her.eyeLine,director.active());
      director.stage(dt,'her',radius,orbit.interrupted());
      for (const subject of [her,him]) subject.bones.head.rotation.set(0,0,0);
      social.update(player,null,pair,elapsed,dt,clock.value);
      scene.updateMatrixWorld();
      scene.onBeforeRender(null,scene,camera);
      turn = Math.max(turn,rotation.angleTo(camera.quaternion));
      jump = Math.max(jump,previous.distanceTo(camera.position));
    }
    return {turn,jump};
  }
  orbit.reset();
  ticks(1,0);
  return {player,porch,camera,orbit,position,her,him,world,bus,scene,dialogue,start,ticks,focus:cast.getObjectByName('Portrait focus')};
}

for (const role of ['her','him']) test(`${role}: play-distance glance clears the profile without accumulating`,context => {
  const scene = stage(context);
  const {camera,position} = scene;
  const {body,bones} = scene[role];
  const animator = animate({camera,uniforms:{uTime:{value:1}}},body,
    {root:body,bones,baked:{},update(){},dispose(){}},{},0);
  context.after(() => animator.dispose());
  const idle = {grounded:true,turn:0,speed:0,vertical:0,emote:null};
  const rest = bones.head.quaternion.clone();
  camera.position.copy(body.position);
  camera.position.z += 3.54;
  for (let angle=-180;angle<=180;angle+=5) {
    const yaw = body.rotation.y = angle*Math.PI/180;
    animator.update(1/60,idle,position,false);
    const first = bones.head.quaternion.clone();
    animator.update(1/60,idle,position,false);
    assert.equal(body.rotation.y,yaw);
    assert.ok(first.angleTo(bones.head.quaternion)<1e-6);
    if (Math.abs(angle)<=30 || Math.abs(angle)===180) assert.ok(first.angleTo(rest)<1e-6);
    else if (Math.abs(angle)<=120) assert.ok(Math.abs(yaw+bones.head.rotation.y)<1.23);
    assert.ok(first.angleTo(rest)<=1.04+1e-6);
  }
  body.rotation.y = Math.PI/2;
  camera.position.z = body.position.z+1;
  animator.update(1/60,idle,position,false);
  assert.ok(bones.head.quaternion.angleTo(rest)<1e-6);
});

test('a stationary baked clip does not retain the seated knees after Q releases them',context => {
  const {her,position} = stage(context);
  const {body,bones} = her;
  const rig = {root:body,bones,baked:{},update(){},dispose(){}};
  const animator = animate({uniforms:{uTime:{value:1}}},body,rig,{},0);
  const idle = {grounded:true,turn:0,speed:0,vertical:0,emote:null};
  animator.update(1/60,idle,position,false);
  const rest = bones.leftUpperLeg.quaternion.clone();
  bones.leftUpperLeg.rotation.x = -1.53;
  animator.update(1/60,idle,position,false);
  assert.ok(rest.angleTo(bones.leftUpperLeg.quaternion)<1e-6);
  animator.dispose();
});

for (const kind of ['hug','hands','dance','sit']) {
  test(kind + ': Q poses, chest-height two-shot, no cuts and exact return',context => {
    const {camera,position,her,him,start,ticks,focus} = stage(context);
    const original = camera.position.clone(), rotation = camera.quaternion.clone();
    start(kind);
    const opening = ticks(18);
    assert.ok(camera.fov > 35 && camera.fov < 49);
    assert.ok(opening.turn < .09 && opening.jump < .4, JSON.stringify(opening));
    ticks(18);
    assert.ok(focus.visible && camera.fov < 25);
    for (const actor of [her,him]) {
      const eye = actor.body.position.clone();
      eye.y += actor.eyeLine;
      const top = eye.clone().project(camera);
      const chin = eye.clone().setY(eye.y-.2).project(camera);
      assert.ok(Math.abs(top.x) < .81 && Math.abs(top.y) < .6);
      assert.ok((top.y-chin.y)/2 > .20 && (top.y-chin.y)/2 < .30);
      assert.ok(camera.position.y < eye.y && camera.position.y > eye.y-.43);
    }
    if (kind === 'dance') assert.ok(ticks(810).turn < .015);
    assert.deepEqual(position.toArray(),[0,0,7]);
    start(null);
    const closing = ticks(36);
    assert.ok(closing.turn < .09 && closing.jump < .4, JSON.stringify(closing));
    assert.ok(camera.position.distanceTo(original) < 1e-5 && rotation.angleTo(camera.quaternion) < 1e-5);
    assert.equal(focus.visible,false);
  });
}

async function villageCast(context) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const load = async name => {
    const bytes = await readFile(new URL('../../public/'+name+'.glb',import.meta.url));
    return (await loader.parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
  };
  const bitmap = globalThis.createImageBitmap, scope = globalThis.self;
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({close(){}});
  try {
    const [her,him,host,sleigh] = await Promise.all([
      'characters/her/her_lod1','characters/him/him_lod1','models/santa/santa_lod1','models/santa/sleigh_lod1',
    ].map(load));
    const setup = stage(context,1,{her,him});
    const {world,scene} = setup;
    register(world,layout(1),[],new Map());
    host.position.set(-5.47,0,4.67);
    host.rotation.y = Math.PI/2;
    sleigh.position.set(-7.05,0,4.54);
    sleigh.rotation.y = -Math.PI;
    scene.add(host,sleigh);
    world.addCircle(-5.47,4.67,.48,1.86,'santa');
    for (const offset of [-.77,0,.77]) world.addCircle(-7.05,4.54+offset,.82,1.86,'santa');
    const tree = new Mesh(new CylinderGeometry(3.34,3.34,8.4,64));
    tree.position.y = 4.2;
    scene.add(tree);
    return {...setup,host,sleigh,tree};
  } finally {
    if (bitmap) globalThis.createImageBitmap = bitmap;
    else delete globalThis.createImageBitmap;
    if (scope) globalThis.self = scope;
    else delete globalThis.self;
  }
}

function assertFaces({camera,her,him,host,sleigh,tree},santa) {
  const pair = [her.body,santa ? host : him.body];
  const sight = new Raycaster();
  for (const actor of pair) {
    assert.ok(actor.visible);
    const partner = pair.find(other=>other !== actor);
    partner.getObjectByProperty('isSkinnedMesh',true).computeBoundingSphere();
    const head = actor.getObjectByName('head');
    const scalp = actor.getObjectByProperty('isSkinnedMesh',true);
    const skin = scalp.geometry.attributes.skinIndex;
    const point = new Vector3();
    const base = head.getWorldPosition(new Vector3()).y;
    for (let index=0;index<skin.count;index++) {
      if (!head.getObjectById(scalp.skeleton.bones[skin.getX(index)].id)) continue;
      scalp.getVertexPosition(index,point).applyMatrix4(scalp.matrixWorld);
      if (point.y < base-.03) continue;
      point.project(camera);
      assert.ok(Math.abs(point.x) <= .84 && Math.abs(point.y) <= .84,actor.name+' head margin: '+point.toArray());
    }
    const forward = head.getWorldDirection(new Vector3());
    for (const name of ['leftEye','rightEye']) {
      const eye = head.getObjectByName(name).getWorldPosition(new Vector3());
      const direction = eye.clone().sub(camera.position);
      sight.far = direction.length()-.001;
      sight.set(camera.position,direction.normalize());
      assert.ok(direction.dot(forward) < -.76,actor.name+' turned away');
      const hits = sight.intersectObjects([partner,sleigh,tree],true);
      assert.equal(hits.length,0,actor.name+' '+name+' behind '+hits[0]?.object.name);
      const point = eye.project(camera);
      assert.ok(point.z > -1 && point.z < 1 && Math.abs(point.x) <= .84);
      assert.ok(point.y >= 1/3 && point.y <= .84,actor.name+' '+name+' y='+point.y);
    }
  }
}

for (const kind of ['hug','hands','dance','sit','santa']) {
  test(kind+': clear rays to all four GLB eyes, upper third at 667x375',async context => {
    const setup = await villageCast(context);
    const {start,ticks,position,bus,dialogue,host,camera} = setup;
    const santa = kind === 'santa';
    if (santa) {
      position.set(-5.47,0,5.76);
      host.rotation.y = 0;
      ticks(30);
      dialogue.open = true;
      bus.dispatchEvent(new CustomEvent('sound:sfx',{detail:{name:'santa'}}));
    } else start(kind);
    for (const count of [36,18,45]) {
      ticks(count);
      assertFaces(setup,santa);
      if (santa) assert.ok(camera.position.x > host.position.x,'orbit away from the sleigh');
    }
    if (santa) {
      dialogue.open = false;
      ticks(36);
      assert.equal(host.getObjectByName('head').rotation.y,0);
    }
  });
}

test('a post outside the centre boom blocks one eye: reframe before exposure',async context => {
  const setup = await villageCast(context);
  const {world,camera,her,start,ticks} = setup;
  start('hands');
  ticks(36);
  const anchor = her.body.getObjectByName('rightEye').getWorldPosition(new Vector3());
  const post = camera.position.clone().lerp(anchor,.65);
  const old = camera.position.clone();
  world.addCircle(post.x,post.z,.045,2.1,'post');
  ticks(1);
  assert.ok(camera.position.distanceTo(old) > .1);
  assertFaces(setup,false);
  const column = new Mesh(new CylinderGeometry(.045,.045,2.1,32));
  column.position.set(post.x,1.05,post.z);
  column.updateMatrixWorld();
  for (const actor of [setup.her,setup.him]) {
    for (const name of ['leftEye','rightEye']) {
      const delta = actor.body.getObjectByName(name).getWorldPosition(new Vector3()).sub(camera.position);
      const sight = new Raycaster(camera.position,delta.clone().normalize(),0,delta.length());
      assert.equal(sight.intersectObject(column).length,0);
    }
  }
});

test('porch camera yields only during the two-shot by the house',async context => {
  const setup = await villageCast(context);
  const {camera,start,ticks,her,position,porch,world} = setup;
  position.set(5.67,0,17.6);
  setup.player.yaw = .33;
  world.addBox(5,19,8,24,8,'house_01');
  porch.approach(true);
  ticks(18);
  assert.equal(her.body.visible,false);
  start('hands');
  assert.ok(ticks(36).jump < .32);
  assertFaces(setup,false);
  assert.ok(camera.position.z < 19);
  start(null);
  assert.ok(ticks(37).jump < .32);
  assert.equal(her.body.visible,false);
});

test('camera input cancels on that tick; holding hands cannot reacquire the lens', context => {
  const {camera,start,orbit,ticks} = stage(context,0);
  start('hands');
  ticks(36);
  const close = camera.fov;
  orbit.interrupt();
  ticks(1);
  assert.ok(camera.fov > close);
  ticks(120);
  assert.equal(camera.fov,59.5);
});

test('Santa on LOD1: modal opens, companion does not block, leaving is continuous',context => {
  const {camera,scene,dialogue,ticks,bus,world,position,him} = stage(context);
  const host = new Group();
  host.name = 'santa_lod1Rig';
  host.position.set(-5.47,0,4.67);
  scene.add(host);
  world.addCircle(-5.47,4.67,.48,1.86,'santa');
  position.set(-4.36,0,4.67);
  ticks(60);
  dialogue.open = true;
  bus.dispatchEvent(new CustomEvent('sound:sfx',{detail:{name:'santa'}}));
  ticks(36);
  assert.ok(camera.fov < 30);
  assert.ok(!him.body.visible || him.body.position.distanceTo(camera.position)>2);
  dialogue.open = false;
  assert.ok(ticks(36).jump < .32);
  assert.equal(camera.fov,59.5);
});

test('idle never swings the camera around; portrait zoom is frontal and respects house and tree clearances',context => {
  const {camera,position,ticks,world,orbit} = stage(context);
  const initial = camera.position.clone();
  ticks(480);
  assert.ok(camera.position.distanceTo(initial) < 1e-5);
  ticks(370);
  assert.ok(camera.position.distanceTo(initial) < 1e-5, 'idle camera stays where the player left it');
  orbit.interrupt();
  const frozen = orbit.yaw();
  ticks(30);
  assert.ok(Math.abs(orbit.yaw()-frozen)<1e-5);
  orbit.reset();
  orbit.zoom(-6000);
  ticks(150);
  assert.ok(camera.position.z < position.z && camera.fov === 43);
  assert.ok(camera.position.distanceTo(position.clone().setY(1.58))>.77);
  position.z = 3.7;
  ticks(90);
  assert.ok(Math.hypot(camera.position.x,camera.position.z)>3.49);
  world.addBox(-2,6,2,6.6,4,'house');
  position.z = 7;
  ticks(90);
  assert.ok(camera.position.z > 6.75);
  assert.ok(camera.position.distanceTo(position.clone().setY(1.58))>.54);
});

test('pair bus works without HUD; entering a house releases the lens to the door camera',context => {
  const {bus,ticks,focus,camera,start} = stage(context);
  delete globalThis.document;
  start('hands');
  bus.dispatchEvent(new CustomEvent('social:pair',{detail:{kind:'hands',active:true}}));
  ticks(36);
  assert.ok(focus.visible && camera.fov < 25);
  start(null);
  bus.dispatchEvent(new Event('world:enter'));
  ticks(1);
  assert.equal(focus.visible,false);
  assert.equal(camera.fov,59.5);
  bus.dispatchEvent(new Event('world:exit'));
  ticks(1);
  assert.equal(focus.visible,false);
});

test('tier 0 has no focus layer; unrelated Q shots are not captured',context => {
  const {start,ticks,focus,camera} = stage(context,0);
  assert.equal(focus,undefined);
  for (const kind of ['throw','photo','lantern','write','build']) {
    start(kind);
    ticks(60);
    assert.equal(camera.fov,59.5,kind);
  }
});
