import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { room, load, save, winter, readLook, options } from './style.ts';
import { locomotion } from '../character/physics.ts';
import { World } from '../core/world.ts';

registerHooks({ resolve(specifier, context, resolve) {
  if (specifier.startsWith('.') && !specifier.split('/').at(-1).includes('.') && context.parentURL?.includes('/src/')) {
    return resolve(specifier+'.ts',context);
  }
  return resolve(specifier,context);
} });
const { flight } = await import('./flight.ts');
const { inspect, prepare } = await import('./rig.ts');
const { framing } = await import('./turntable.ts');
const { design } = await import('../character/design.ts');
const { skeleton } = await import('../character/rig.ts');
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1024,height:1024});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function parse(path) {
  const data = readFileSync(path);
  return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
}
const context = tier => ({ scene:new THREE.Scene(),bus:new EventTarget(),quality:{tier},uniforms:{uTime:{value:0},uReveal:{value:1},uWind:{value:0}} });
const all = new Map();
const assets = {get: name => all.get(name)};
const gala = {outfit:'star',wings:'gold',head:'halo',scarf:'berry',dye:'aqua'};
const folder = 'public/wardrobe/';
for (const filename of readdirSync(folder).filter(name=>name.endsWith('.glb'))) {
  const {scene} = await parse(folder+filename);
  const name = filename.slice(0,-4);
  const mesh = scene.getObjectByName(name);
  assert(mesh instanceof THREE.Mesh,name);
  all.set(name,{mesh,texture:new THREE.Texture()});
}

test('real GLBs: budgets, WebP headers, UVs and skin weights',()=>{
  assert.equal(all.size,20);
  let bytes=0;
  for (const path of readdirSync(folder,{recursive:true}).filter(file => file.endsWith('.webp'))) {
    bytes += statSync(folder+path).size;
    assert.equal(readFileSync(folder+path).toString('ascii',8,12),'WEBP');
  }
  assert(bytes<=2500000);
  const counts = {};
  for (const [name,{mesh}] of all) {
    assert(statSync(folder+'thumbs/'+name+'.webp').size>100);
    assert(statSync(folder+mesh.userData.texture+'.webp').size>0);
    const wing = Object.hasOwn(options.wings,name);
    const tris = mesh.geometry.index.count/3*(wing?2:1);
    assert.equal(tris,mesh.userData.triangles);
    assert(tris<=(wing?4000:12000));
    const {position,uv,skinWeight,_finish} = mesh.geometry.attributes;
    assert.equal(_finish.count,position.count);
    assert(Math.max(...uv.array)>.15);
    if (name.includes('-')) {
      const skeleton = JSON.parse(readFileSync('public/characters/'+name.split('-')[0]+'/skeleton.json','utf8'));
      assert.deepEqual(mesh.skeleton.bones.map(bone=>bone.name),Object.keys(skeleton.bones));
      for (let row=0;row<position.count;row++) assert(Math.abs(skinWeight.getX(row)+skinWeight.getY(row)-1)<.005);
    }
    counts[name]=tris;
  }
  console.log('WebP',bytes,'triangles',JSON.stringify(counts));
});

for (const who of ['her','him']) for (const low of [true,false]) {
  test('S body and 5 outfits, posed, restore: '+who+' low='+low,async()=>{
    const {scene:root,animations} = await parse('public/characters/'+who+'/'+who+(low?'_lod1':'')+'.glb');
    const model = inspect({root});
    assert(!model.vrm);
    const original = model.body.geometry;
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(animations.find(clip=>clip.name==='Run_Forward')).play();
    const ctx = context(low?0:2);
    let max=0;
    for (const outfit of Object.keys(options.outfit)) {
      const source = all.get(who+'-'+outfit).mesh;
      const { cuts, bareCuts } = source.userData;
      const count = original.index.count;
      assert(cuts[count], 'Rebake '+source.name+' for '+count+' indices');
      assert.deepEqual(source.skeleton.bones.map(bone=>bone.name),model.body.skeleton.bones.map(bone=>bone.name));
      for (let joint=0;joint<source.skeleton.boneInverses.length;joint++) {
        const target = model.body.skeleton.boneInverses[joint].elements;
        assert(source.skeleton.boneInverses[joint].elements.every((value,index)=>Math.abs(value-target[index])<.0001));
      }
      if (who==='her') {
        const bare = (await prepare(assets,model,who,{...winter,outfit,head:'crown'}))(ctx);
        const size = ranges => ranges.reduce((sum,[start,end])=>sum+end-start,0);
        assert.equal(model.body.geometry.index.count,size(bareCuts[count]));
        assert(size(bareCuts[count])<size(cuts[count]));
        bare.dispose();
      }
      const equipped = (await prepare(assets,model,who,{...gala,outfit,head:'rose'}))(ctx);
      const garment = root.getObjectByName('wardrobe:'+who+'-'+outfit);
      assert.equal(garment.skeleton,model.body.skeleton);
      if (outfit==='winter' || outfit==='wool') assert(garment.geometry.index.count<source.geometry.index.count);
      assert(model.body.geometry.index.count<original.index.count);
      const wing = root.getObjectByName('wardrobe:gold');
      assert.equal(wing.parent.name,'upperChest');
      equipped.animate(.15,true,false);
      const yaw = wing.rotation.y;
      const opened = wing.scale.x;
      equipped.animate(.15,false,false);
      assert(yaw<wing.rotation.y);
      assert(wing.scale.x<opened);
      equipped.animate(0,true,true);
      assert.equal(wing.scale.x,1);
      for (const time of [0,.18,.47]) {
        mixer.setTime(time);
        root.updateMatrixWorld(true);
        garment.skeleton.update();
        const bounds = new THREE.Box3(), point = new THREE.Vector3();
        for(let index=0;index<garment.geometry.attributes.position.count;index++) {
          garment.getVertexPosition(index,point);
          assert(Number.isFinite(point.lengthSq()));
          bounds.expandByPoint(point);
        }
        assert(bounds.min.y>-.3 && bounds.max.y<2.2);
      }
      let calls=0, triangles=0;
      root.traverseVisible(node=>{
        if (node.name.startsWith('wardrobe:')) { calls++; triangles+=node.geometry.index.count/3; }
      });
      assert.equal(calls,5);
      max = Math.max(max,triangles);
      equipped.dispose();
      assert.equal(model.body.geometry,original);
      assert(!root.getObjectByName('wardrobe:gold'));
    }
    console.log(who, low?'LOD1':'LOD0', 'max outfit+pair+rose+scarf',max,'triangles, 5 calls');
  });
}

test('every fitted hem springs independently of clips; wing pivots stay in their sockets',async()=>{
  const point = new THREE.Vector3();
  for (const who of ['her','him']) {
    const {scene:root} = await parse('public/characters/'+who+'/'+who+'.glb');
    const model = inspect({root});
    const actor = new THREE.Group().add(root);
    const tips = ['left','right'].map(side=>root.getObjectByName('coat_tail_'+side+'_2'));
    const rest = tips.map(bone=>bone.position.clone());
    for (const outfit of Object.keys(options.outfit)) {
      const item = all.get(who+'-'+outfit).mesh;
      const depth = item.userData.wingDepth;
      assert(depth < -.1 && depth > -.25);
      const {position,skinWeight,skinIndex} = item.geometry.attributes;
      for (const [index,sign] of [1,-1].entries()) {
        const pivot = new THREE.Vector3(.046*sign,.015,depth).add(model.chest.getWorldPosition(point));
        let distance = Infinity, weighted = 0;
        for (let vertex=0;vertex<position.count;vertex++) {
          const joint = item.skeleton.bones[skinIndex.getX(vertex)];
          if (joint.name===model.chest.name && skinWeight.getX(vertex)===1) {
            distance = Math.min(distance,point.fromBufferAttribute(position,vertex).distanceTo(pivot));
          }
          if (joint.name===tips[index].name || (skinWeight.getY(vertex)>0 &&
              item.skeleton.bones[skinIndex.getY(vertex)].name===tips[index].name)) weighted++;
        }
        assert(distance<.01, item.name+' unseated pin');
        assert(weighted>12, item.name+' unbound hem');
      }
      for (const wings of ['ice','gold','silk']) {
        const ctx = context(1);
        const fitted = (await prepare(assets,model,who,{...winter,outfit,wings}))(ctx);
        for (let frame=0;frame<60;frame++) {
          ctx.uniforms.uTime.value = frame/60;
          actor.position.z += 3/60;
          fitted.animate(1/60,frame<30,false,.37,1);
          for (const wing of fitted.pair) {
            point.set(-.046,.006,.132).multiply(wing.scale).applyQuaternion(wing.quaternion).add(wing.position);
            assert(Math.abs(point.x-.046*Math.sign(wing.scale.x))<1e-6);
            assert(Math.abs(point.y-.015)<1e-6 && Math.abs(point.z-depth)<1e-6);
          }
        }
        assert(tips.every((bone,index)=>rest[index].z-bone.position.z>.02));
        for (let frame=0;frame<60;frame++) fitted.animate(1/60,false,false);
        assert(tips.every((bone,index)=>bone.position.distanceTo(rest[index])<.0001));
        ctx.uniforms.uWind.value = 1;
        fitted.animate(.08,false,false);
        assert(tips[0].position.z<rest[0].z);
        fitted.animate(.08,false,true);
        assert(tips[0].position.equals(rest[0]));
        fitted.animate(.08,false,false);
        fitted.dispose();
        actor.position.z = 0;
        assert(tips.every((bone,index)=>bone.position.equals(rest[index])));
      }
    }
  }
});

test('preview contains S7 hats and fully extended wings at both landscape sizes',async()=>{
  for (const who of ['her','him']) {
    const {scene:root,animations} = await parse('public/characters/'+who+'/'+who+'_lod1.glb');
    const model = inspect({root});
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(animations.find(clip=>clip.name==='Idle_01')).play();
    const ctx = context(1);
    for (const [index,head] of Object.keys(options.head).entries()) {
      const wings = ['ice','none','gold','silk','none','none'][index];
      const look = {...winter,outfit:'wool',head,wings};
      assert.deepEqual(readLook(look),look);
      const fitted = (await prepare(assets,model,who,look))(ctx);
      const caps = model.head.children.filter(mesh=>mesh.name.startsWith('wardrobe:'));
      assert.equal(caps.length,Number(head!=='none'));
      const pair = model.chest.children.filter(mesh=>mesh.name==='wardrobe:'+wings);
      assert.equal(pair.length,wings==='none' ? 0 : 2);
      for (const time of [0,.48,1.3]) {
        ctx.uniforms.uTime.value = time;
        mixer.setTime(time);
        fitted.animate(.1,true,false);
        root.updateMatrixWorld(true);
        for (const wing of pair) {
          const pin = new THREE.Vector3(-.046,.006,.132).applyMatrix4(wing.matrix);
          const target = new THREE.Vector3(.046*Math.sign(wing.scale.x),.015,-.161);
          assert(pin.distanceTo(target)<1e-6);
        }
        for (const mesh of [...caps,...pair]) {
          const point = new THREE.Vector3();
          const vertices = mesh.geometry.attributes.position;
          for (let index=0;index<vertices.count;index++) {
            point.fromBufferAttribute(vertices,index).applyMatrix4(mesh.matrixWorld);
            const radial = Math.hypot(point.x,point.z);
            for (const aspect of [250/341,471/644]) {
              const {center,extent} = framing(who,look,aspect);
              assert(radial<extent*aspect,mesh.name+' outside preview width');
              assert(Math.abs(point.y-center)+radial*.048<extent,mesh.name+' outside preview height');
            }
          }
        }
      }
      fitted.dispose();
      assert.equal(root.getObjectByName('wardrobe:'+who+'-wool'),undefined);
    }
  }
});

test('new coats follow both legs, removable scarf and complete lower lining',async()=>{
  for (const who of ['her','him']) {
    const {scene:root,animations} = await parse('public/characters/'+who+'/'+who+'.glb');
    const model = inspect({root});
    const mixer = new THREE.AnimationMixer(root);
    const ctx = context(2), look = {...winter,outfit:'wool'};
    const item = all.get(who+'-wool').mesh;
    const [start,end] = item.userData.scarfRange;
    assert(end>start && end===item.geometry.index.count);
    const dressed = (await prepare(assets,model,who,look))(ctx);
    const coat = root.getObjectByName('wardrobe:'+who+'-wool');
    const {position,skinIndex,skinWeight} = coat.geometry.attributes;
    const knee = root.getObjectByName('leftLowerLeg').getWorldPosition(new THREE.Vector3()).y;
    let lowest=Infinity;
    const front = [];
    for (let index=0;index<position.count;index++) {
      lowest = Math.min(lowest,position.getY(index));
      if (position.getY(index)>knee+.15 || position.getZ(index)<.1 || Math.abs(position.getX(index))<.035) continue;
      const joint = coat.skeleton.bones[skinIndex.getX(index)];
      assert.equal(joint.name,(position.getX(index)>0?'left':'right')+'UpperLeg');
      assert.equal(skinWeight.getX(index),1);
      front.push(index);
    }
    assert(front.length>20);
    assert(Math.abs(knee-lowest)<.06);
    for (const clip of ['Run_Forward','Walk_Forward','Jump_Air','Hug','Idle_01']) {
      mixer.stopAllAction();
      mixer.clipAction(animations.find(animation=>animation.name===clip)).play();
      for (const time of [0,.13,.24,.35,.46]) {
        mixer.setTime(time);
        if (clip==='Idle_01') {
          for (const side of ['left','right']) root.getObjectByName(side+'UpperLeg').rotation.x = -1.53;
        }
        root.updateMatrixWorld(true);
        for (const index of front) {
          const point = coat.getVertexPosition(index,new THREE.Vector3());
          assert(point.y>.25 && point.y<1.32);
          if (clip==='Idle_01') assert(point.z>.22);
        }
      }
    }
    dressed.dispose();
    const changed = (await prepare(assets,model,who,{...look,scarf:'mist'}))(ctx);
    assert.equal(root.getObjectByName('wardrobe:'+who+'-wool').geometry.index.count,start);
    assert.equal(model.neck.getObjectByName('wardrobe:mist').parent,model.neck);
    changed.dispose();
  }
});

test('K fallback: restores geometry on both rigs, all tiers',async()=>{
  for (const tier of [0,1,2]) for (const who of ['her','him']) {
    const female = who==='her', bones = skeleton(female), root = new THREE.Group();
    root.add(bones.hips);
    root.updateMatrixWorld(true);
    const geometry = design(tier,bones,female);
    const body = new THREE.SkinnedMesh(geometry);
    body.bind(new THREE.Skeleton(Object.values(bones)),new THREE.Matrix4());
    root.add(body);
    const model = inspect({root});
    const face = index=>geometry.attributes.surface.getX(index)===5;
    for (const look of [gala,{...winter,outfit:'wool',head:'rose'}]) {
      const dressed = (await prepare(assets,model,who,look))(context(tier));
      assert(!model.vrm && body.geometry.index.count < geometry.index.count);
      assert.equal(body.geometry.index.array.filter(face).length,geometry.index.array.filter(face).length);
      const coat = root.getObjectByName('wardrobe:'+who+'-'+look.outfit);
      coat.geometry.computeBoundingBox();
      assert(coat.geometry.boundingBox.max.y<1.33);
      assert(coat.geometry.boundingBox.min.y>.22);
      dressed.dispose();
      assert.equal(body.geometry,geometry);
    }
  }
});

test('VRM bone bridge: attachments and cloth only, no face tint or mesh replacement',async()=>{
  const root = new THREE.Group(), head = new THREE.Object3D(), chest = new THREE.Object3D();
  root.add(head,chest);
  const fabric = new THREE.MeshStandardMaterial(), face = new THREE.MeshStandardMaterial();
  fabric.name='Cloth_01'; face.name='Face';
  const avatar = new THREE.Mesh(new THREE.BufferGeometry(),[fabric,face]);
  root.add(avatar);
  const model = inspect({root,bones:{head,chest}});
  const fitted = (await prepare(assets,model,'her',gala))(context(1));
  assert(model.vrm && chest.children.length===2 && head.children.length===2);
  assert(!avatar.material[0].color.equals(fabric.color));
  assert.equal(avatar.material[1],face);
  fitted.dispose();
  assert.equal(avatar.material[0],fabric);
  assert.equal(head.children.length+chest.children.length,0);
});

for (const file of ['fleur','vulpek']) test('VRM fixture '+file+' retains hair, face and outfit geometry',async()=>{
  const { VRMLoaderPlugin } = await import('../character/vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js');
  const vrmLoader = new GLTFLoader();
  vrmLoader.register(parser=>new VRMLoaderPlugin(parser));
  const input = readFileSync('tools/vrm/fixtures/'+file+'.vrm');
  const gltf = await vrmLoader.parseAsync(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),'');
  const model = inspect({root:gltf.scene});
  assert(model.vrm && model.head && model.neck && model.chest);
  const originals = model.meshes.map(mesh=>({geometry:mesh.geometry,material:mesh.material}));
  const applied = (await prepare(assets,model,'her',gala))(context(1));
  assert(model.meshes.some((mesh,index)=>mesh.material!==originals[index].material));
  assert(model.head.getObjectByName('wardrobe:halo'));
  assert(model.chest.getObjectByName('wardrobe:gold'));
  model.meshes.forEach((mesh,index)=>{
    assert.equal(mesh.geometry,originals[index].geometry);
    if (/hair|face|skin/i.test(mesh.material.name)) assert.equal(mesh.material,originals[index].material);
  });
  applied.dispose();
  model.meshes.forEach((mesh,index)=>assert.equal(mesh.material,originals[index].material));
});

test('glide through actual K physics: slower descent, no lift, paired events',()=>{
  function jump(enabled) {
    const ctx = context(1), position = new THREE.Vector3(), motion=locomotion(new World(),position);
    const events = [], group = new THREE.Group(), wings = flight(ctx,group);
    for (const type of ['wings:open','wings:close']) ctx.bus.addEventListener(type,()=>events.push(type));
    motion.spawn();
    let apex=0, frames=0, moving=0;
    while(frames<140) {
      ctx.uniforms.uTime.value = frames/60;
      const step = motion.advance(1/60,1,0,frames===0);
      const player = {character:'her',active:true,position,velocity:motion.velocity,yaw:0,anim:step.grounded?'land':'air'};
      const open = wings.update(player,enabled,false);
      wings.draw(open ? player : null,'gold',false);
      if (group.children[0].visible) moving++;
      apex = Math.max(apex,position.y);
      frames++;
      if (step.grounded) break;
    }
    wings.dispose();
    assert.deepEqual(events,enabled?['wings:open','wings:close']:[]);
    assert.equal(moving>0,enabled);
    return {apex,frames};
  }
  const plain=jump(false), gliding=jump(true);
  console.log('60Hz',plain,gliding);
  assert.equal(gliding.apex,plain.apex);
  assert(gliding.frames>plain.frames && gliding.frames<140);
});

test('church GLB: sustained approach lands on the spire, launch again and restore collision',async()=>{
  const { layout, register } = await import('../village/layout.ts');
  const { scene } = await parse('public/models/village/church.glb');
  scene.updateMatrixWorld(true);
  const source = scene.getObjectByName('church_body_1');
  const positions = source.geometry.attributes.position;
  const points = Array.from({length:positions.count},(_,index)=>
    new THREE.Vector3().fromBufferAttribute(positions,index).applyMatrix4(source.matrixWorld));
  const geo = new THREE.BufferGeometry().setFromPoints(points).setIndex(source.geometry.index);
  const church = new THREE.Mesh(geo);
  church.name = 'church/glb';
  const ctx = {...context(1),world:new World()};
  register(ctx.world,layout(1),[],new Map([['church',true]]));
  ctx.scene.add(church);
  const box = ctx.world.colliders.find(item=>item.tag==='church');
  const height = box.top;
  const position = new THREE.Vector3(), motor = locomotion(ctx.world,position);
  const wings = flight(ctx,new THREE.Group());
  const player = {active:true,character:'her',anim:'idle',yaw:Math.PI,position,velocity:motor.velocity};
  motor.spawn(3.68,-15);
  const dt = 1/60;
  let peak = 0, landed = false;
  for (let frame=0;frame<540;frame++) {
    const state = motor.advance(dt,0,position.z> -33.26?-4.35:0,frame===0);
    ctx.uniforms.uTime.value += dt;
    peak = Math.max(peak,position.y);
    player.anim = state.grounded?'land':'air';
    wings.update(player,true,false,dt,peak<18.6);
    if (state.grounded) { landed = true; break; }
  }
  assert(landed && position.y>17.6 && Math.abs(position.z+34.06)<.5);
  assert.equal(wings.energy,1);
  assert(motor.advance(dt,0,0,true).jumped);
  wings.dispose();
  assert.equal(box.top,height);
});

test('two local profiles, blocked storage, invalid input, partner event and disposal',()=>{
  const data = new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(key,val)=>data.set(key,val),getItem:key=>data.get(key)}});
  assert(save('her',gala));
  assert.deepEqual(load('her'),gala);
  assert.deepEqual(load('him'),winter);
  delete globalThis.localStorage;
  assert.equal(save('him',gala),false);
  assert.deepEqual(load('him'),winter);
  assert.equal(readLook({...gala,head:'constructor'}),null);
  const bus=new EventTarget(), controller=new AbortController(), received=[];
  let sent=0;
  const publish = room(bus,controller.signal,()=>({character:'her',look:gala}),(who,look)=>received.push({who,look}));
  const emit=(name,detail)=>bus.dispatchEvent(new CustomEvent(name,{detail}));
  bus.addEventListener('net:send',event=>{sent++;emit('net:event',{...event.detail,self:false});});
  emit('net:partner',{character:'him'});
  emit('net:partner',{character:'him'});
  emit('net:event',{action:'wardrobe',character:'him',look:gala,self:true});
  emit('net:event',{action:'wardrobe',character:'him',look:{...gala,wings:'invalid'},self:false});
  assert.equal(sent,1);
  assert.deepEqual(received,[{who:'her',look:gala}]);
  controller.abort();
  publish();
  assert.equal(received.length,1);
});
