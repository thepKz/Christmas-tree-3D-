import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { faceActing } from '../T-char-face/acting.ts';
import { blender } from '../../src/character/blender.ts';
import { fabrics } from '../../src/character/toon.ts';
import { winter } from '../../src/wardrobe/style.ts';

registerHooks({ resolve(specifier,context,resolve) {
  if (specifier.startsWith('.') && !specifier.split('/').at(-1).includes('.') && context.parentURL?.includes('/src/')) {
    return resolve(specifier+'.ts',context);
  }
  return resolve(specifier,context);
} });
const { inspect, prepare } = await import('../../src/wardrobe/rig.ts');
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
globalThis.self = globalThis;
globalThis.createImageBitmap = async()=>({width:1024,height:1024});

for (const tier of [0,1,2]) test('T8 face and silk layers compose in both mount orders, tier '+tier,async context=>{
  const fetch = globalThis.fetch;
  context.mock.method(globalThis,'fetch',async url=>typeof url==='string' && url.startsWith('file:')
    ? new Response(await readFile(new URL(url))) : fetch(url));
  context.mock.method(THREE.TextureLoader.prototype,'load',()=>new THREE.Texture());
  context.mock.method(THREE.TextureLoader.prototype,'loadAsync',async()=>new THREE.Texture());
  const ctx = {scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),base:'/',quality:{tier},
    bus:new EventTarget(),player:{anim:'idle'},uniforms:{uTime:{value:0},uWind:{value:.35},uReveal:{value:1}}};
  const shop = fabrics(ctx), controller = new AbortController(), actors = {}, fittings = {};
  context.after(()=>{ controller.abort(); shop.dispose(); });
  for (const role of ['her','him']) {
    const folder = new URL(`../../public/characters/${role}/`,import.meta.url);
    const contract = JSON.parse(await readFile(new URL('skeleton.json',folder),'utf8'));
    const rig = await blender(folder.href,contract,shop,controller.signal);
    context.after(()=>rig.dispose());
    actors[role]={body:rig.root,bones:rig.bones,eyeLine:contract.faceGuide.eyeLine,relight(){}};
    const model=inspect({root:rig.root,bones:rig.bones});
    const name=role+'-winter';
    const bytes=await readFile(`public/wardrobe/${name}.glb`);
    const {scene}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
    const equip=await prepare({get:()=>({mesh:scene.getObjectByName(name),texture:new THREE.Texture()})},model,role,winter);
    const hair=model.body.material, eyes=rig.root.getObjectByName('eye_over').material;
    fittings[role]={equip,hair,eyes,fragment:hair.fragmentShader,vertex:hair.vertexShader,compile:eyes.onBeforeCompile};
  }
  const early = fittings.her.equip(ctx);
  const acting = faceActing(ctx,actors,controller.signal);
  acting.update(1/60,undefined,'her',3.1,new THREE.Vector3(-1,0,1));
  const late = fittings.him.equip(ctx);
  for (const [role,{hair,eyes,fragment,vertex,compile}] of Object.entries(fittings)) {
    assert(!hair.fragmentShader.includes('result = blackSilk('));
    assert(hair.fragmentShader.includes('float graphite'));
    assert(hair.fragmentShader.includes('dot(halo,'));
    assert(hair.fragmentShader.includes('grazing *= mix('));
    assert.equal(hair.vertexShader.includes('.6*profilePart'),role==='her');
    assert.equal(hair.vertexShader.includes('profile = profilePart'),role==='her');
    const shader = {vertexShader:eyes.vertexShader};
    eyes.onBeforeCompile(shader,{});
    assert.equal(eyes.defines.FRINGE_INK,1);
    assert.equal(shader.vertexShader.match(/mix\(\.055,1\.,play\)/g)?.length,2);
    (role==='her' ? early : late).dispose();
    assert.equal(eyes.onBeforeCompile,compile);
    assert(eyes.vertexShader.includes('_fringe_ink'));
    assert.equal(hair.vertexShader,vertex);
    assert.equal(hair.fragmentShader,fragment);
  }
});
