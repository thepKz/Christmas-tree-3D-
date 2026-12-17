import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { World } from '../core/world.ts';
import { locomotion } from '../character/physics.ts';

registerHooks({
  resolve(specifier,context,next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.css') && !specifier.endsWith('.ts')) specifier += '.ts';
    return next(specifier,context);
  },
  load(url,context,next) {
    if (url.endsWith('.css')) return { format:'module', source:'', shortCircuit:true };
    return next(url,context);
  },
});
const { doors, thresholds } = await import('./doors.ts');
const { layout, register } = await import('./layout.ts');
const { loadRoom } = await import('./rooms.ts');
const folder = process.env.L_MODELS || 'public/models/village';
const native = globalThis.fetch;
globalThis.self = globalThis;
globalThis.ProgressEvent = class { constructor(type,options) { Object.assign(this,{type},options); } };
globalThis.createImageBitmap = async blob => ({width:1,height:1,blob});
class Control extends EventTarget {
  style = {};
  matches() { return false; }
  setAttribute(name,value) { this[name] = value; }
  remove() { this.removed = true; }
  getContext() { return { drawImage() {} }; }
}

function fixture(run, tier=1, real=false) {
  const elements = [], events = [], requests = [], prints = [];
  globalThis.HTMLElement = Control;
  globalThis.window = new EventTarget();
  globalThis.document = {createElement:() => new Control(),body:{append:(...nodes) => elements.push(...nodes)}};
  run.mock.method(THREE.TextureLoader.prototype,'loadAsync',async () => new THREE.Texture());
  run.mock.method(THREE.ImageLoader.prototype,'loadAsync',async path => {
    prints.push(path);
    return {width:600,height:400};
  });
  const scene = new THREE.Scene(), group = new THREE.Group(), actor = new THREE.Group(), hidden = new THREE.Group();
  actor.name = 'character';
  hidden.visible = false;
  scene.add(group,actor,hidden);
  run.mock.method(globalThis,'fetch',async (request,options) => {
    const url = request.url ?? String(request);
    if (url.startsWith('blob:')) return native(request,options);
    if (options?.method === 'HEAD') requests.push(url);
    if (!real) return new Response(null,{status:404});
    const path = folder+'/'+url.split('/').at(-1);
    return new Response(options?.method==='HEAD' ? null : readFileSync(path),{headers:{'content-type':'model/gltf-binary'}});
  });
  const world = new World(), position = new THREE.Vector3(), motion = locomotion(world,position);
  const maps = {uTime:{value:0},uWind:{value:.2},uReveal:{value:1},timber:{value:new THREE.Texture()},wreath:{value:new THREE.Texture()}};
  const ctx = {world,scene,quality:{tier},player:{active:true,position,velocity:motion.velocity},bus:new EventTarget(),
    base:'https://offline.invalid/public/',uniforms:maps,config:{memories:[{type:'video'},{type:'video',poster:'still.jpg'},{type:'image',src:'pair.jpg'}]},
    renderer:{getRenderTarget:()=>null,setRenderTarget() {},render() { assert.equal(actor.visible,false); }},
    emit(name,detail) { events.push([name,detail.name]); },
  };
  for (const type of ['world:enter','world:exit']) ctx.bus.addEventListener(type,event => events.push([type,event.detail.house]));
  const sites = layout(tier), models = new Map(sites.map(site=>[site.kind,{}]));
  const entries = thresholds(sites,models);
  register(world,sites,[],models);
  const terrain = world.groundHeight, exterior = world.colliders.slice();
  const controls = doors(ctx,group,sites,models,maps);
  const [button,veil] = elements;
  function frame(count=1) {
    for (let step=0; step<count; step++) { maps.uTime.value += .05; controls.update(.05); }
  }
  function aim(door,offset) {
    position.set(0,0,door.depth+offset).applyMatrix4(door.site.matrix);
    frame();
  }
  function press(repeat=false) {
    return !window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyE',repeat}));
  }
  async function settle() {
    for (let step=0;step<120 && !veil.hidden;step++) {
      await new Promise(resolve=>setImmediate(resolve));
      frame();
    }
    assert.ok(veil.hidden);
    frame();
  }
  function outside(door) {
    assert.deepEqual(world.colliders,exterior);
    assert.equal(world.groundHeight,terrain);
    assert.ok(group.visible && actor.visible && !hidden.visible);
    assert.ok(position.distanceTo(door.point)<1.51);
    const free = world.resolve(position.x,position.z,position.y,.276);
    assert.ok(Math.hypot(position.x-free.x,position.z-free.z)<.001);
  }
  return {ctx,controls,scene,group,entries,button,veil,position,motion,maps,frame,aim,press,settle,outside,requests,events,prints};
}

for (const tier of [0,1,2]) test(`ring doors, touch, E, cache, escape and restore (tier ${tier})`,async run => {
  const {ctx,controls,scene,group,entries,button,veil,position,motion,frame,aim,press,settle,outside,requests,events,prints} = fixture(run,tier);
  assert.equal(requests.length,0);
  assert.equal(entries.length,3);
  for (const [index,door] of entries.entries()) {
    assert.ok(door.site.center.length()<24);
    aim(door,1.51);
    assert.ok(button.hidden && !press());
    aim(door,1.35);
    const landing = ctx.world.resolve(position.x,position.z,position.y,.276);
    assert.ok(Math.hypot(landing.x-position.x,landing.z-position.z)<.001);
    assert.ok(!button.hidden);
    assert.ok(press(true) && veil.hidden);
    if (index===1) button.dispatchEvent(new Event('click'));
    else assert.ok(press());
    frame(4);
    assert.equal(veil['aria-busy'],'true');
    assert.ok(!veil.hidden && group.visible);
    await settle();
    const room = scene.children.find(child=>child.name.startsWith('interior_'));
    assert.ok(room.getObjectByName('handmade'));
    assert.ok(room.getObjectByName('memory-print'));
    assert.ok(room.getObjectByName('hearth-sparks'));
    assert.ok(!group.visible && button.hidden);
    assert.ok(ctx.world.colliders.every(item=>item.tag.startsWith('col_')));
    assert.deepEqual(events.slice(-2),[['world:enter',door.house],['sound:sfx','fire']]);
    const exit = room.getObjectByName('exit_door').getWorldPosition(new THREE.Vector3());
    const forward = exit.sub(position).normalize();
    for (let tick=0;tick<18;tick++) motion.advance(1/60,forward.x*2,forward.z*2,false);
    frame();
    assert.ok(!button.hidden);
    assert.equal(button.textContent,'Ra quảng trường');
    press();
    await settle();
    outside(door);
    assert.deepEqual(events.at(-1),['world:exit',door.house]);
    assert.equal(motion.velocity.lengthSq(),0);
    press();
    await settle();
    assert.ok(room.parent===scene);
    position.setScalar(index===0 ? NaN : 70);
    frame();
    outside(door);
  }
  assert.equal(requests.length,3);
  assert.ok(prints.some(path=>path.endsWith('gift/still.jpg')));
  assert.ok(prints.every(path=>!path.includes('undefined')));
  controls.dispose();
  assert.ok(button.removed && veil.removed && !press());
});

test('return to story during load cannot re-enter; a failed snapshot leaves a safe landing',async run => {
  const {ctx,entries,aim,press,settle,outside,events,controls} = fixture(run);
  aim(entries[0],1.35);
  press();
  ctx.bus.dispatchEvent(new CustomEvent('mode:change',{detail:{mode:'story'}}));
  await settle();
  assert.equal(events.length,0);
  ctx.renderer.render = () => { throw new Error('context lost'); };
  press();
  await settle();
  outside(entries[0]);
  assert.equal(events.length,0);
  controls.dispose();
});

test('timeout includes HEAD, no active player cannot enter',async run => {
  const {ctx,entries,aim,press,button,controls,maps} = fixture(run);
  ctx.player.active = false;
  aim(entries[0],1.35);
  assert.ok(button.hidden && !press());
  run.mock.method(globalThis,'fetch',()=>new Promise(()=>{}));
  const timer = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(fn,ms)=>timer(fn,ms===4800?5:ms));
  const room = await loadRoom(ctx,entries[0],maps);
  assert.ok(room.model.name==='handmade');
  room.dispose();
  controls.dispose();
});

test('GLB: spawn, exit, UV2, fireplace and mounted prints',{
  skip:!process.env.L_MODELS && !existsSync(folder+'/interior_01.glb'),
},async run => {
  const {ctx,entries,maps,controls} = fixture(run,2,true);
  const timer = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(fn,ms)=>timer(fn,ms).unref());
  for (const door of entries) {
    const room = await loadRoom(ctx,door,maps);
    assert.notEqual(room.model.name,'handmade');
    assert.ok(room.contains(room.spawn) && room.spawn.distanceTo(room.exit)>1.5);
    assert.ok(room.fires.length && room.photos.length && room.colliders.length>=4);
    assert.ok(room.root.getObjectByName('memory-print'));
    let gi = false;
    room.model.traverse(node=>{
      if (node.name.startsWith('col_')) assert.equal(node.visible,false);
      if (node.material?.name==='room_gi') gi = node.material.emissiveMap?.channel===1 && !!node.geometry.attributes.uv1;
    });
    assert.ok(gi);
    room.dispose();
  }
  controls.dispose();
});
