import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { World } from '../../src/core/world.ts';
import { Track } from '../../src/net/sync.ts';
import { locomotion } from '../../src/character/physics.ts';
import { layout, register, walls } from '../../src/village/layout.ts';
import { BASE_RADIUS, TREE_HEIGHT } from '../../src/tree/profile.ts';

const hooks = registerHooks({resolve(specifier,context,next) {
  if (!context.parentURL?.split('?')[0].endsWith('.ts')) return next(specifier,context);
  if (specifier.endsWith('.css')) return {shortCircuit:true,url:'data:text/javascript,export default 0'};
  if (specifier === './vrm') return next('./vrm/index.ts',context);
  return next(specifier.startsWith('.') && !/\.\w+$/.test(specifier) ? specifier+'.ts' : specifier,context);
}});
const {createCharacter} = await import('../../src/character/index.ts');
const {follow,onLocomotion,shortest} = await import('../../src/character/camera.ts');
const {motion} = await import('../../src/social/motion.ts');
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

async function session(context,keepDocument=false,load) {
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
  if (!THREE.TextureLoader.prototype.load.mock) context.mock.method(THREE.TextureLoader.prototype,'load',()=>new THREE.Texture());
  if (!load && !globalThis.fetch.mock) context.mock.method(globalThis,'fetch',(_url,{signal})=>new Promise((_resolve,reject)=>{
    signal.throwIfAborted();
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const module = load ? await load(ctx) : await createCharacter(ctx);
  ctx.scene.add(module.object);
  const control = new AbortController();
  mountPrompts(ctx,control.signal);
  const cues = [];
  onLocomotion(ctx.bus,cue => cues.push(cue),control.signal);
  ctx.emit('mode:change',{mode:'walk'});
  context.after(()=>{
    module.dispose(); control.abort();
    if (keepDocument) return;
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

function peer(role) {
  return {character:role === 'her' ? 'him' : 'her',position:new THREE.Vector3(0,0,7),
    velocity:new THREE.Vector3(),yaw:Math.PI,opacity:1,anim:'idle',emote:null};
}

test('V21: turn target and world command with two actors on exactly the same spot',()=>{
  const ctx = scene();
  const cast = new THREE.Group();
  cast.name = 'character';
  for (const name of ['her','him']) cast.add(Object.assign(new THREE.Group(),{name}));
  ctx.scene.add(cast);
  const player = ctx.player = {...peer('him'),active:true};
  const remote = peer('her');
  const orbit = follow(ctx), stage = motion(ctx,cast,false);
  orbit.reset();
  orbit.update(0,player.position,player.yaw,false);
  const trace = [];
  for (let frame=1;frame<=60;frame++) {
    const {other} = stage.update(player,remote,undefined,0,dt,ctx.uniforms.uTime.value);
    const command = orbit.steer(-4.35,0,false,false);
    const yaw = orbit.yaw(), target = yaw+Math.PI/2;
    const east = -Math.cos(yaw)*command.right, north = Math.sin(yaw)*command.right;
    trace.push([frame,player.yaw,other.x,other.z,target,east,north]);
    if (command.right) break;
    player.yaw += command.turn*dt*2.7;
    ctx.uniforms.uTime.value += dt;
    orbit.update(dt,player.position,player.yaw,false);
  }
  if (process.env.CT_TRACE) {
    console.log('frame yaw otherX otherZ target moveX moveZ');
    for (const row of trace) console.log(row.map(value=>+value.toFixed(4)).join(' '));
  }
  assert.ok(trace.every(row=>Math.abs(shortest(row[4]-trace[0][4]))<.001),'held target drifted');
  assert.ok(trace.length*dt<.25 && trace.at(-1)[5]<-4.3);
});

test('V21: shared tree 667x375, both roles and directions, walk/run/sprint, home and finale',async context=>{
  const {ctx,hud,button,zone,tick,cues} = await session(context,true);
  const partner = await session(context);
  const stage = motion(ctx,ctx.scene.getObjectByName('character'),false);
  const times = [];
  for (const role of ['her','him']) for (const after of [false,true]) {
    button(role).click();
    partner.button(role==='her'?'him':'her').click();
    const remote = partner.ctx.player;
    for (const direction of [-1,1]) for (const pace of ['walk','run','sprint']) {
      partner.ctx.emit('net:partner',null);
      partner.button('home').click();
      if (after) {
        ctx.emit('mode:change',{mode:'story'});
        for (const phase of ['finale','intro','reveal','explore']) ctx.emit('story:phase',{phase});
        ctx.emit('mode:change',{mode:'walk'});
      } else {
        ctx.emit('net:partner',remote);
        button('home').click();
      }
      const player = ctx.player;
      const frame = ()=>{
        tick();
        partner.tick();
        partner.ctx.emit('net:partner',player);
        ctx.emit('net:partner',remote);
        stage.update(player,remote,undefined,0,dt,ctx.uniforms.uTime.value);
      };
      frame(); frame();
      const start = player.position.clone();
      const resident = remote.position.clone();
      cues.length = 0;
      touch(zone,'down',1,108,279);
      touch(zone,'move',1,108+direction*(pace==='walk'?24:62),279);
      if (pace==='sprint') touch(button('sprint'),'down',2,529,318);
      let first = Infinity;
      const frames = [];
      const proof = process.env.CT_SEQUENCE && !after && role==='her' && pace==='run' && direction===-1;
      const projection = proof && await import('./proof.mjs');
      for (let index=1;index<=90;index++) {
        frame();
        if ((player.position.x-start.x)*direction>.001) first = Math.min(first,index*dt);
        if (proof && [1,7,15,65].includes(index)) {
          const label = 'Cần trái   x = '+player.position.x.toFixed(2)+' m';
          frames.push(projection.snapshot(ctx,hud,button('sprint'),label));
        }
      }
      if (proof) await projection.save('shared-667',frames);
      const label = [role,after?'finale':'home',direction,pace].join(' ');
      assert.ok(first<.25,label+': first='+first+', yaw='+player.yaw+', x='+player.position.x);
      assert.deepEqual(cues.map(cue=>cue.clip),['start'],label);
      assert.ok((player.position.x-start.x)*direction>1 && Math.abs(player.position.z-start.z)<.01,label);
      assert.ok(start.distanceTo(resident)>=.7,label+': occupied spawn '+start.x+' / '+resident.x);
      assert.ok(resident.equals(remote.position),label+': moved idle partner');
      times.push(first);
      touch(zone,'up',1,108,279);
      if (pace==='sprint') touch(button('sprint'),'up',2,529,318);
    }
  }
  console.log('V21 cases, first step min/max ms',times.length,Math.min(...times)*1000,Math.max(...times)*1000);
});

test('V21: simultaneous spawn, delayed pose, blocked side and leaving the room',async context=>{
  const {ctx,button,tick} = await session(context);
  button('him').click();
  const remote = peer('him');
  const track = new Track();
  track.push({...remote,age:0},100);
  ctx.world.addBox(.6,6.7,1.2,7.3,3);
  tick();
  ctx.emit('net:partner',track.read(220));
  const position = ctx.player.position;
  assert.ok(position.x<-.7 && position.distanceTo(remote.position)<1.2);
  assert.deepEqual(remote.position.toArray(),[0,0,7]);
  ctx.emit('net:partner',null);
  button('home').click();
  assert.deepEqual(position.toArray(),[0,0,7]);
  remote.position.x = .42;
  ctx.emit('net:partner',remote);
  assert.deepEqual(position.toArray(),[0,0,7]);
});

test('V21: a blocked boom never steers the view by itself; deliberate drag does',()=>{
  const ctx = scene(), orbit = follow(ctx);
  const cast = new THREE.Group(), body = new THREE.Group();
  cast.name = 'character'; body.name = 'him'; cast.add(body); ctx.scene.add(cast);
  const player = ctx.player = {...peer('him'),active:true};
  orbit.reset();
  orbit.update(0,player.position,player.yaw,false);
  orbit.steer(-4.35,0,false,false);
  body.position.set(0,0,7.8);
  orbit.update(dt,player.position,player.yaw,false);
  assert.ok(Math.abs(ctx.camera.position.x)<.05);
  orbit.steer(-4.35,0,false,false);
  assert.equal(orbit.yaw(),Math.PI);
  orbit.orbit(100,0);
  for (let index=0;index<8;index++) orbit.update(dt,player.position,player.yaw,false);
  orbit.steer(-4.35,0,false,false);
  assert.ok(Math.abs(orbit.yaw()-Math.PI)>.1);
});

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

test('CT5: a companion anticipates only its own tall step and resets on respawn',async ()=>{
  const { companion } = await import('../../src/social/companion.ts');
  for (const hz of [20,60,120]) for (const rise of [0,.16,.47]) {
    const world = new World();
    world.groundHeight = (_east,south)=>south<2 ? rise : 0;
    const guide = companion({world},false), player = new THREE.Vector3(0,0,7);
    let previous = true, jumps = 0, loading = false, peak = 0;
    for (let frame=0;frame<3*hz;frame++) {
      player.z -= 4.2/hz;
      player.y = .9*Math.max(0,Math.sin(frame*2*Math.PI/hz));
      const buddy = guide.update(player,Math.PI,1/hz);
      if (buddy.anticipation>0) loading = true;
      if (previous && !buddy.grounded) jumps++;
      if (buddy.position.z>3.3) assert.equal(buddy.position.y,0);
      peak = Math.max(peak,buddy.position.y);
      previous = buddy.grounded;
    }
    assert.equal(loading,rise>.35);
    assert.equal(jumps,Number(rise>.35));
    assert.equal(previous,true);
    assert.equal(guide.position.y,rise);
    if (rise>.35) assert.ok(peak>.88 && peak<.92);
    guide.reset();
    assert.equal(guide.update(player.set(0,0,7),0,1/hz).vertical,0);
  }
});

test('CT5: second player leads the same 844x390 course and jumps independently',async context=>{
  const {loadLocal,run} = await import('./feel.mjs');
  const route = await session(context,false,ctx=>loadLocal(ctx,context,1));
  route.ctx.player.character = 'him';
  await run(route,touch,context);
});

for (const tier of [0,1,2]) test('CT4: 844x390 touch, VRM soles, pivot, jump, tier '+tier,async context=>{
  const {loadLocal,run} = await import('./feel.mjs');
  await run(await session(context,false,ctx=>loadLocal(ctx,context,tier)),touch,context);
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
  tick(3);
  assert.equal(player.position.y,0);
  tick(6);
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
  turn('KeyD',48,180,720);
  assert.ok(player.velocity.length()>5.5);
  input(window,'keydown',{code:'KeyD'});
  tick(30);
  assert.ok(Math.abs(camera.position.z-player.position.z)>3);
  tick(420);
  assert.ok(Math.abs(camera.position.z-player.position.z)<.08);
  assert.ok(player.velocity.x > 5.5 && Math.abs(player.velocity.z)<.01);
  input(window,'keyup',{code:'KeyD'});
  tick();
  const clips = cues.map(cue=>cue.clip);
  assert.deepEqual(clips,['start','stop','turn180','start','pivot','stop']);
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
  assert.ok(Math.abs(reach()-1.65)<.02);
  touch(canvas,'move',2,445,180);
  tick(60);
  assert.ok(Math.abs(reach()-4.3)<.03);
  touch(canvas,'move',2,408,180);
  touch(canvas,'up',2,408,180);
  touch(canvas,'up',1,340,180);
  tick(60);
  assert.ok(Math.abs(reach()-5.85)<.04);
});

test('667x375: boom snaps in at walls, eases out slowly, ignores the partner and thin props, waits 2.5 s before following',()=>{
  const ctx = scene();
  const cast = new THREE.Group(), partner = new THREE.Group();
  cast.name = 'character'; partner.name = 'him'; cast.add(partner); ctx.scene.add(cast);
  const position = new THREE.Vector3(0,0,7);
  ctx.player = {position,active:true,character:'her',yaw:Math.PI,velocity:new THREE.Vector3()};
  const orbit = follow(ctx);
  let inside = 0, maxOut = 0, previous = 0;
  const frame = (moving=false,heading=Math.PI) => {
    ctx.uniforms.uTime.value += dt;
    const distance = orbit.update(dt,position,heading,moving);
    const resolved = ctx.world.resolve(ctx.camera.position.x,ctx.camera.position.z,ctx.camera.position.y,.2);
    if (Math.hypot(resolved.x-ctx.camera.position.x,resolved.z-ctx.camera.position.z) > .001) inside++;
    if (previous) maxOut = Math.max(maxOut,distance-previous);
    previous = distance;
    return distance;
  };
  orbit.reset(); orbit.update(0,position,Math.PI,false);
  ctx.world.addBox(-1,8.4,1,10,3);
  const wall = frame();
  assert.ok(wall >= .5 && ctx.camera.position.z < 8.25, 'wall '+wall);
  assert.ok(Math.abs(ctx.camera.position.x) < .001, 'boom does not swing sideways');
  ctx.world.colliders.length = 0;
  const next = frame();
  assert.ok(next > wall && next < wall+.1, 'eases out '+next);
  for (let index=0;index<240;index++) frame();
  assert.ok(Math.abs(previous-4.3) < .05, 'back to walk distance '+previous);
  assert.ok(maxOut < .08, 'no outward pop '+maxOut);
  ctx.world.addCircle(0,8.2,.12,2.4);
  partner.position.set(0,0,8.6);
  const lamp = frame();
  assert.ok(lamp > 4.2, 'thin post and partner do not shove the lens '+lamp);
  ctx.world.colliders.length = 0;
  orbit.reset(); orbit.update(0,position,Math.PI,false);
  for (let index=0;index<120;index++) frame(true,Math.PI/2);
  assert.ok(Math.abs(ctx.camera.position.x) < .02, 'no follow before 2.5 s');
  for (let index=0;index<240;index++) frame(true,Math.PI/2);
  assert.ok(ctx.camera.position.x < -1, 'soft follow after 2.5 s');
  assert.equal(inside,0,`camera inside geometry for ${inside} frames`);
});

test('camera pitch stays in the phone-safe envelope at 844x390 and 932x430',()=>{
  for (const aspect of [844/390,932/430]) {
    const ctx = scene();
    ctx.camera.aspect = aspect;
    ctx.camera.updateProjectionMatrix();
    const position = new THREE.Vector3(0,0,7);
    ctx.player = {position,active:true,character:'her',yaw:Math.PI,velocity:new THREE.Vector3()};
    const orbit = follow(ctx);
    const frame = () => {
      ctx.uniforms.uTime.value += dt;
      orbit.update(dt,position,Math.PI,false);
    };
    orbit.reset();
    orbit.orbit(0,10000);
    for (let index=0;index<60;index++) frame();
    let direction = ctx.camera.getWorldDirection(new THREE.Vector3());
    let pitch = THREE.MathUtils.radToDeg(Math.asin(-direction.y));
    assert.ok(pitch >= -28.01 && pitch <= 62.01,`${aspect} low pitch ${pitch}`);
    orbit.orbit(0,-10000);
    for (let index=0;index<60;index++) frame();
    direction = ctx.camera.getWorldDirection(direction);
    pitch = THREE.MathUtils.radToDeg(Math.asin(-direction.y));
    assert.ok(pitch >= -28.01 && pitch <= 62.01,`${aspect} high pitch ${pitch}`);
    assert.ok(ctx.camera.position.distanceTo(position) >= .5);
  }
});

test('CT4: physical timing at 30, 60 and 120 Hz',()=>{
  for (const hz of [30,60,120]) {
    const position = new THREE.Vector3(), motor = locomotion(new World(),position,true);
    motor.spawn();
    const tick = (speed,jump=false)=>motor.advance(1/hz,0,speed,jump);
    for (const speed of [1.6,0,4.2,0,6,0]) {
      const start = motor.velocity.z;
      let previous = start, ticks = 0;
      while (Math.abs(previous-speed)>1e-6 && ticks<hz) {
        const current = tick(speed).speed;
        assert.ok((speed-start)*(current-previous)>0 && current<=Math.max(start,speed)+1e-6);
        previous = current;
        ticks++;
      }
      const target = speed===0 ? .12 : speed===1.6 ? .18 : speed===4.2 ? .205 : .22;
      assert.ok(Math.abs(ticks/hz-target)<=1/hz);
    }
    let peak=0,launch=0,landing=0;
    for(let frame=1;frame<=hz;frame++) {
      const step = tick(0,frame===1);
      if (step.jumped) launch = frame/hz;
      peak = Math.max(peak,position.y);
      if (launch && step.grounded) { landing=frame/hz; break; }
    }
    assert.ok(Math.abs(launch-.06)<1/hz && peak>.897 && peak<=.900001);
    assert.ok(Math.abs(landing-(.06+.32+.32/Math.sqrt(1.6)))<1/hz);
    console.log('CT4 Hz, launch s, peak m, landing s',hz,launch,peak,landing);
  }
});

test('coyote and buffered jump windows, snap down steps, head-on prop slide',()=>{
  for (const wait of [.09,.11]) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position);
    body.spawn();
    world.groundHeight = () => -1;
    assert.ok(!body.advance(.01,0,0,false).grounded);
    for (let frame=0;frame<Math.round(wait*100);frame++) body.advance(.01,0,0,false);
    assert.equal(body.advance(.01,0,0,true).jumped,wait < .1);
  }
  for (const wait of [.11,.13]) {
    const world = new World(), position = new THREE.Vector3(), body = locomotion(world,position,true);
    body.spawn();
    const launches = [];
    const landing = Math.ceil((.06+.32+.32/Math.sqrt(1.6))*100);
    for (let frame=0;frame<landing+10;frame++) {
      const press = frame===0 || frame===landing-Math.round(wait*100);
      if (body.advance(.01,0,0,press).jumped) launches.push(frame+1);
    }
    assert.deepEqual(launches,wait<.12 ? [6,landing+6] : [6]);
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
