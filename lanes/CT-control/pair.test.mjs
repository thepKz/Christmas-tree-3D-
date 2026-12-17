import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { studio, roles } from '../AN-anim/studio.mjs';
import { durations } from '../../server/social-rules.ts';

const {follow} = await import('../../src/character/camera.ts');
const {moments} = await import('../../src/character/moments.ts');
const {performers} = await import('../../src/character/animation.ts');

async function path(kind,role,staged,dt,yaw) {
  const { ctx,cast,actors,director } = await studio();
  const { camera,scene,world,player,bus } = ctx;
  cast.name = 'character';
  world.addCircle(0,0,3.34,8.4,'tree');
  const subjects = {};
  for (const name of roles) {
    const {body,rig} = actors[name];
    if (!staged) performers.delete(body);
    subjects[name] = {body,bones:rig.bones,eyeLine:rig.bones.leftEye.getWorldPosition(new Vector3()).y,relight(){rig.update(0);}};
  }
  const control = new AbortController();
  const lens = moments(ctx,cast,subjects,control.signal), orbit = follow(ctx);
  const clock = ctx.uniforms.uTime;
  const remote = {position:new Vector3(role==='her' ? .88 : 0,0,7),velocity:new Vector3(),yaw:Math.PI};
  player.character = role;
  player.yaw = Math.PI;
  player.position.set(role==='her' ? 0 : .88,0,7);
  const pair = {id:kind,kind,lead:'her',mine:role==='her',active:true,x:.44,z:7,yaw};
  orbit.reset();
  function frame(active,elapsed) {
    clock.value += dt;
    const radius = orbit.update(dt,player.position,player.yaw,false,subjects[role].eyeLine,lens.active());
    lens.stage(dt,role,radius,false);
    for (const name of roles) subjects[name].bones.head.rotation.set(0,0,0);
    director.update(player,remote,active,elapsed,dt,clock.value);
    scene.updateMatrixWorld(true);
    if (!staged && kind==='hug' && elapsed>1.5 && elapsed<3 && Math.floor(elapsed*8)%2) {
      const sleeve = subjects.her.bones.head.getWorldPosition(new Vector3()).lerp(last,.25);
      sleeve.y += .055;
      for (const joint of ['leftUpperArm','leftLowerArm']) subjects.him.bones[joint].matrixWorld.setPosition(sleeve);
    }
    scene.onBeforeRender(null,scene,camera);
  }
  for (let index=0;index<60;index++) frame(undefined,0);
  const before = camera.position.clone(), last = before.clone();
  if (kind==='kiss') director.kissShot(pair);
  else bus.dispatchEvent(new CustomEvent('social:pair',{detail:pair}));
  let peak = 0,when = 0,flips = 0,side = 0,offscreen = 0,holdPeak = 0;
  const cuts = [], samples = [];
  const end = Math.round(durations[kind]/dt);
  for (let index=0;index<=end+Math.ceil(1.5/dt);index++) {
    const elapsed = index*dt;
    if (index===end) {
      director.release();
      bus.dispatchEvent(new CustomEvent('social:pair',{detail:null}));
    }
    frame(index<end?pair:undefined,elapsed);
    const eye = camera.position;
    const step = eye.distanceTo(last);
    if (step>peak) { peak = step; when = elapsed; }
    if (step>.5) cuts.push(elapsed.toFixed(3));
    if (elapsed>=1.4 && index<end) {
      holdPeak = Math.max(holdPeak,step);
      const next = Math.sign((eye.x-pair.x)*Math.sin(yaw)+(eye.z-pair.z)*Math.cos(yaw));
      if (side && next!==side) flips++;
      side = next;
      for (const name of roles) for (const bone of ['leftEye','rightEye']) {
        const point = subjects[name].bones[bone].getWorldPosition(new Vector3()).project(camera);
        if (Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))>=1) offscreen++;
      }
    }
    if (process.env.CT_TRACE && index%Math.round(.5/dt)===0) samples.push([elapsed,...eye.toArray(),step].map(value=>+value.toFixed(3)));
    last.copy(eye);
  }
  const drift = last.distanceTo(before);
  control.abort();
  console.log(kind,role,staged?'AN3':'GLB',dt,'peak',peak.toFixed(4),'at',when.toFixed(3),'cuts',cuts.length,'flips',flips,'off',offscreen,'return',drift.toFixed(5));
  if (samples.length) console.table(samples);
  assert.equal(flips,0);
  assert.ok(holdPeak<.04,'unstable hold '+holdPeak);
  assert.deepEqual(cuts,[]);
  assert.equal(offscreen,0);
  assert.ok(drift<.001);
}

for (const kind of ['hug','kiss']) for (const role of roles) for (const staged of [false,true]) {
  test(['V22',kind,role,staged?'AN3':'GLB','667x375'].join(' '),async()=>{
    await path(kind,role,staged,1/60,Math.PI);
    await path(kind,role,staged,.022,Math.PI/2);
    await path(kind,role,staged,.04,0);
  });
}
