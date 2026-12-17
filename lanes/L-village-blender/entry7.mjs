import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import * as THREE from 'three';

registerHooks({resolve(specifier, context, next) {
  if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.css') && !specifier.endsWith('.ts')) specifier += '.ts';
  return next(specifier, context);
}, load(url, context, next) {
  if (url.endsWith('.css')) return {format:'module',source:'',shortCircuit:true};
  return next(url, context);
}});
const root = pathToFileURL(resolve(process.argv[2] || '.', 'src') + '/');
const { layout, register } = await import(new URL('village/layout.ts', root));
const { doors, thresholds } = await import(new URL('village/doors.ts', root));
const { World } = await import(new URL('core/world.ts', root));
const { mountPrompts } = await import(new URL('ui/prompts.ts', root));
class Control extends EventTarget {
  style = {}; dataset = {}; hidden = false; classList = {add(){},remove(){},toggle(){}};
  setAttribute(key,value) { this[key] = value; }
  removeAttribute(key) { delete this[key]; }
  append() {} remove() {} replaceChildren() {}
}
globalThis.HTMLElement = Control;
globalThis.window = new EventTarget();
let idle;
window.requestIdleCallback = callback => { idle = callback; return 1; };
window.cancelIdleCallback = () => { idle = undefined; };
globalThis.document = { createElement: () => new Control(), querySelector: () => null, querySelectorAll: () => [], body: new Control() };
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.self = globalThis;
globalThis.ProgressEvent = class { constructor(type, fields) { Object.assign(this, {type}, fields); } };
globalThis.createImageBitmap = async blob => ({width:1,height:1,blob});
const native = globalThis.fetch;
const bandwidth = 1600000 / 8, latency = 150;
let bytes = 0, available = 0;
const requests = [];
globalThis.fetch = async (request, options) => {
  const url = new URL(request.url ?? request);
  if (url.protocol === 'blob:') return native(request,options);
  const name = url.pathname.split('/').pop();
  const data = readFileSync('public/models/village/' + name);
  requests.push(name);
  await wait(latency);
  const stream = new ReadableStream({async pull(controller) {
    const chunk = data.subarray(this.sent || 0,(this.sent || 0) + 16384);
    if (!chunk.length) { controller.close(); return; }
    available = Math.max(available,performance.now()) + chunk.length / bandwidth * 1000;
    await wait(available-performance.now());
    controller.enqueue(chunk);
    bytes += chunk.length;
    this.sent = (this.sent || 0) + chunk.length;
  }});
  return new Response(stream,{headers:{'content-type':name.endsWith('.webp')?'image/webp':'model/gltf-binary'}});
};
const scene = new THREE.Scene(), group = new THREE.Group(), position = new THREE.Vector3();
scene.add(group);
const sites = layout(1), models = new Map(sites.map(site => [site.kind,{}]));
const entries = thresholds(sites,models);
const door = entries.find(item=>item.house==='house_'+(process.argv[3] || '01'));
const maps = {uTime:{value:0},uWind:{value:.2},uReveal:{value:1},timber:{value:new THREE.Texture()},wreath:{value:new THREE.Texture()}};
const ctx = {scene,world:new World(),camera:new THREE.PerspectiveCamera(43,667/375,.05,400),quality:{tier:1},
  player:{active:true,position,velocity:new THREE.Vector3()},bus:new EventTarget(),base:'https://offline.invalid/',uniforms:maps,config:{memories:[]},
  renderer:{getRenderTarget:()=>null,setRenderTarget(){},render(){}},emit(){}};
register(ctx.world,sites,[],models);
const prompts = new AbortController();
mountPrompts(ctx,prompts.signal);
const controls = doors(ctx,group,sites,models,maps);
const approach = distance => {
  position.copy(door.point).addScaledVector(new THREE.Vector3(0,0,1).transformDirection(door.site.matrix),distance);
  ctx.player.velocity.copy(door.point).sub(position).normalize();
  controls.update(.016);
};
let entered = false;
ctx.bus.addEventListener('world:enter',()=>{ entered = true; });
const start = performance.now();
const warm = process.argv[4] === 'idle';
if (warm) {
  approach(14.99);
  assert.equal(typeof idle,'function');
  idle();
  await wait(3200);
}
approach(1.35);
const press = performance.now();
window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyE'}));
while (!entered && performance.now()-press < 7100) {
  await wait(16);
  controls.update(.016);
}
const end = performance.now();
assert(entered && scene.getObjectByName('spawn_in') && !scene.getObjectByName('handmade'));
assert.equal(requests.filter(name=>name.endsWith('.glb')).length,1);
console.log(door.house, warm ? 'idle' : 'direct', requests, bytes, 'bytes', Math.round(end-press),'ms E->enter', Math.round(end-start),'ms total');
controls.dispose();
prompts.abort();
