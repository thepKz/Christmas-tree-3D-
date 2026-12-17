import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { skeleton } from './rig.ts';

const hooks = registerHooks({resolve(specifier,context,next) {
  return next(specifier.startsWith('.') && !specifier.endsWith('.ts') ? specifier+'.ts' : specifier,context);
}});
const { follow } = await import('./camera.ts');
const { moments } = await import('./moments.ts');
const { motion } = await import('../social/motion.ts');
const { animate } = await import('./animation.ts');
test.after(() => hooks.deregister());

function stage(context,tier=1) {
  const scene = new Scene(), bus = new EventTarget(), world = new World(), cast = new Group();
  const camera = new PerspectiveCamera(40,667/375,.05,400);
  const position = new Vector3(0,0,7);
  world.addCircle(0,0,3.34,8.4,'tree');
  const player = {active:true,character:'her',position,yaw:Math.PI,velocity:new Vector3()};
  const clock = {value:0};
  const ctx = {scene,camera,bus,world,player,quality:{tier},uniforms:{uTime:clock}};
  const control = new AbortController();
  scene.add(cast);
  function actor(name,eyeLine) {
    const body = new Group(), bones = skeleton(name === 'her');
    body.name = name;
    body.add(bones.hips);
    cast.add(body);
    return {body,bones,eyeLine,relight(){}};
  }
  const her = actor('her',1.58), him = actor('him',1.67);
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
  return {camera,orbit,position,her,him,world,bus,scene,dialogue,start,ticks,focus:cast.getObjectByName('Portrait focus')};
}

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
    assert.ok(opening.turn < .09 && opening.jump < .32);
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
    assert.ok(closing.turn < .09 && closing.jump < .32);
    assert.ok(camera.position.distanceTo(original) < 1e-5 && rotation.angleTo(camera.quaternion) < 1e-5);
    assert.equal(focus.visible,false);
  });
}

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

test('portrait is frontal, respects house and tree clearances and stops idle on touch',context => {
  const {camera,position,ticks,world,orbit} = stage(context);
  const initial = camera.position.clone();
  ticks(480);
  assert.ok(camera.position.distanceTo(initial) < 1e-5);
  ticks(370);
  assert.ok(camera.position.z < position.z);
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
