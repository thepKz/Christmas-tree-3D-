import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { Vector3 } from 'three';
import '../../tools/vrm/codec.mjs';
import { shape } from '../../src/vfx/shaders.ts';

const { performers } = await import('../../src/character/animation.ts');
const { createVfx } = await import('../../src/vfx/index.ts');
const { motion } = await import('../../src/social/motion.ts');
const width = 844, height = 390, dt = 1/60;

export async function loadLocal(ctx,context,tier) {
  const files = ['her','him'].map(role => '/characters/vrm/'+role+'.vrm');
  const fetchBlob = globalThis.fetch;
  context.mock.method(globalThis,'fetch',async (url,options) => {
    if (String(url).startsWith('blob:')) return fetchBlob(url,options);
    assert.ok(files.includes(url),String(url));
    return new Response(await readFile('public'+url));
  });
  const manifest = registerHooks({ resolve(name,parent,next) {
    if (name === './vrm-manifest.ts') return {shortCircuit:true,
      url:'data:text/javascript,export const hasVrm = () => true'};
    return next(name,parent);
  }});
  const { createCharacter } = await import('../../src/character/index.ts?ct4').finally(()=>manifest.deregister());
  ctx.quality.tier = tier;
  document.documentElement.dataset.ready = '1';
  ctx.camera.aspect = width/height;
  ctx.camera.updateProjectionMatrix();
  const module = await createCharacter(ctx);
  const deadline = performance.now()+10000;
  while (!['her','him'].every(role=>performers.has(module.object.getObjectByName(role)))) {
    if (performance.now() > deadline) {
      module.dispose();
      throw Error('VRM pair failed to mount');
    }
    await delay(10);
  }
  return module;
}

function shoe(actor,side) {
  const mesh = actor.rig.root.getObjectByName('Body');
  const sole = new Vector3();
  let index = -1, lowest = Infinity;
  for (let vertex=0;vertex<mesh.geometry.attributes.position.count;vertex++) {
    mesh.getVertexPosition(vertex,sole).applyMatrix4(mesh.matrixWorld);
    if (side*sole.x > 0 && sole.y < lowest) { index = vertex; lowest = sole.y; }
  }
  assert.ok(index>=0 && Math.abs(lowest)<.001);
  const contact = side>0 ? actor.status.first : actor.status.second;
  const planted = new Vector3(), slips = [];
  let locked = false, longest = 0, frames = 0;
  return { index, slips, get longest(){return longest;}, sample() {
    if (!contact.planted) { locked = false; frames = 0; return false; }
    mesh.getVertexPosition(index,sole).applyMatrix4(mesh.matrixWorld);
    if (!locked) { planted.copy(sole); slips.push(0); }
    slips[slips.length-1] = Math.max(slips.at(-1),100*sole.distanceTo(planted));
    longest = Math.max(longest,++frames);
    const hit = !locked;
    locked = true;
    return hit;
  }};
}

export async function run({ctx,tick,button,zone,cues},touch,context) {
  const {scene,camera,bus,player} = ctx;
  const cast = scene.getObjectByName('character');
  const lead = performers.get(cast.getObjectByName(player.character));
  const buddy = performers.get(cast.getObjectByName(player.character==='her' ? 'him' : 'her'));
  scene.updateMatrixWorld(true);
  const shoes = [shoe(lead,1),shoe(lead,-1),shoe(buddy,1),shoe(buddy,-1)];
  const vfx = await createVfx(ctx);
  scene.add(vfx.object);
  const stage = motion(ctx,cast,false);
  context.after(()=>{ stage.reset(); vfx.dispose(); });
  const geometry = vfx.object.geometry;
  const style = geometry.getAttribute('style'), origin = geometry.getAttribute('origin');
  const clock = ctx.uniforms.uTime;
  let steps = 0, prints = 0, sounds = 0, impact = 0, hit;
  bus.addEventListener('sound:sfx',event=>{ if(event.detail.name==='step-snow') sounds++; });
  bus.addEventListener('vfx:cue',({detail})=>{ if(detail.kind==='step') { hit = detail; steps++; } });
  const frames = [], takes = new Set(), phaseErrors = [];
  const sampleBeat = ()=>phaseErrors.push(Math.abs((buddy.status.phase-lead.status.phase+1.5)%1-.5));
  const speed = ()=>Math.hypot(player.velocity.x,player.velocity.z);
  const cameraProof = process.env.CT5_STRIP==='after';
  const capture = (process.env.CT4_STRIP || cameraProof) && ctx.quality.tier===1 && player.character==='her' && await import('./strip.mjs');
  const proof = ctx.quality.tier===1 && (await import('./poses.mjs')).inspect(lead,buddy);
  let peak = 0, maxTurn = 0, turn = 0, airborne = 0, fall = 0;
  const stageAt = (count,tag='',shot=0) => {
    for(let frame=1;frame<=count;frame++) {
      const before = player.yaw;
      hit = undefined;
      tick();
      stage.update(player,undefined,undefined,0,dt,clock.value);
      vfx.update(dt,clock.value);
      scene.updateMatrixWorld(true);
      const rate = Math.abs(player.yaw-before)*180/Math.PI;
      maxTurn = Math.max(maxTurn,rate/dt);
      turn += rate;
      if (proof) proof.frame(player);
      const state = lead.status;
      takes.add(state.take);
      const contacts = shoes.map(foot=>foot.sample());
      if (hit) {
        assert.ok(contacts[hit.left?0:1]);
        assert.equal(sounds,steps);
        assert.ok(!['start','air'].includes(player.anim));
      }
      for(let slot=0;slot<geometry.instanceCount;slot++) {
        if (Math.abs(origin.getW(slot)-clock.value)>1e-5) continue;
        if (style.getX(slot)===shape.PRINT) {
          assert.ok(hit && Math.hypot(origin.getX(slot)-hit.point.x,origin.getZ(slot)-hit.point.z)<.001);
          prints++;
        }
        if (player.anim==='land' && style.getX(slot)===shape.POWDER) impact++;
      }
      if (player.position.y>0) {
        peak = Math.max(peak,player.position.y);
        airborne++;
        if (player.velocity.y<0) fall++;
      }
      if (frame===shot && capture) frames.push(capture.frame(ctx,tag));
    }
  };
  zone.getBoundingClientRect = ()=>({left:0,top:160,width:width*.45,height:230});
  const stick = amount=>touch(zone,'move',1,102,280-52*amount);
  const tap = time=>{
    const sprint = button('sprint');
    sprint.onpointerdown({pointerId:2,timeStamp:time,button:0});
    sprint.onpointerup({pointerId:2,timeStamp:time+70,type:'pointerup'});
  };
  const ramp = (target,label,shot) => {
    let ticks=0;
    while (Math.abs(speed()-target)>.000001 && ticks<40) stageAt(1,label,++ticks===shot?1:0);
    assert.ok(ticks<40 && ticks>0);
    return +(ticks*1000*dt).toFixed(2);
  };
  stageAt(16);
  const baseFov = camera.fov;
  touch(zone,'down',1,102,280);
  stick(.12); stageAt(3); assert.equal(speed(),0);
  stick(.6);
  const walk = ramp(1.6,'Khởi bước',8);
  stageAt(58); sampleBeat();
  stick(0); const brake = ramp(0); stageAt(26);
  stick(1); const run = ramp(4.2); stageAt(60); sampleBeat();
  stick(-1); stageAt(47,'Đổi hướng',8);
  stick(0); const stop = ramp(0,'Hãm bước',5); stageAt(24);
  tap(3000); tap(3140); stick(-1);
  const sprint = ramp(6); stageAt(56); sampleBeat();
  const extra = camera.fov-baseFov;
  touch(button('jump'),'down',4,770,326);
  stageAt(3); assert.equal(player.position.y,0);
  stageAt(45,'Bật nhảy',20);
  touch(zone,'up',1,102,280); stageAt(48);
  console.log('844x390 tier',ctx.quality.tier,'ms', {walk,brake,run,stop,sprint},'turn deg/s',maxTurn,'arc',turn,'FOV+',extra);
  console.log('jump', {peak,airborne,fall,impact},'snow', {steps,sounds,prints},'takes',[...takes]);
  console.log('beat error cycles walk/run/sprint',phaseErrors);
  assert.ok(Math.max(...phaseErrors)<.03);
  if (proof) await proof.finish();
  if (capture) await capture.save(frames,cameraProof?'ct5-camera.png':'feel-844.png');
  assert.ok(walk>=180 && walk<197 && run>=180 && run<=230 && sprint>=200 && sprint<=240);
  assert.ok([brake,stop].every(time=>time>=120 && time<=137));
  assert.ok(maxTurn>715 && maxTurn<720.001 && Math.abs(turn-180)<.1);
  assert.ok(takes.has('pivot') && cues.some(cue=>cue.clip==='pivot'));
  assert.ok(peak>.898 && peak<=.901 && fall<airborne-fall && impact>0);
  assert.ok(extra>3.98 && extra<=4.01 && Math.abs(camera.fov-baseFov)<.02);
  assert.ok(steps>=10 && prints===steps && sounds===steps);
  const terrainStart = player.position.clone();
  const fromStart = (east,north)=>Math.hypot(east-terrainStart.x,north-terrainStart.z);
  ctx.world.groundHeight = (east,north)=>{
    const progress = fromStart(east,north);
    return .18*Math.min(2,Math.max(0,progress-.2)) + (progress>=2.7?.16:0) + (progress>=3.16?.16:0);
  };
  touch(zone,'down',1,102,280);
  stick(-.6); stageAt(180);
  touch(zone,'up',1,102,280); stageAt(28);
  console.log('terrain',player.position.y,'takes',[...takes]);
  assert.ok(Math.abs(player.position.y-.68)<1e-6 && takes.has('stairs') && takes.has('slope'));
  for (const foot of shoes) {
    console.log('sole',foot.index,'longest',foot.longest,'cm per plant',foot.slips.map(value=>value.toExponential(3)).join(' '));
    assert.ok(foot.slips.length>5 && Math.max(...foot.slips)<2);
  }
}
