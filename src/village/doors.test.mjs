import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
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
    if (url.endsWith('/props/craft.ts')) return {format:'module',shortCircuit:true,
      source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})};
    return next(url,context);
  },
});
const { doors, thresholds } = await import('./doors.ts');
const { mountPrompts } = await import('../ui/prompts.ts');
const { clearApproaches } = await import('./doorView.ts');
const { layout, register } = await import('./layout.ts');
const { loadRoom } = await import('./rooms.ts');
const folder = process.env.L_MODELS || 'public/models/village';
const native = globalThis.fetch;
globalThis.self = globalThis;
globalThis.ProgressEvent = class { constructor(type,options) { Object.assign(this,{type},options); } };
globalThis.createImageBitmap = async blob => ({width:1,height:1,blob});
class Control extends EventTarget {
  style = {setProperty(key,value) {this[key]=value;}};
  dataset = {};
  removeAttribute(name) { delete this[name]; }
  matches() { return false; }
  setAttribute(name,value) { this[name] = value; }
  remove() { this.removed = true; }
  getContext() { return { drawImage() {}, strokeText() {}, fillText() {} }; }
}

function fixture(run, tier=1, real=false) {
  const elements = [], events = [], requests = [], prints = [];
  globalThis.HTMLElement = Control;
  globalThis.window = new EventTarget();
  const hud = new Control();
  globalThis.MutationObserver = class { observe() {} disconnect() {} };
  globalThis.document = {
    createElement:() => new Control(), querySelectorAll:() => [], body:{append:(...nodes) => elements.push(...nodes)},
    querySelector:selector => selector === '.walk-controls' || hud.hidden ? hud : null,
  };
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
    const method = options?.method ?? request.method ?? 'GET';
    requests.push({method,url});
    if (!real) return new Response(null,{status:404});
    const filename = url.split('/').at(-1);
    const path = filename==='villagers.glb' ? 'public/textures/village/villagers.glb'
      : (url.includes('/models/village/') ? folder : 'public/models')+'/'+filename;
    if (!existsSync(path)) return new Response(null,{status:404});
    return new Response(method==='HEAD' ? null : readFileSync(path),{headers:{'content-type':'model/gltf-binary'}});
  });
  const world = new World(), position = new THREE.Vector3(), motion = locomotion(world,position);
  const maps = {uTime:{value:0},uWind:{value:.2},uReveal:{value:1},timber:{value:new THREE.Texture()},wreath:{value:new THREE.Texture()}};
  const ctx = {world,scene,camera:new THREE.PerspectiveCamera(43,844/390,.05,400),quality:{tier},player:{active:true,position,velocity:motion.velocity,character:'her'},bus:new EventTarget(),
    base:'https://offline.invalid/public/',uniforms:maps,config:{memories:[{type:'video'},{type:'video',poster:'still.jpg'},{type:'image',src:'pair.jpg'}]},
    renderer:{getRenderTarget:()=>null,setRenderTarget() {},render() { assert.equal(actor.visible,false); }},
    emit(name,detail) { events.push([name,detail.name]); },
  };
  for (const type of ['world:enter','world:exit']) ctx.bus.addEventListener(type,event => events.push([type,event.detail.house]));
  const sites = layout(tier), models = new Map(sites.map(site=>[site.kind,{}]));
  const entries = thresholds(sites,models);
  register(world,sites,[],models);
  const terrain = world.groundHeight, exterior = world.colliders.slice();
  const prompts = new AbortController();
  mountPrompts(ctx,prompts.signal);
  run.after(() => prompts.abort());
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
  return {ctx,controls,scene,group,entries,button,veil,position,motion,maps,frame,aim,press,settle,outside,requests,events,prints,hud};
}

for (const tier of [0,1,2]) test(`ring doors, touch, E, cache, escape and restore (tier ${tier})`,async run => {
  const {ctx,controls,scene,group,entries,button,veil,position,motion,frame,aim,press,settle,outside,requests,events,prints} = fixture(run,tier);
  assert.equal(requests.length,0);
  assert.equal(entries.length,8);
  assert.equal(entries.find(door=>door.house==='house_08').site.kind,'church');
  for (const [index,door] of entries.entries()) {
    assert.ok(door.site.center.length()<(door.site.kind==='church'?39:24));
    aim(door,1.51);
    assert.ok(button.hidden && !press());
    aim(door,1.35);
    const landing = ctx.world.resolve(position.x,position.z,position.y,.276);
    assert.ok(Math.hypot(landing.x-position.x,landing.z-position.z)<.001);
    assert.ok(!button.hidden);
    assert.match(button.ariaLabel,/^Vào /);
    assert.equal(button.dataset.kind,'door');
    assert.equal(button['aria-keyshortcuts'],'E');
    assert.ok(press(true) && veil.hidden);
    if (index===1) button.dispatchEvent(new Event('click'));
    else assert.ok(press());
    frame(4);
    assert.equal(veil['aria-busy'],'true');
    assert.ok(!veil.hidden && group.visible);
    await settle();
    assert.deepEqual(requests[index],{method:'GET',url:`${ctx.base}models/village/interior_${door.house.slice(-2)}.glb`});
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
    assert.equal(button.ariaLabel,'Ra quảng trường');
    assert.equal(button.dataset.kind,'door');
    press();
    await settle();
    outside(door);
    assert.deepEqual(events.at(-1),['world:exit',door.house]);
    assert.equal(motion.velocity.lengthSq(),0);
    press();
    await settle();
    assert.ok(room.parent===scene);
    assert.equal(requests.length,index+1);
    position.setScalar(index===0 ? NaN : 70);
    frame();
    outside(door);
  }
  assert.equal(requests.length,8);
  assert.ok(prints.some(path=>path.endsWith('gift/still.jpg')));
  assert.ok(prints.every(path=>!path.includes('undefined')));
  controls.dispose();
  assert.ok(button.hidden && button.inert && button.disabled && veil.removed && !press());
});

test('V18: keep the exit sightline clear only for the obstructed render, in either role',async run => {
  const {ctx,entries,scene,button,position,aim,press,settle,controls,outside,frame} = fixture(run,1,true);
  const timeout = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(callback,delay)=>timeout(callback,delay).unref());
  const {camera,renderer,player} = ctx;
  const cast = scene.getObjectByName('character');
  const her = new THREE.Group(), him = new THREE.Group();
  her.name = 'her';
  him.name = 'him';
  cast.add(her,him);
  camera.aspect = 667/375;
  for (const [index,door] of entries.entries()) {
    aim(door,1.35);
    assert.ok(press());
    await settle();
    const exit = scene.getObjectByName('exit_door');
    const doorway = exit.getWorldPosition(new THREE.Vector3());
    position.sub(doorway).setLength(1.4).add(doorway);
    frame();
    assert.equal(button.ariaLabel,'Ra quảng trường');
    const [lead,buddy] = index%2 ? [him,her] : [her,him];
    player.character = lead.name;
    lead.position.copy(position);
    const front = new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),index*Math.PI/4);
    const side = new THREE.Vector3(-front.z,0,front.x);
    function draw(across,depth,expected,boom=1.1) {
      camera.position.copy(position).addScaledVector(front,-boom);
      camera.position.y += 1.54;
      camera.lookAt(position.clone().add(new THREE.Vector3(0,1.45,0)));
      buddy.position.copy(position).addScaledVector(front,depth).addScaledVector(side,across);
      const original = buddy.position.clone(), visible = buddy.visible;
      scene.onBeforeRender(renderer,scene,camera,null);
      assert.equal(buddy.visible,expected,door.house);
      assert.equal(lead.visible,boom>2.32);
      scene.onAfterRender(renderer,scene,camera,null);
      assert.equal(buddy.visible,visible);
      assert.deepEqual(buddy.position,original);
    }
    draw(-.06,.76,false);
    draw(.01,.72,false);
    draw(1,.76,true);
    draw(0,-.8,true);
    draw(0,2.2,true);
    draw(0,-2,false,2.8);
    const threshold = position.clone();
    position.sub(doorway).setLength(2.6).add(doorway);
    draw(0,.76,true);
    position.copy(threshold);
    buddy.visible = false;
    draw(0,.72,false);
    buddy.visible = true;
    assert.ok(!button.hidden && press());
    await settle();
    assert.ok(lead.visible && buddy.visible);
    outside(door);
  }
  controls.dispose();
});

test('hidden walk HUD blocks interaction; camera clears wreath, particles and beams then returns',async run => {
  const {ctx,entries,scene,button,group,aim,press,settle,controls,hud,position,frame} = fixture(run);
  const {camera} = ctx;
  const lead = new THREE.Group();
  lead.name = 'her';
  const dormant = new THREE.Group();
  dormant.visible = false;
  scene.add(dormant);
  scene.getObjectByName('character').add(lead);
  const active = scene.onBeforeRender;
  aim(entries[0],1.35);
  hud.hidden = true;
  frame();
  assert.ok(button.hidden && !press());
  hud.hidden = false;
  frame();
  assert.ok(press());
  await settle();
  assert.equal(camera.fov,60);
  function render(distance,height) {
    lead.visible = group.visible = dormant.visible = true;
    camera.position.copy(position).add(new THREE.Vector3(0,height,distance));
    camera.lookAt(position.clone().add(new THREE.Vector3(0,1.09,0)));
    scene.onBeforeRender(ctx.renderer,scene,camera,null);
    assert.ok(!group.visible && !dormant.visible);
  }
  render(1.29,1.34);
  assert.equal(camera.position.z,position.z);
  assert.ok(!lead.visible && Math.abs(camera.position.y-position.y-1.49)<.001);
  render(2.13,1.3);
  assert.ok(!lead.visible);
  render(2.8,1.6);
  assert.ok(lead.visible);
  render(2.5,3.6);
  assert.ok(camera.position.y<=position.y+2.281);
  ctx.bus.dispatchEvent(new CustomEvent('mode:change',{detail:{mode:'story'}}));
  assert.ok(group.visible && !dormant.visible && camera.fov===43);
  controls.dispose();
  assert.notEqual(scene.onBeforeRender,active);
});

test('door, street and pond clearances and the centre ice are reversible',async run => {
  const {scene,entries,controls} = fixture(run);
  const fir = new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),4);
  fir.name = 'Fir: needles';
  const first = new THREE.Matrix4().setPosition(entries[0].point);
  fir.setMatrixAt(0,first);
  fir.setMatrixAt(1,new THREE.Matrix4());
  fir.setMatrixAt(2,new THREE.Matrix4().setPosition(30,1,-11));
  fir.setMatrixAt(3,new THREE.Matrix4().setPosition(0,.4,23));
  const original = fir.instanceMatrix.array.slice();
  const snow = new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
  snow.material.name = 'Windblown powder';
  const surface = new THREE.Float32BufferAttribute([...entries[0].point.toArray(),0,.3,0,30,.8,-11,0,.4,23],3);
  snow.geometry.setAttribute('position',surface);
  const heights = surface.array.slice();
  scene.add(fir,snow);
  const restore = clearApproaches(scene,entries);
  assert.notEqual(fir.instanceMatrix.array[12],original[12]);
  assert.deepEqual(fir.instanceMatrix.array.slice(16,32),original.slice(16,32));
  for (const index of [2,3]) {
    const frame = new THREE.Matrix4();
    fir.getMatrixAt(index,frame);
    assert.ok(Math.hypot(frame.elements[12],frame.elements[14])>70);
    assert.ok(surface.getY(index)<0);
  }
  assert.ok(surface.getY(0)<0);
  assert.equal(surface.getY(1),heights[4]);
  restore();
  assert.deepEqual(fir.instanceMatrix.array,original);
  assert.deepEqual(surface.array,heights);
  controls.dispose();
});

test('reuse the clearing cabin and chimney without duplicating its GLB or covering the northern road',async run=>{
  const {createVillage} = await import('./index.ts');
  const {ctx,controls,requests} = fixture(run);
  controls.dispose();
  const timer = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(callback,delay)=>timer(callback,delay).unref());
  const snow = new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({
    name:'Windblown powder',uniforms:{lodge:{value:new THREE.Vector2(1.8,-21)}}
  }));
  snow.geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,1,-1,0,1,1,.8,21],3));
  snow.geometry.setIndex([0,1,2,1,3,2]);
  const clearing = new THREE.Group(), cabin = new THREE.Group(), plume = new THREE.Mesh();
  cabin.position.set(1.8,0,-21);
  plume.position.set(1.8,5,-19);
  plume.material.name = 'Woodsmoke';
  clearing.add(snow,cabin,plume);
  ctx.scene.add(clearing);
  const village = await createVillage({...ctx,player:null,world:new World()});
  assert.ok(!requests.some(({url})=>url.endsWith('cabin.glb')));
  assert.equal(snow.geometry.drawRange.count,3);
  assert.ok(cabin.position.distanceTo(new THREE.Vector3(-58,0,0))<.001);
  assert.ok(plume.position.distanceTo(new THREE.Vector3(-56,5,0))<.001);
  village.dispose();
  assert.equal(snow.geometry.drawRange.count,Infinity);
  assert.deepEqual(cabin.position.toArray(),[1.8,0,-21]);
  assert.deepEqual(plume.position.toArray(),[1.8,5,-19]);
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

test('stalled GET falls back, no active player cannot enter',async run => {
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

test('667x375: keep the ring in Blender geometry on phones and refresh when looking back',{
  skip:!existsSync(folder+'/houses.glb'),
},async run => {
  const {createVillage} = await import('./index.ts');
  const {ctx,controls} = fixture(run,1,true);
  controls.dispose();
  const timer = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(fn,ms)=>timer(fn,ms).unref());
  for (const tier of [0,1,2]) {
    const camera = new THREE.PerspectiveCamera(40,667/375,.05,400);
    camera.position.set(-1.04,4.35,16.81);
    camera.lookAt(0,4.2,0);
    const village = await createVillage({...ctx,camera,quality:{tier},world:new World(),player:null});
    const visible = () => village.object.children.filter(node=>node.visible && node.name.startsWith('house_'));
    const houses = visible();
    assert.ok(houses.filter(mesh=>mesh.name.endsWith('/glb')).length>=4);
    assert.ok(houses.every(mesh=>mesh.name.includes('/glb') && mesh.material.uniforms.atlas.value));
    camera.rotateY(Math.PI);
    village.update(.017,.017);
    assert.notDeepEqual(visible().map(mesh=>mesh.name),houses.map(mesh=>mesh.name));
    village.dispose();
  }
});

test('villagers: spatial carol on approach, wave, hand props, snowball flight and clear paths',async run=>{
  const {villagers,people} = await import('./people.ts');
  const {cast,choir,place,choreography,snowbank} = await import('./villagerMotion.ts');
  const {ctx,controls} = fixture(run,1,true);
  controls.dispose();
  const sites = layout(1), actors = cast(sites);
  assert.equal(actors.filter(actor=>actor.part==='vendor').length,4);
  assert.equal(actors.filter(actor=>actor.part==='singer').length,3);
  const models = await villagers(ctx);
  const calls = [];
  ctx.emit = (type,detail)=>calls.push({type,...detail});
  const colliders = ctx.world.colliders.slice();
  const crowd = people(ctx,ctx.uniforms,sites,models);
  const look = (east,south,focus) => {
    ctx.camera.position.set(east,1.43,south);
    ctx.camera.lookAt(focus);
    return crowd.update();
  };
  const [near,far,ice,,friend] = crowd.meshes;
  assert.ok(near.geometry.index.count>far.geometry.index.count);
  assert.ok(near.geometry.attributes._dress.array.every(Number.isFinite));
  const hand = new THREE.Vector3();
  const pose = (row,joint)=>new THREE.Matrix4().fromArray(near.material.uniforms.bones.value.image.data,(row*20+joint)*16);
  assert.ok(look(choir.x,-27,choir)>0);
  assert.equal(near.count,3);
  assert.equal(calls.length,0);
  assert.equal(pose(0,12).elements[15],1);
  const initial = hand.setFromMatrixPosition(pose(0,10)).y;
  ctx.player.position.set(choir.x,0,-29.2);
  crowd.update();crowd.update();
  assert.ok(hand.setFromMatrixPosition(pose(0,10)).y>initial+.25);
  assert.deepEqual(calls,[{type:'sound:sfx',name:'carol',position:choir}]);
  ctx.player.position.set(0,0,0);crowd.update();
  ctx.player.position.set(choir.x,0,-29.2);crowd.update();
  assert.equal(calls.length,2);
  ctx.player.active=false;
  ctx.uniforms.uTime.value=0;
  look(33.52,-9.22,new THREE.Vector3(29.83,.81,-7.34));
  assert.equal(ice.count,2);
  look(9.68,8.39,snowbank);
  assert.equal(friend.visible,true);
  assert.deepEqual(ctx.world.colliders,colliders);
  assert.equal(look(90,90,new THREE.Vector3(100,1,90)),0);
  const {palette,pose:animate} = choreography(actors.length);
  const catcher=actors.find(actor=>actor.part==='catcher');
  for (const time of [.4,1.81,2.36,4.19,35.5]) {
    actors.forEach(actor=>place(actor,time));
    actors.forEach((actor,index)=>animate(actor,index,time,catcher));
    const data = palette.image.data;
    assert.ok(data.every(Number.isFinite));
    const bones = (part,joint)=>actors.flatMap((actor,index)=>actor.part===part ? [data.slice((index*20+joint)*16,(index*20+joint+1)*16)] : []);
    assert.ok(bones('vendor',13).every(matrix=>matrix[15]===1));
    assert.ok(bones('walker',14).every(matrix=>matrix[15]===1));
    assert.ok(bones('skater',16).every(matrix=>matrix[15]===1));
    if (time===1.81) assert.ok(bones('pitcher',15)[0][13]>2.2);
    if (time===2.36) assert.equal(bones('catcher',15)[0][15],1);
  }
  for (const actor of actors.filter(actor=>actor.part!=='vendor')) {
    const feet = actor.feet.clone();
    place(actor,35.5,feet);
    assert.ok(actor.feet.distanceTo(feet)>.58,actor.part);
  }
  palette.dispose();
});

test('M9: sound anchors follow rendered sources, tier and scene lifetime',async run=>{
  const {createVillage,villageSoundAnchors} = await import('./index.ts');
  const {choir,cast,place,sledPose} = await import('./villagerMotion.ts');
  const {hearth} = await import('./layout.ts');
  const {ctx,controls} = fixture(run,1,true);
  controls.dispose();
  const timeout = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(callback,delay)=>timeout(callback,delay).unref());
  for (const tier of [0,1,2]) {
    assert.deepEqual(villageSoundAnchors(ctx.scene),[]);
    const scene = ctx.scene, sites = layout(tier);
    const village = await createVillage({...ctx,quality:{tier},world:new World()});
    const sources = villageSoundAnchors(scene);
    assert.deepEqual(villageSoundAnchors(new THREE.Scene()),[]);
    assert.deepEqual(sources.map(source=>source.name),tier
      ? ['bonfire','carolers','rink','cat','sledge','chimney'] : ['carolers','rink','chimney']);
    const points = Object.fromEntries(sources.map(source=>[source.name,source.position]));
    const home = sites.find(site=>site.kind==='house_01');
    assert.ok(points.chimney.distanceTo(home.center)<11 && points.chimney.y>6);
    assert.deepEqual(points.carolers,choir);
    if (tier) {
      assert.ok(points.bonfire.distanceTo(hearth.clone().setY(hearth.y+.57))<1e-5);
      assert.ok(points.cat.distanceTo(new THREE.Vector3(1.862,1.064,2.706).applyMatrix4(home.matrix))<1e-5);
    }
    const skater = cast(sites).find(actor=>actor.part==='skater');
    for (const time of [0,5.5,13.6]) {
      ctx.uniforms.uTime.value = time;
      village.update(.016,time);
      assert.equal(villageSoundAnchors(scene),sources);
      place(skater,time,ctx.player.position);
      assert.deepEqual(points.rink,skater.feet);
      if (tier) assert.deepEqual(points.sledge,new THREE.Vector3().setFromMatrixPosition(sledPose(new THREE.Matrix4(),time,ctx.player.position)));
    }
    village.dispose();
    assert.deepEqual(villageSoundAnchors(scene),[]);
  }
});

test('M8: X4 landing, remote landing, return to the ridge and tier gates',async run=>{
  const {createVillage} = await import('./index.ts');
  const {joint} = await import('./nightProps.ts');
  const {ctx,controls} = fixture(run,1,true);
  controls.dispose();
  const timeout = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(func,ms)=>timeout(func,ms).unref());
  ctx.camera.position.set(-4.65,11.48,-33.04);
  ctx.camera.lookAt(-1.45,11.1,-34.25);
  const low = await createVillage({...ctx,world:new World(),quality:{tier:0}});
  assert.equal(low.object.getObjectByName('village/night'),undefined);
  assert.equal(low.object.getObjectByName('chimneys/steam').material.uniforms.flame,undefined);
  low.dispose();
  const scene = await createVillage(ctx);
  const details = scene.object.getObjectByName('village/night');
  const frames = details.material.uniforms.frames.value;
  const original = frames[joint.robin];
  const landing = (time,anim,altitude,remote=false)=>{
    ctx.uniforms.uTime.value=time;
    const position = new THREE.Vector3(-1.45,altitude,-34.25);
    if (remote) ctx.bus.dispatchEvent(new CustomEvent('net:partner',{detail:{position,anim}}));
    else Object.assign(ctx.player,{position,anim});
    scene.update(.016,time);
    assert.equal(frames[joint.robin],original);
    assert.ok(frames.every(matrix=>matrix.elements.every(Number.isFinite)));
    return original.elements[13];
  };
  const perch = landing(0,'air',14);
  assert.equal(landing(.15,'air',12),perch);
  landing(.4,'land',10.95);
  assert.ok(landing(1.2,'idle',10.95)>perch+1);
  assert.ok(Math.abs(landing(10,'idle',10.95)-perch)<1e-5);
  landing(11,'air',12,true);
  landing(11.5,'idle',10.95,true);
  assert.ok(landing(12.5,'idle',10.95,true)>perch+1);
  landing(21,'air',1);
  assert.ok(Math.abs(landing(22,'land',0)-perch)<1e-5);
  assert.ok(Math.abs(landing(23,'idle',0)-perch)<1e-5);
  scene.dispose();
});

test('M8: downhill, seated pair on the runners, hands reaching the fire',async()=>{
  const {cast,place,choreography} = await import('./villagerMotion.ts');
  const actors = cast(layout(1),true);
  const riders = actors.filter(actor=>actor.part==='rider');
  const guests = actors.filter(actor=>actor.part==='warming');
  assert.equal(riders.length,2);
  assert.equal(guests.length,2);
  let height = Infinity;
  for (const time of [1,2.5,4.5,6.28]) {
    for (const actor of riders) place(actor,time);
    assert.ok(riders[0].feet.y<height);
    height = riders[0].feet.y;
    assert.ok(Math.abs(riders[0].feet.distanceTo(riders[1].feet)-.574)<.001);
  }
  const {pose,palette} = choreography(4);
  [...guests,...riders].forEach((actor,index)=>{
    place(actor,4.5);
    pose(actor,index,4.5,guests[0]);
    for (const bone of [10,11]) {
      const hand = new THREE.Matrix4().fromArray(palette.image.data,(index*20+bone)*16);
      if (index<2) assert.ok(hand.elements[14]>.5);
      else assert.ok(hand.elements[13]>.61);
    }
  });
  assert.ok(palette.image.data.every(Number.isFinite));
  palette.dispose();
});

test('M8: footprints use bounded storage, skip ice, teleports, air and the local VFX pass',async run=>{
  const {landscape,footprints} = await import('./landscape.ts');
  const {ctx,controls} = fixture(run,1);
  controls.dispose();
  const terrain = landscape(1,[],ctx.uniforms);
  const traces = footprints(ctx,terrain.geometry);
  const {tracks} = traces, count = tracks.count, store = tracks.instanceMatrix.array;
  const step = (east,up,south)=>{
    ctx.uniforms.uTime.value+=.23;
    ctx.player.position.set(east,up,south);
    traces.update(false);
  };
  step(0,0,21);step(0,0,21.5);
  assert.equal(tracks.count,count+1);
  assert.ok(Math.abs(store[count*16+3]-ctx.uniforms.uTime.value)<1e-5);
  step(0,2,22);step(0,0,23);step(0,0,30);step(30,0,-11);step(30,0,-11.5);
  assert.equal(tracks.count,count+1);
  for (let index=0;index<260;index++) step(0,0,32+index%20*.5);
  assert.equal(tracks.count,tracks.instanceMatrix.count);
  assert.equal(tracks.instanceMatrix.array,store);
  assert.ok(store.every(Number.isFinite));
  traces.dispose();
  const vfx = new THREE.Group();
  vfx.name = 'vfx';
  ctx.scene.add(vfx);
  const together = footprints(ctx,terrain.geometry);
  together.update(false);
  ctx.player.position.z+=.6;
  together.update(false);
  assert.equal(together.tracks.count,count);
  for (const south of [21,21.6]) ctx.bus.dispatchEvent(new CustomEvent('net:partner',{detail:{position:new THREE.Vector3(0,0,south)}}));
  assert.equal(together.tracks.count,count+1);
  together.dispose();
  ctx.bus.dispatchEvent(new CustomEvent('net:partner',{detail:{position:new THREE.Vector3(0,0,22.2)}}));
  assert.equal(together.tracks.count,count+1);
});

test('M8: greeting lasts 2.6 seconds, rearms only after passing and cycles distinct NFC lines',async run=>{
  const {greeting} = await import('./greeting.ts');
  const {ctx,controls} = fixture(run,1);
  controls.dispose();
  const phrases = [];
  const previous = globalThis.getComputedStyle;
  globalThis.getComputedStyle = ()=>({getPropertyValue:()=> 'sans-serif'});
  run.after(()=>{ if (previous) globalThis.getComputedStyle=previous; else delete globalThis.getComputedStyle; });
  run.mock.method(Control.prototype,'getContext',()=>({
    measureText:()=>({actualBoundingBoxAscent:30,actualBoundingBoxDescent:7}),fillText:line=>phrases.push(line),
  }));
  ctx.config.villageGreetings = [' Chào bạn! ','Chào bạn!'.normalize('NFD'),'Ấm quá!',null,''];
  const hello = greeting(ctx);
  assert.deepEqual(phrases,['Chào bạn!','Ấm quá!']);
  const cast = [{part:'singer',scale:1,feet:new THREE.Vector3()}];
  ctx.camera.position.set(0,1.5,5);
  ctx.camera.lookAt(0,1.25,0);
  ctx.camera.updateMatrixWorld();
  const contact = new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),1);
  function say(time,distance=2) {
    contact.count=0;
    ctx.player.position.z=distance;
    ctx.uniforms.uTime.value=time;
    hello.update(cast,1,ctx.camera,contact);
    return contact.count ? contact.instanceMatrix.array[15]-2 : -1;
  }
  assert.equal(say(0),0);
  assert.equal(say(2.58),0);
  assert.equal(say(2.61),-1);
  assert.equal(say(7),-1);
  assert.equal(say(8,6),-1);
  assert.equal(say(9),1);
  assert.equal(say(15,6),-1);
  assert.equal(say(16),0);
  hello.dispose();
});

test('M11: clear default follow camera to player and each floating bauble from both directions',async run=>{
  const {ctx,controls,position,maps} = fixture(run,1,true);
  controls.dispose();
  const {follow} = await import('../character/camera.ts');
  const {path} = await import('../props/path.ts');
  const {model} = await import('../props/craft.ts');
  const {plaza} = await import('./baubles.ts');
  const {marketLights} = await import('./marketLights.ts');
  ctx.config.herName = 'Em';
  ctx.renderer.extensions = {has:()=>false};
  ctx.camera.aspect = 667/375;
  const ray = new THREE.Raycaster(), camera = ctx.camera;
  const screenX = point=>(point.clone().project(camera).x+1)*667/2;
  for (const tier of [2,1,0]) {
    ctx.quality.tier = tier;
    const models = await Promise.all([
      model(ctx,'snowman',[0,12000,12000],3), model(ctx,'lantern_star',[0,3000,3000],2), model(ctx,'grotto',[0,8800,15000],3),
    ]);
    if (tier===2) assert.ok(models.every(Boolean),'missing plaza models');
    const light = marketLights(ctx,maps,{picked:0,hung:0});
    const {group} = path(ctx,new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),...models);
    group.updateMatrixWorld();
    for (const [index,spot] of plaza.entries()) for (const sign of [1,-1]) {
      const heading = sign===1 ? 0 : Math.PI;
      for (const yaw of [heading,-Math.PI/2,Math.PI/2,-1.33]) {
        const orbit = follow(ctx);
        orbit.orbit((Math.PI-yaw)/.0054,0);
        for (const distance of [2.16,1.22,.12,0]) {
          position.copy(spot).z -= sign*distance;
          for (let frame=0;frame<60;frame++) {
            maps.uTime.value += 1/30;
            orbit.update(1/30,position,heading,false);
            if (frame>=30) light.update(camera);
          }
          const label = 'tier '+tier+' spot '+(index+1)+' zOffset='+(-sign*distance)+' yaw='+yaw;
          const pivot = position.clone().setY(1.21);
          if (distance<=1.65) assert.ok(Math.abs(camera.position.distanceTo(pivot)-4.3)<.001,'short boom: '+label);
          const mount = light.mesh.material.uniforms.mounts.value[index];
          assert.equal(mount.w,1,label);
          const bauble = new THREE.Vector3().copy(mount).add(light.mesh.position);
          const gap = Math.abs(screenX(bauble)-screenX(position.clone().setY(.94)));
          // 42 px at the old 3.55 m boom, scaled to the wider 4.3 m framing
          assert.ok(gap>34,'behind player: '+label+' gap='+gap);
          assert.ok(bauble.clone().setY(0).distanceTo(spot)<.9,'drift: '+label);
          for (const target of [position.clone().setY(1.56),position.clone().setY(.98),bauble]) {
            const delta = target.clone().sub(camera.position);
            ray.far = delta.length();
            ray.set(camera.position,delta.normalize());
            const hit = ray.intersectObject(group)[0];
            assert.ok(!hit,label+' blocked by '+hit?.object.name+' at '+target.toArray());
          }
        }
      }
    }
  }
});

test('M11: O5 snapshot retires a competing pickup or hang before the next frame, without echo',async run=>{
  const {ctx,controls,position,button,press} = fixture(run);
  controls.dispose();
  const {baubles,plaza} = await import('./baubles.ts');
  const {marketFir} = await import('./layout.ts');
  const game = baubles(ctx), sent = [], rewards = [];
  ctx.bus.addEventListener('net:send',event=>sent.push(event.detail));
  ctx.bus.addEventListener('inventory:add',event=>rewards.push(event.detail.id));
  function receive(picked,hung) {
    const detail = {action:'baubles',picked,hung,self:false};
    ctx.bus.dispatchEvent(new CustomEvent('net:event',{detail}));
  }
  position.copy(plaza[3]);
  game.update(false);
  assert.equal(button.ariaLabel,'Nhặt châu');
  receive(8,0);
  assert.ok(button.hidden && !press());
  position.copy(marketFir).x += 1.3;
  game.update(false);
  assert.equal(button.ariaLabel,'Treo châu 0/5');
  receive(31,15);
  assert.equal(button.ariaLabel,'Treo châu 4/5');
  receive(31,31);
  receive(31,31);
  assert.ok(button.hidden && !press());
  assert.deepEqual(rewards,['market-starlight']);
  assert.deepEqual(sent,[]);
  game.dispose();
});

test('M10: five pickups on foot, E and click, one light strand per hang, solo gift and teardown',async run=>{
  const {ctx,controls,position,button,motion,press,maps} = fixture(run);
  controls.dispose();
  const {baubles,plaza} = await import('./baubles.ts');
  const {marketFir} = await import('./layout.ts');
  const {marketLights} = await import('./marketLights.ts');
  const rewards = [], snapshots = [];
  ctx.bus.addEventListener('inventory:add',event=>rewards.push(event.detail));
  ctx.bus.addEventListener('net:send',event=>snapshots.push(event.detail));
  const game = baubles(ctx);
  const light = marketLights(ctx,maps,game.state);
  assert.equal(ctx.world.colliders.filter(item=>item.tag==='market-fir').length,1);
  const move = (east,south)=>{
    for (let frame=0;frame<430;frame++) {
      const dx = east-position.x, dz = south-position.z;
      const length = Math.hypot(dx,dz);
      if (length<.15) return;
      motion.advance(.025,dx/length*2.7,dz/length*2.7,false);
    }
    assert.fail('blocked at '+position.toArray()+' on way to '+[east,south]);
  };
  motion.spawn();
  game.update(false);
  assert.ok(button.hidden);
  for (const [index,spot] of plaza.entries()) {
    if (index===4) move(-4,3);
    move(spot.x,spot.z);
    game.update(true);
    assert.ok(button.hidden);
    ctx.player.active = false;
    game.update(false);
    assert.ok(button.hidden);
    ctx.player.active = true;
    game.update(false);
    assert.equal(button.ariaLabel,'Nhặt châu');
    press(true);
    assert.equal(game.state.picked,(1<<index)-1);
    if (index%2) button.dispatchEvent(new Event('click'));
    else assert.ok(press());
    assert.equal(game.state.picked,(2<<index)-1);
    assert.ok(button.hidden && !press());
  }
  move(-7.35,10.25);
  move(-9.85,9.85);
  move(-12.2,12.2);
  game.update(false);
  ctx.camera.position.copy(marketFir).add(new THREE.Vector3(3,1.65,-3));
  ctx.camera.lookAt(marketFir);
  light.update(ctx.camera);
  const bare = light.mesh.geometry.drawRange.count;
  for (let index=0;index<5;index++) {
    assert.equal(button.ariaLabel,'Treo châu '+index+'/5');
    assert.ok(press());
    light.update(ctx.camera);
    const sockets = light.mesh.material.uniforms.mounts.value;
    assert.equal(sockets.filter(socket=>socket.w===2).length,index+1);
    assert.equal(rewards.length,index===4 ? 1 : 0);
  }
  assert.deepEqual(rewards,[{id:'market-starlight',name:'Ánh sao chợ Noel'}]);
  assert.equal(snapshots.length,10);
  assert.deepEqual(snapshots.at(-1),{action:'baubles',picked:31,hung:31});
  assert.ok(button.hidden && !press());
  const single = light.mesh.geometry.drawRange.count;
  assert.ok(single>bare && single<light.mesh.geometry.index.count);
  ctx.bus.dispatchEvent(new CustomEvent('net:partner',{detail:{character:'him'}}));
  light.update(ctx.camera);
  assert.equal(light.mesh.geometry.drawRange.count,light.mesh.geometry.index.count);
  game.dispose();
  light.mesh.geometry.dispose();
  light.mesh.material.dispose();
});

test('M10: two buses converge after simultaneous pickup, reorder, late join and repeated completion',async run=>{
  const {ctx,controls} = fixture(run);
  controls.dispose();
  const {baubles,plaza} = await import('./baubles.ts');
  const {marketFir} = await import('./layout.ts');
  function client() {
    const bus = new EventTarget(), position = new THREE.Vector3();
    const sent = [], rewards = [];
    let prompt;
    bus.addEventListener('net:send',event=>sent.push(event.detail));
    bus.addEventListener('inventory:add',event=>rewards.push(event.detail));
    bus.addEventListener('prompt:show',event=>{prompt=event.detail;});
    bus.addEventListener('prompt:hide',()=>{prompt=undefined;});
    const game = baubles({...ctx,bus,player:{active:true,position}});
    function act(point) {
      position.copy(point).x+=1.17;
      game.update(false);
      assert.ok(prompt);
      prompt.action();
    }
    function receive(data) {
      bus.dispatchEvent(new CustomEvent('net:event',{detail:{self:false,...data}}));
    }
    function partner(detail) {bus.dispatchEvent(new CustomEvent('net:partner',{detail}));}
    return {act,receive,sent,rewards,partner,...game};
  }
  const first = client(), second = client();
  first.act(marketFir);
  assert.equal(first.sent.length,0);
  for (const [picked,hung] of [[32,1],[4,3],[-1,1],[1.1,0],['31',1],[3,null],[0,1]]) {
    first.receive({action:'baubles',picked,hung});
  }
  first.receive({action:'baubles',picked:31,hung:31,self:true});
  first.receive({action:'sleigh',picked:31,hung:31});
  assert.equal(first.state.picked,0);
  first.act(plaza[0]); second.act(plaza[0]);
  first.act(plaza[1]); second.act(plaza[2]);
  first.receive(second.sent.at(-1)); second.receive(first.sent.at(-1));
  first.receive(second.sent[0]);
  assert.equal(first.state.picked,7);
  assert.equal(second.state.picked,7);
  first.act(marketFir); second.act(marketFir);
  first.receive(second.sent.at(-1)); second.receive(first.sent.at(-1));
  assert.equal(first.state.hung,1);
  second.act(plaza[3]); second.act(plaza[4]);
  second.partner({}); second.partner({});
  assert.equal(second.sent.length,6);
  first.receive(second.sent.at(-1));
  for (let index=0;index<4;index++) first.act(marketFir);
  first.partner({}); first.partner(null); first.partner({});
  for (const packet of first.sent.slice().reverse()) second.receive(packet);
  second.receive(first.sent.at(-1));
  first.receive(second.sent.at(-1));
  assert.equal(second.state.hung,31);
  assert.deepEqual(first.rewards,second.rewards);
  assert.equal(first.rewards.length,1);
  first.dispose(); second.dispose();
  const size = second.sent.length;
  second.partner(null); second.partner({});
  assert.equal(second.sent.length,size);
});

test('M10: four vendors raise their cups, tier budgets include both boxes',async()=>{
  const {cast,choreography,place} = await import('./villagerMotion.ts');
  const {marketArt} = await import('./marketArt.ts');
  for (const tier of [0,1,2]) {
    const actors = cast(layout(tier),tier>0);
    const {palette,pose} = choreography(1);
    for (const vendor of actors.filter(actor=>actor.part==='vendor')) {
      place(vendor,1);
      pose(vendor,0,1,actors[0],1);
      assert.ok(palette.image.data[13*16+13]>=1.65);
    }
    palette.dispose();
    const {geometry,loose,evergreen,parcels} = marketArt(tier);
    assert.ok(geometry.index.count/3<[5200,7600,14000][tier]);
    for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite));
    console.log('M10 tier='+tier+' calls=1 tris='+[loose,evergreen,...parcels].map(count=>count/3).join('/'));
    geometry.dispose();
  }
});

for (const real of [true,false]) test(`village budgets, ${real ? 'Blender' : 'fallback'}`,{
  skip:real && !existsSync(folder+'/houses.glb'),
},async run => {
  const {createVillage} = await import('./index.ts');
  const {ctx,controls} = fixture(run,1,real);
  controls.dispose();
  const timer = globalThis.setTimeout;
  run.mock.method(globalThis,'setTimeout',(callback,delay)=>timer(callback,delay).unref());
  for (const tier of [0,1,2]) {
    const world = new World(), camera = new THREE.PerspectiveCamera(60,844/390,.05,400);
    const ground = world.groundHeight;
    const village = await createVillage({...ctx,camera,quality:{tier},world,player:null});
    const meshes = village.object.children;
    const wires = village.object.getObjectByName('garlands/stars');
    assert.ok(wires.material.uniforms.silk.value && wires.material.uniforms.fir.value);
    assert.ok(wires.geometry.attributes.uv.array.every(Number.isFinite));
    assert.equal(world.colliders.filter(item=>item.tag==='wall').length,72);
    assert.equal(world.colliders.filter(item=>item.tag==='tree').length,1);
    for (const {kind,center} of layout(tier)) {
      assert.ok(world.colliders.some(item=>item.tag===kind && (item.kind==='circle'
        ? Math.hypot(center.x-item.x,center.z-item.z)<item.r
        : center.x>=item.minX-.001 && center.x<=item.maxX+.001 && center.z>=item.minZ-.001 && center.z<=item.maxZ+.001)),kind);
    }
    let poses=0, maxCalls=0, maxTriangles=0, maxCrowd=0, maxFigures=0;
    const crowd = meshes.filter(mesh=>/^(villagers\/|ice\/reflections|village\/snowfriend)/.test(mesh.name));
    for (let east=-70; east<=70; east+=5) for (let south=-70; south<=70; south+=5) {
      if (Math.hypot(east,south)>70) continue;
      camera.position.set(east,2.2,south);
      for (let heading=0; heading<8; heading++) {
        camera.rotation.y=heading*Math.PI/4;
        ctx.uniforms.uTime.value = poses*.016;
        village.update(.016,poses*.016);
        maxCrowd = Math.max(maxCrowd,crowd.filter(mesh=>mesh.visible).length);
        maxFigures = Math.max(maxFigures,crowd.reduce((sum,mesh)=>sum+(/^villagers\/(near|far)$/.test(mesh.name) ? mesh.count : 0),0));
        let calls=0, triangles=0;
        for (const mesh of meshes) {
          if (!mesh.visible) continue;
          const count = mesh.isInstancedMesh ? mesh.count : 1;
          assert.ok(count>0);
          calls++;
          triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3*count;
          if (mesh.name.startsWith('house_')) assert.equal(mesh.name.includes('/glb'),real);
        }
        maxCalls = Math.max(maxCalls,calls);
        maxTriangles = Math.max(maxTriangles,triangles);
        poses++;
      }
    }
    console.log(`${real?'GLB':'fallback'} tier=${tier} poses=${poses} calls=${maxCalls} triangles=${maxTriangles} colliders=${world.colliders.length}`);
    console.log({tier,maxCrowd,maxFigures});
    assert.ok(maxCrowd<=8 && (tier!==0 || maxFigures<=6));
    if (real) assert.ok(maxFigures>=3);
    assert.ok(maxCalls<=40 && maxTriangles<=[114000,200000,450000][tier]);
    village.dispose();
    assert.equal(world.colliders.length,0);
    assert.equal(world.groundHeight,ground);
  }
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
    const tree = room.colliders.find(item=>item.tag==='col_tree');
    assert.ok(Math.abs(tree.maxX-tree.minX-1.34)<.001 && Math.abs(tree.maxZ-tree.minZ-1.34)<.001);
    assert.ok(room.colliders.every(item=>item.top-room.spawn.y>1));
    const world = new World();
    world.colliders.push(...room.colliders);
    world.groundHeight = () => room.spawn.y;
    const feet = room.spawn.clone();
    const motion = locomotion(world,feet);
    const forward = room.exit.clone().sub(feet).normalize();
    for (let step=0;step<60;step++) motion.advance(1/60,forward.x*1.88,forward.z*1.88,false);
    assert.ok(room.contains(feet) && feet.distanceTo(room.exit)<1.5 && feet.distanceTo(room.exit)>.27);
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
