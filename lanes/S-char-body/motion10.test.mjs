import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { winterMotion } from '../../src/wardrobe/winterMotion.ts';
import { winter } from '../../src/wardrobe/style.ts';

const hooks = registerHooks({resolve(specifier,context,next) {
  return next(specifier.startsWith('.') && !specifier.split('/').at(-1).includes('.') ? specifier+'.ts' : specifier,context);
}});
const { animate } = await import('../../src/character/animation.ts');
hooks.deregister();
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1024,height:1024});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function stage(who,low) {
  const file = readFileSync(`public/characters/${who}/${who}${low?'_lod1':''}.glb`);
  const { scene:root,animations } = await loader.parseAsync(Uint8Array.from(file).buffer,'');
  const body = root.getObjectByName(who+'Body');
  const bones = Object.fromEntries(body.skeleton.bones.map(bone=>[bone.name,bone]));
  const actor = new Group().add(root), peer = new Group();
  actor.name = who;
  peer.name = who==='her'?'him':'her';
  const scene = new Group().add(actor,peer);
  actor.position.z=7;
  actor.rotation.y=Math.PI;
  peer.position.set(-1,0,6);
  const rendered = new Group();
  rendered.name=peer.name+'Body';
  rendered.matrixWorld.makeTranslation(1,0,6);
  peer.add(rendered);
  const ctx = {scene,bus:new EventTarget(),player:{character:who,active:true,anim:'idle',position:actor.position},
    uniforms:{uTime:{value:0},uWind:{value:.4}},quality:{tier:1}};
  const baked = {idle:animations.find(clip=>clip.name==='Idle_01'),walk:animations.find(clip=>clip.name==='Walk_Forward')};
  const animator = animate(ctx,actor,{root,bones,baked,update(){},dispose(){}},{},0);
  const motion = winterMotion(ctx,{root,body},who,winter);
  const snapshots = {};
  function tick(count,dt=1/60,speed=0,reduced=false) {
    for (let index=0;index<count;index++) {
      ctx.uniforms.uTime.value+=dt;
      actor.position.z-=speed*dt;
      ctx.player.anim=animator.update(dt,{speed,vertical:0,turn:0,grounded:true,emote:null},peer.position,false);
      for (const name of ['head','leftUpperArm','rightUpperArm']) snapshots[name]=bones[name].quaternion.clone();
      motion.update(dt,reduced,false);
    }
  }
  return {ctx,actor,bones,tick,motion,angle:name=>bones[name].quaternion.angleTo(snapshots[name])};
}

for (const who of ['her','him']) for (const low of [true,false]) {
  test(`${who} low=${low}: four eligible idles, 300 ms blends and return to the playing clip`,async context=>{
    for (const [index,name] of ['scarf','tree','warm','partner'].entries()) {
      const random = context.mock.method(Math,'random',()=>0);
      const {ctx,actor,bones,tick,motion,angle}=await stage(who,low);
      random.mock.mockImplementation(()=>.01+index/4);
      tick(120);
      assert(angle('head')<.01);
      tick(9);
      const halfway = angle('head');
      tick(9);
      const peak = angle('head');
      assert(peak>.15 && halfway/peak>.38 && halfway/peak<.67,`${name}: ${halfway} / ${peak}`);
      const position = bone=>actor.worldToLocal(bones[bone].getWorldPosition(new Vector3()));
      const right = position('rightHand'), left = position('leftHand');
      const height = who==='her'?1.356:1.435;
      if (name==='warm' || name==='scarf') {
        assert(right.y>height-.17 && right.z>.17 && right.z<.36,`${name} wrist ${right.toArray()}`);
        if (name==='warm') assert(left.y>height-.1 && left.distanceTo(right)<.22);
        else assert(left.y<height-.38);
      } else if (name==='tree') assert(bones.head.rotation.x<-.22);
      else assert(bones.head.rotation.y<-.38);
      ctx.bus.dispatchEvent(new CustomEvent('social:pair',{detail:{active:true}}));
      tick(9);
      assert(angle('head')<peak*.65 && angle('head')>peak*.34);
      tick(10);
      assert(angle('head')<1e-6 && angle('rightUpperArm')<1e-6);
      motion.dispose();
      random.mock.restore();
    }
  });
  test(`${who} low=${low}: walk drives loaded scarf, hair and hem, reset on warp, reduce and dispose`,async()=>{
    const {actor,bones,tick,motion}=await stage(who,low);
    const tips=['scarf_back_2','hair_left_2','coat_tail_left_2'];
    const rest=tips.map(name=>bones[name].position.clone());
    const travel=()=>rest.map((start,index)=>start.distanceTo(bones[tips[index]].position));
    for(const name of tips) {
      const {skinIndex,skinWeight}=actor.getObjectByName(who+'Body').geometry.attributes;
      const joint=actor.getObjectByName(who+'Body').skeleton.bones.indexOf(bones[name]);
      assert(skinIndex.array.some((value,index)=>value===joint && skinWeight.array[index]>0),name+' is unweighted');
    }
    tick(24,1/30,1.88);
    console.log(who,low,'tip mm',travel().map(value=>+(1000*value).toFixed(2)));
    assert(travel().every(distance=>distance>.0005 && distance<.065));
    actor.position.z+=8;
    tick(1);
    assert.deepEqual(travel(),[0,0,0]);
    tick(20,1/60,1.88);
    tick(1,1/60,0,true);
    assert.deepEqual(travel(),[0,0,0]);
    tick(12,1/60,1.88);
    motion.dispose();
    assert.deepEqual(travel(),[0,0,0]);
  });
}
