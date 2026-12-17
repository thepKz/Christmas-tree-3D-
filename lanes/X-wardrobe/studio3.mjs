import * as THREE from 'three';
import { blender } from '../../src/character/blender';
import { fabrics } from '../../src/character/toon';
import { World } from '../../src/core/world';
import { motion } from '../../src/social/motion';
import { layout } from '../../src/village/layout';
import { stock } from '../../src/wardrobe/assets';
import { inspect, prepare } from '../../src/wardrobe/rig';
import { options, winter } from '../../src/wardrobe/style';

export async function studio(tier) {
  const renderer = new THREE.WebGLRenderer({ antialias:true });
  const canvas = renderer.domElement, scene = new THREE.Scene();
  const width = innerWidth, height = innerHeight, aspect = width/height;
  renderer.setSize(width,height);
  const camera = new THREE.OrthographicCamera(-aspect,aspect,1,-1,.01,12);
  camera.aspect = aspect;
  scene.background = new THREE.Color('#18243b');
  const ctx = { base:'/', renderer, scene, camera, canvas, world:new World(), quality:{tier},
    uniforms:{uTime:{value:2},uWind:{value:0},uReveal:{value:1}} };
  const assets = stock('/',tier), shop = fabrics(ctx);
  const outfits = Object.keys(options.outfit);
  const actors = {};
  for (const who of ['her','him']) {
    const path = '/characters/'+who+'/';
    const rig = await blender(path,await (await fetch(path+'skeleton.json')).json(),shop,new AbortController().signal);
    if (!rig) throw Error('Missing S/T rig '+who);
    const actor = new THREE.Group();
    actor.name = who;
    actor.add(rig.root);
    scene.add(actor);
    actors[who] = { actor, rig, model:inspect(rig), mixer:new THREE.AnimationMixer(rig.root) };
  }
  const social = motion(ctx,scene,true);
  const bench = layout(tier).find(site=>site.kind==='bench');
  const origin = new THREE.Vector3(), peer = { position:new THREE.Vector3(1,0,0), velocity:new THREE.Vector3(), yaw:0 };
  const contact = document.createElement('canvas');
  const brush = contact.getContext('2d');
  const poses = ['walk','run','glide','sit','hug'];
  const looks = [['ice','halo','berry'],['gold','crown','mist'],['silk','muffs','none'],
    ['ice','rose','none'],['gold','glasses','none']];
  const heads = Object.keys(options.head);
  return async function render(who,mode) {
    const {actor,rig,model,mixer} = actors[who];
    const faces = mode==='details', posed = mode==='poses';
    const rows = faces ? 2 : posed ? outfits.length : 1;
    const columns = faces ? heads.length : posed ? poses.length : outfits.length;
    const size = Math.round(height*(faces ? .94 : posed ? 1.24 : .61));
    contact.width = size*columns;
    contact.height = height*rows;
    for (let row=0;row<rows;row++) for (let column=0;column<columns;column++) {
      const index = posed ? row : column;
      const outfit = faces ? outfits.at(-1) : outfits[index];
      const pose = posed ? poses[column] : 'idle';
      const [wings,head,scarf] = looks[index%looks.length];
      const look = posed ? {...winter,outfit,wings,head,scarf} : {...winter,outfit,head:faces ? heads[column] : 'none'};
      const suit = (await prepare(assets,model,who,look))(ctx);
      const pair = pose==='hug' || pose==='sit';
      const clip = rig.baked[pair ? 'idle' : pose==='glide' ? 'air' : pose];
      mixer.stopAllAction();
      mixer.clipAction(clip).reset().play();
      mixer.setTime(clip.duration*(pose==='run' ? .24 : .32));
      if (pair) {
        const center = bench.center;
        social.update({character:who,yaw:0,position:origin},peer,
          {active:true,id:pose,kind:pose,yaw:0,lead:who,x:center.x,z:center.z},1,.016,2);
      }
      for (const entry of Object.values(actors)) entry.actor.visible = entry.actor===actor;
      actor.position.set(0,0,0);
      actor.rotation.set(0,0,0);
      const angle = faces ? (row ? .92 : 0) : ({walk:.32,run:-1.15,glide:2.88,sit:1.06,hug:-.48,idle:-.16})[pose];
      const center = faces ? model.head.getWorldPosition(new THREE.Vector3()).y+.152 : pose==='glide' ? 1.14 : .94;
      camera.zoom = faces ? 3.19 : pose==='glide' ? .79 : posed ? .93 : 1;
      camera.position.set(4*Math.sin(angle),center+.24,4*Math.cos(angle));
      camera.lookAt(0,center,0);
      camera.updateProjectionMatrix();
      suit.animate(.2,pose==='glide',true);
      scene.updateMatrixWorld(true);
      rig.update();
      renderer.render(scene,camera);
      brush.drawImage(canvas,Math.floor((width-size)/2),0,size,height,column*size,row*height,size,height);
      suit.dispose();
    }
    return contact.toDataURL('image/jpeg',.93).split(',')[1];
  };
}
