import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AnimationMixer, Group, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { winterMotion } from '../../src/wardrobe/winterMotion.ts';
import { winter } from '../../src/wardrobe/style.ts';

globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1024,height:1024});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const clips = ['Walk_Forward','Run_Forward','Turn_R','Jump_Air','Jump_Land','Idle_01'];

for (const who of ['her','him']) for (const tier of [0,1,2]) {
  test(who+' tier '+tier+': posed probes outside body, wind response, stability and reset',async()=>{
    const path = 'public/characters/'+who+'/'+who+(tier===2?'':'_lod1')+'.glb';
    const {scene:root,animations} = await loader.parseAsync(Uint8Array.from(readFileSync(path)).buffer,'');
    const actor = new Group().add(root), body = root.getObjectByName(who+'Body');
    assert.equal(body.material.alphaTest,.44);
    const mixer = new AnimationMixer(root);
    const ctx = {quality:{tier},uniforms:{uTime:{value:0},uWind:{value:0}},bus:new EventTarget()};
    const motion = winterMotion(ctx,{root,body},who,{...winter,outfit:tier===1?'winter':'star'});
    const {particles,colliders} = motion.chains;
    assert.equal(particles.length,(who==='her'?20:15)-(tier===0?4:0));
    assert(particles.length<=(tier===0?16:40));
    for (const prefix of ['scarf_back_2','coat_tail_left_2','hair_left_2','hair_side_right_2','ahoge']) {
      assert(particles.some(joint=>joint.bone.name===prefix));
    }
    const minima = {}, peak = {}, gust = {};
    let total=0;
    const point = new Vector3(), relative = new Vector3(), radii = new Vector3(), inverse = new Matrix4();
    let count=0;
    for (const name of clips) {
      mixer.stopAllAction();
      const clip = animations.find(item=>item.name===name);
      mixer.clipAction(clip).play();
      const fps = tier===0 ? 30 : 60;
      for (let frame=0;frame<fps;frame++) {
        const progress = frame/fps;
        const step = 1/fps;
        ctx.uniforms.uTime.value += step;
        ctx.uniforms.uWind.value = name==='Idle_01' ? Number(progress>=.5) : .84;
        mixer.update(name==='Idle_01' ? 0 : step);
        if (name==='Walk_Forward') actor.position.z+=1.88*step;
        if (name==='Run_Forward') actor.position.z+=4.2*step;
        if (name==='Turn_R') actor.rotation.y=Math.PI*Math.min(1,progress*3);
        actor.position.y = name==='Jump_Air' ? 2.4*progress*(1-progress) : 0;
        motion.update(step,false,false);
        actor.updateMatrixWorld(true);
        for (const {bone,rest,probe,radius} of particles) {
          point.copy(probe).applyMatrix4(bone.matrixWorld);
          const amount = bone.position.distanceTo(rest);
          peak[bone.name]=Math.max(peak[bone.name]||0,amount);
          if (name==='Idle_01' && frame===fps/2-1) gust[bone.name]=bone.position.clone();
          for (const collider of colliders) {
            relative.copy(point).applyMatrix4(inverse.copy(collider.bone.matrixWorld).invert()).sub(collider.center);
            const ratio = relative.divide(radii.copy(collider.radii).addScalar(radius)).length();
            minima[collider.name]=Math.min(minima[collider.name]??Infinity,ratio);
            if (ratio<.9999) count++;
            total++;
          }
        }
      }
    }
    const mm = value=>Math.round(1000*value*10)/10;
    const wind = ['hair_left_2','scarf_back_2','coat_tail_left_2'].map(name=>mm(body.skeleton.getBoneByName(name).position.distanceTo(gust[name])));
    const worst = Object.entries(peak).sort((left,right)=>right[1]-left[1])[0];
    console.log(who,tier,particles.length,total,'min',Object.values(minima).map(value=>value.toFixed(4)).join('/'),
      'failed',count,'peak',worst[0],mm(worst[1]),'wind mm',wind.join('/'));
    assert.equal(count,0);
    assert(Number.isFinite(worst[1]));
    assert(wind.every(value=>value>1));
    assert(worst[1]<.095);
    ctx.quality.tier = tier===0 ? 1 : 0;
    motion.update(1/60,false,false);
    assert.equal(motion.chains.particles.length,particles.length+(tier===0 ? 4 : -4));
    motion.update(1,false,false);
    assert(particles.every(joint=>joint.bone.position.equals(joint.rest)));
    motion.dispose();
  });
}
