import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { World } from '../../src/core/world.ts';
import { locomotion } from '../../src/character/physics.ts';
import { layout, register, walls } from '../../src/village/layout.ts';
import { BASE_RADIUS, TREE_HEIGHT } from '../../src/tree/profile.ts';

const hooks = registerHooks({resolve(specifier,context,next) {
  if (!context.parentURL?.endsWith('.ts')) return next(specifier,context);
  if (specifier.endsWith('.css')) return {shortCircuit:true,url:'data:text/javascript,export default 0'};
  if (specifier === './vrm') return next('./vrm/index.ts',context);
  return next(specifier.startsWith('.') && !/\.\w+$/.test(specifier) ? specifier+'.ts' : specifier,context);
}});
const {createCharacter} = await import('../../src/character/index.ts');
const {follow,onLocomotion,shortest} = await import('../../src/character/camera.ts');
const {controls,stickSpeed} = await import('../../src/character/input.ts');
const {mountPrompts,promptSource} = await import('../../src/ui/prompts.ts');
const {listen} = await import('../../src/ornaments/hanging.ts');
test.after(() => hooks.deregister());

const dt = 1/60;
const degrees = THREE.MathUtils.radToDeg;
class Element extends EventTarget {
  style = {};
  dataset = {};
  attrs = new Map();
  nodes = new Map();
  classes = new Set();
  classList = {
    add:name=>this.classes.add(name), contains:name=>this.classes.has(name),
    remove:(...names)=>names.forEach(name=>this.classes.delete(name)),
    toggle:(name,on)=>on ? this.classes.add(name) : this.classes.delete(name),
  };
  querySelector(selector) {
    if (!this.nodes.has(selector)) this.nodes.set(selector,new Element());
    return this.nodes.get(selector);
  }
  getBoundingClientRect() { return {left:0,top:0,width:667,height:375}; }
  setAttribute(name,value) { this.attrs.set(name,value); }
  getAttribute(name) { return this.attrs.get(name); }
  removeAttribute(name) { this.attrs.delete(name); }
  setPointerCapture() {}
  click() { this.dispatchEvent(new Event('click')); this.onclick?.({detail:1}); }
  closest() { return null; }
  remove() {}
  prepend() {}
}

function input(target,type,values) {
  const event = new Event(type,{cancelable:true});
  Object.assign(event,values);
  target.dispatchEvent(event);
  target['on'+type]?.(event);
  return event.defaultPrevented;
}

function scene(tier=1) {
  const bus = new EventTarget();
  return {scene:new THREE.Scene(),world:new World(),camera:new THREE.PerspectiveCamera(40,667/375,.05,400),
    config:{herName:'Em'},canvas:new Element(),interactive:[],quality:{tier},base:'/',bus,
    emit:(type,detail) => bus.dispatchEvent(new CustomEvent(type,{detail})),
    uniforms:{uTime:{value:0},uWind:{value:0},uReveal:{value:1}}};
}

async function session(context) {
  const ctx = scene();
  const nodes = new Map(), targets = new Map();
  const body = new Element();
  body.append = node => nodes.set(node.className,node);
  const document = Object.assign(new EventTarget(),{body,documentElement:new Element(),createElement:()=>new Element(),
    querySelectorAll:()=>[],querySelector:selector=> {
      if (selector.startsWith('.winter-prompt:')) {
        const chip = nodes.get('winter-prompt');
        return chip && !chip.hidden ? chip : null;
      }
      return targets.get(selector) ?? null;
    }});
  Object.assign(globalThis,{document,window:new EventTarget(),HTMLElement:Element,HTMLButtonElement:Element,
    MutationObserver:class {observe(){} disconnect(){}},
    PointerEvent:class extends Event {constructor(name,values){super(name);Object.assign(this,values);}},
  });
  context.mock.method(THREE.TextureLoader.prototype,'load',()=>new THREE.Texture());
  context.mock.method(globalThis,'fetch',(_url,{signal})=>new Promise((_resolve,reject)=>{
    signal.throwIfAborted();
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const module = await createCharacter(ctx);
  ctx.scene.add(module.object);
  const control = new AbortController();
  mountPrompts(ctx,control.signal);
  const cues = [];
  onLocomotion(ctx.bus,cue => cues.push(cue),control.signal);
  ctx.emit('mode:change',{mode:'walk'});
  context.after(()=>{
    module.dispose(); control.abort();
    for (const key of ['document','window','HTMLElement','HTMLButtonElement','MutationObserver','PointerEvent']) delete globalThis[key];
  });
  const hud = nodes.get('walk-controls');
  const button = name => hud.querySelector(`[data-role="${name}"]`);
  function tick(count=1) {
    for (let frame=0;frame<count;frame++) {
      ctx.uniforms.uTime.value += dt;
      module.update(dt);
    }
  }
  return {ctx,hud,button,cues,targets,tick,zone:hud.querySelector('.walk-zone'),chip:nodes.get('winter-prompt')};
}

const touch = (target,type,pointerId,clientX,clientY) => input(target,'pointer'+type,{pointerId,clientX,clientY,button:0});

test('controller adds no WebGL batches on any tier',async context=>{
  await session(context);
  for (const tier of [0,1,2]) {
    const ctx = scene(tier), orbit = follow(ctx);
    ctx.player = {active:true,position:new THREE.Vector3(0,0,7),character:'her',velocity:new THREE.Vector3(),yaw:Math.PI};
    const noop = ()=>{};
    const hud = controls(ctx.canvas,orbit,noop,noop,noop,'Em');
    hud.visible(true);
    hud.read();
    orbit.update(dt,ctx.player.position,Math.PI,true);
    let calls=0,triangles=0;
    ctx.scene.traverseVisible(node=>{
      if (!node.isMesh) return;
      calls++;
      triangles+=(node.geometry.index?.count ?? node.geometry.attributes.position.count)/3*(node.count ?? 1);
    });
    console.log('CT tier',tier,'calls',calls,'triangles',triangles);
    assert.deepEqual([calls,triangles],[0,0]);
    hud.dispose();
  }
});

if (process.env.CT_PROOF === '1') test('667x375: export CPU contact sheets',async context=>{
  const {snapshot,save} = await import('./proof.mjs');
  const {ctx,zone,button,tick,hud} = await session(context);
  const frames = [];
  const capture = (label,count) => {
    tick(count);
    frames.push(snapshot(ctx,hud,button('sprint'),label));
  };
  touch(zone,'down',1,108,279);
  touch(zone,'move',1,108,252);
  capture('Đi bộ',12);
  touch(zone,'move',1,108,227);
  touch(button('sprint'),'down',2,529,318);
  capture('Nước rút',12);
  touch(ctx.canvas,'down',3,404,195);
  touch(ctx.canvas,'move',3,533,157);
  touch(button('jump'),'down',4,615,316);
  capture('Nhảy và xoay',15);
  touch(ctx.canvas,'up',3,533,157);
  capture('Tiếp đất',24);
  await save('sprint',frames);
  frames.length = 0;
  button('home').click();
  capture('Đứng yên',12);
  touch(zone,'down',1,100,259);
  touch(zone,'move',1,100,287);
  capture('Đổi hướng',4);
  capture('Xoay tại chỗ',5);
  capture('Bước tới',16);
  await save('turn',frames);
});

test('667x375: touch origin, speed curve, simultaneous orbit, jump, sprint latch/hold, focus loss',async context=>{
  const {ctx,zone,button,tick} = await session(context);
  const {player,canvas} = ctx;
  const start = player.position.clone();
  touch(zone,'down',1,12,343);
  tick(2);
  assert.ok(start.equals(player.position));
  const speeds = [0,.12,.35,.55,.7,.82,.85,.86,1].map(amount=>stickSpeed(amount,false));
  assert.ok(speeds[1] === 0 && speeds.slice(2).every((speed,index)=>speed>speeds[index+1]));
  touch(zone,'move',1,12,291);
  tick();
  const first = start.distanceTo(player.position);
  assert.ok(first > .01);
  const sprint = button('sprint');
  sprint.onpointerdown({pointerId:2,timeStamp:0,button:0});
  sprint.onpointerup({pointerId:2,timeStamp:120,type:'pointerup'});
  tick(25);
  assert.ok(player.velocity.length() > 5.5);
  touch(canvas,'down',3,396,159);
  touch(canvas,'move',3,508,140);
  touch(button('jump'),'down',4,610,320);
  tick(7);
  assert.ok(player.position.y > .4 && Math.abs(player.yaw-Math.PI) > .1);
  touch(canvas,'up',3,508,140);
  touch(zone,'cancel',1,12,291);
  input(window,'blur',{});
  tick(60);
  assert.equal(sprint.getAttribute('aria-pressed'),'false');
  assert.ok(player.velocity.length()<.001);
  sprint.onpointerdown({pointerId:2,timeStamp:0,button:0});
  assert.equal(sprint.getAttribute('aria-pressed'),'true');
  sprint.onpointerup({pointerId:2,timeStamp:450,type:'pointerup'});
  assert.equal(sprint.getAttribute('aria-pressed'),'false');
  console.log('667x375 touch to motion: 1 tick, mm', (first*1000).toFixed(2),'speeds',speeds.map(value=>value.toFixed(2)).join('/'));
});

test('667x375: WASD + Shift, shortest turn and AN edge cues, no recenter feedback',async context=>{
  const {ctx,cues,tick} = await session(context);
  const {player,camera} = ctx;
  function turn(key,frames,angle,cap) {
    const before = player.yaw;
    input(window,'keydown',{code:key});
    const samples = [];
    for (let frame=0;frame<frames;frame++) {
      const yaw = player.yaw;
      tick();
      samples.push(degrees(shortest(player.yaw-yaw)));
    }
    input(window,'keyup',{code:key});
    const peak = Math.max(...samples.map(Math.abs));
    const total = Math.abs(degrees(shortest(player.yaw-before)));
    assert.ok(Math.abs(total-angle)<.7,`expected ${angle}, got ${total}`);
    assert.ok(peak <= cap*dt+1e-5);
    assert.ok(Math.abs(Math.abs(samples.reduce((sum,delta)=>sum+delta,0))-total)<.01);
    console.log('turn',key,'total',total.toFixed(2),'peak deg/frame',peak.toFixed(2),'first yaw',samples[0].toFixed(2));
  }
  turn('KeyD',40,90,720);
  tick(15);
  turn('KeyA',45,180,720);
  input(window,'keydown',{code:'ShiftLeft'});
  turn('KeyD',48,180,540);
  assert.ok(player.velocity.length()>5.5);
  input(window,'keydown',{code:'KeyD'});
  tick(30);
  assert.ok(Math.abs(camera.position.z-player.position.z)>3);
  tick(175);
  assert.ok(Math.abs(camera.position.z-player.position.z)<.08);
  assert.ok(player.velocity.x > 5.5 && Math.abs(player.velocity.z)<.01);
  input(window,'keyup',{code:'KeyD'});
  tick();
  const clips = cues.map(cue=>cue.clip);
  assert.deepEqual(clips,['turn90','start','stop','turn180','start','pivot','start','stop']);
  console.log('AN',clips.join('/'));
});

test('667x375: single prompt, E including legacy G, partner and ornament via native hit testing',async context=>{
  const {ctx,targets,chip,tick} = await session(context);
  const hits = [];
  const hug = new Element();
  hug.onclick = () => hits.push('partner');
  targets.set('.qs:not([hidden]) .qs-arc:not([hidden]) [data-action=hug]:enabled',hug);
  const santa = promptSource(ctx.bus,{id:'santa',icon:'portrait',key:'G',priority:20,action:()=>hits.push('santa')});
  const door = promptSource(ctx.bus,{id:'door',icon:'door',key:'E',priority:30,action:()=>hits.push('door')});
  tick();
  assert.equal(chip.dataset.kind,'partner');
  chip.click();
  const proxies = new THREE.Group();
  proxies.visible = false;
  const target = new THREE.Mesh(new THREE.IcosahedronGeometry(.18),new THREE.MeshBasicMaterial());
  target.name = 'round-3'; target.position.set(0,1.45,3.3); proxies.add(target);
  ctx.player.position.z = 4.3;
  const remove = listen(ctx,[{target,normal:new THREE.Vector3(0,0,1),pitch:880}]);
  ctx.bus.addEventListener('ornament:tap',event=>hits.push(event.detail.object.name));
  tick(10);
  assert.equal(chip.dataset.kind,'bauble');
  input(window,'keydown',{code:'KeyE'});
  santa('Gặp ông già Noel'); door('Vào nhà');
  input(window,'keydown',{code:'KeyE'});
  door();
  input(window,'keydown',{code:'KeyE',repeat:true});
  input(window,'keydown',{code:'KeyE'});
  assert.deepEqual(hits,['partner','round-3','door','santa']);
  remove(); target.geometry.dispose(); target.material.dispose();
});

test('667x375: spread zooms in, lift does not orbit, pinch out to third stop',async context=>{
  const {ctx,tick} = await session(context);
  const {canvas,camera,player} = ctx;
  const reach = () => Math.hypot(camera.position.x-player.position.x,camera.position.z-player.position.z);
  touch(canvas,'down',1,340,180);
  touch(canvas,'down',2,440,180);
  touch(canvas,'move',2,482,180);
  tick(60);
  assert.ok(Math.abs(reach()-.82)<.02);
  touch(canvas,'move',2,445,180);
  tick(60);
  assert.ok(Math.abs(reach()-3.55)<.03);
  touch(canvas,'move',2,408,180);
  touch(canvas,'up',2,408,180);
  touch(canvas,'up',1,340,180);
  tick(60);
  assert.ok(Math.abs(reach()-5.85)<.04);
});

test('667x375: boom blocks walls and the partner, eases out and waits for 1.5 s of uninterrupted motion',()=>{
  const ctx = scene();
  const cast = new THREE.Group(), partner = new THREE.Group();
  cast.name = 'character'; partner.name = 'him'; cast.add(partner); ctx.scene.add(cast);
  const position = new THREE.Vector3(0,0,7);
  ctx.player = {position,active:true,character:'her',yaw:Math.PI,velocity:new THREE.Vector3()};
  const orbit = follow(ctx);
  const frame = (moving=false,heading=Math.PI) => {
    ctx.uniforms.uTime.value += dt;
    return orbit.update(dt,position,heading,moving);
  };
  orbit.reset(); orbit.update(0,position,Math.PI,false);
  ctx.world.addBox(-1,8.4,1,10,3);
  const wall = frame();
  assert.ok(wall < 1.3 && ctx.camera.position.z < 8.25);
  ctx.world.colliders.length = 0;
  const next = frame();
  assert.ok(next > wall && next < wall+.26);
  for (let index=0;index<70;index++) frame();
  partner.position.set(0,0,9);
  const blocked = frame();
  assert.ok(blocked < 1.36);
  let clearance = Infinity;
  for (let index=0;index<180;index++) {
    partner.position.set(.87*Math.sin(index*.035),0,7+.87*Math.cos(index*.035));
    frame();
    clearance = Math.min(clearance,partner.position.clone().setY(ctx.camera.position.y).distanceTo(ctx.camera.position));
  }
  assert.ok(clearance >= .665,`partner clearance ${clearance}`);
  partner.position.set(6,0,7);
  orbit.reset(); orbit.update(0,position,Math.PI,false);
  for (let index=0;index<85;index++) frame(true,Math.PI/2);
  orbit.orbit(90,0);
  for (let index=0;index<90;index++) frame(true,Math.PI/2);
  const drag = ctx.camera.position.clone().sub(position);
  assert.ok(Math.abs(Math.atan2(-drag.x,-drag.z) - (Math.PI-.486)) < .001);
  for (let index=0;index<120;index++) frame(true,Math.PI/2);
  assert.ok(Math.abs(ctx.camera.position.z-7)<.04);
  console.log('boom m: wall/next/partner/min clearance',...[wall,next,blocked,clearance].map(value=>value.toFixed(3)));
});

test('coyote and buffered jump windows, snap down steps, head-on prop slide',()=>{
  for (const wait of [.11,.13]) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position);
    body.spawn();
    world.groundHeight = () => -1;
    assert.ok(!body.advance(.01,0,0,false).grounded);
    for (let frame=0;frame<Math.round(wait*100);frame++) body.advance(.01,0,0,false);
    assert.equal(body.advance(.01,0,0,true).jumped,wait < .12);
  }
  for (const wait of [.14,.16]) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position);
    body.spawn();
    body.advance(.01,0,0,true);
    let jumps = 0;
    for (let frame=1;frame<70;frame++) if (body.advance(.01,0,0,frame===61-Math.round(wait*100)).jumped) jumps++;
    assert.equal(jumps,Number(wait<.15));
  }
  for (const shape of ['stair','lamp','crate']) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position);
    body.spawn();
    if (shape==='stair') {
      world.addBox(-1,3,1,6,.25);
      world.addBox(-1,4,1,5,.55);
    } else if (shape==='lamp') world.addCircle(0,5,.27,2);
    else world.addBox(-.44,4.6,.44,5.4,1);
    let top = 0;
    for (let frame=0;frame<60;frame++) {
      assert.ok(body.advance(1/30,0,-4.35,false).grounded);
      top = Math.max(top,position.y);
    }
    assert.ok(position.z<2,`${shape} ${position.toArray()}`);
    assert.equal(top,shape==='stair' ? .55 : 0);
  }
});

test('200 seeded, continuous random plaza strides per tier with actual village colliders',()=>{
  for (const tier of [0,1,2]) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position);
    const sites = layout(tier);
    world.addCircle(0,0,BASE_RADIUS+.14,TREE_HEIGHT,'tree');
    register(world,sites,walls([]),new Map(sites.map(site=>[site.kind,true])));
    let seed = 2317;
    const random = () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    body.spawn();
    let stuck = 0, slowest = Infinity, overlaps = 0, contacts = 0, travel = 0;
    const previous = new THREE.Vector3(), start = new THREE.Vector3();
    for (let index=0;index<200;index++) {
      start.copy(position);
      const bearing = Math.atan2(position.x,position.z);
      const radius = position.length();
      const angle = radius > 15 ? bearing+Math.PI+(random()-.5)*2.1 : random()*2*Math.PI;
      const speed = 1.88+3.72*random();
      const east = Math.sin(angle)*speed, north = Math.cos(angle)*speed;
      let path = 0, touching = false;
      for (let frame=0;frame<30;frame++) {
        previous.copy(position);
        body.advance(dt,east,north,false);
        const distance = Math.hypot(previous.x-position.x,previous.z-position.z);
        assert.ok(distance < .14 && Math.abs(previous.y-position.y) <= .351,`teleport: ${previous.toArray()} -> ${position.toArray()}`);
        path += distance;
        const verify = world.resolve(position.x,position.z,position.y,.275);
        if (Math.hypot(position.x-verify.x,position.z-verify.z)>.001) overlaps++;
        const margin = world.resolve(position.x,position.z,position.y,.29);
        if (margin.x!==position.x || margin.z!==position.z) touching = true;
      }
      if (touching) contacts++;
      const moved = Math.hypot(position.x-start.x,position.z-start.z);
      if (moved < .05) stuck++;
      travel += path;
      slowest = Math.min(moved,slowest);
    }
    console.log('plaza tier',tier,'colliders',world.colliders.length,'m',travel.toFixed(2),'min m',slowest.toFixed(3),'contact strides',contacts,'stuck',stuck,'overlaps',overlaps);
    assert.ok(contacts>0);
    assert.equal(stuck,0);
    assert.equal(overlaps,0);
  }
});
