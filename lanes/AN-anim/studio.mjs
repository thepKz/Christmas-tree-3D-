import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3, Vector4, ShaderMaterial, Texture, PerspectiveCamera } from 'three';
import { World } from '../../src/core/world.ts';

registerHooks({resolve(request,context,next) {
  if (request.startsWith('.') && !/\.[a-z]+$/.test(request)) return next(request+'.ts',context);
  return next(request,context);
}});
const { animate, performers } = await import('../../src/character/animation.ts');
const { blender } = await import('../../src/character/blender.ts');
const { motion } = await import('../../src/social/motion.ts');
const { moments } = await import('../../src/character/moments.ts');
const { follow } = await import('../../src/character/camera.ts');
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => ({ bytes:Buffer.from(await blob.arrayBuffer()) });
const nativeFetch = globalThis.fetch;
globalThis.fetch = async url => String(url).startsWith('public/characters/') ? new Response(readFileSync(url)) : nativeFetch(url);
export const roles = ['her','him'];
export const dt = 1/60;

export async function studio(tier = 1) {
  const cast = new Group();
  const ctx = { scene:new Scene(), camera:new PerspectiveCamera(47,667/375,.04,100), world:new World(), quality:{tier},
    uniforms:{uTime:{value:0}}, bus:new EventTarget(), emit(){} };
  ctx.scene.add(cast);
  ctx.world.groundHeight = () => 0;
  ctx.world.floorAt = () => 0;
  const actors = {};
  const shop = { material() {
    const expression = new Vector4();
    const uniforms = { portrait:{value:new Texture()}, parting:{value:0}, expression:{value:expression} };
    return { expression, fill:new ShaderMaterial({uniforms}), outline:tier ? new ShaderMaterial() : null, update(){} };
  } };
  for (const role of roles) {
    const path = `public/characters/${role}/`;
    const contract = JSON.parse(readFileSync(path+'skeleton.json','utf8'));
    const rig = await blender(path,contract,shop,new AbortController().signal);
    if (!rig) throw Error('Rig failed '+role);
    const body = new Group();
    body.name = role;
    cast.add(body);
    body.add(rig.root);
    const animator = animate(ctx,body,rig,{},role==='her'?0:1.81);
    await animator.ready;
    const actor = performers.get(body);
    if (!actor) throw Error('Actor failed '+role);
    actors[role] = Object.assign(actor,{animator});
  }
  const center = new Vector3();
  const player = {character:'her',position:new Vector3(),velocity:new Vector3(),yaw:0,active:true};
  ctx.player = player;
  const director = motion(ctx,cast,false);
  const orbit = follow(ctx);
  let shot;
  function lens(take) {
    const subjects = {};
    for (const role of roles) {
      const {body,rig} = actors[role];
      subjects[role] = {body,bones:rig.bones,eyeLine:rig.bones.leftEye.getWorldPosition(new Vector3()).y,relight(){rig.update(0);}};
    }
    shot = moments(ctx,cast,subjects,new AbortController().signal);
    const kind = take === 'turnSmile' ? 'hug' : take === 'cheek' ? 'kiss' : take;
    const detail = {kind,lead:'her',active:true,yaw:0};
    if (kind==='kiss') director.kissShot(detail);
    ctx.bus.dispatchEvent(new CustomEvent('social:pair',{detail}));
    orbit.reset();
  }
  function pair(take, at, speed = 1.64) {
    const elapsed = at*(take==='cheek'||take==='forehead'?6:5);
    ctx.uniforms.uTime.value = elapsed;
    player.position.set(take==='hands' ? -.42 : .33,0,take==='hands' ? elapsed*speed : 0);
    player.velocity.z = take==='hands' ? speed : 0;
    if (shot) {
      const radius = orbit.update(dt,player.position,player.yaw,false,1.58,shot.active());
      shot.stage(dt,'her',radius,false);
    }
    if (take === 'hands' || take === 'hug' || take === 'cheek') {
      const kind = take === 'cheek' ? 'kiss' : take;
      director.update(player,null,{kind,lead:'her',mine:true,id:kind,active:true,x:0,z:0,yaw:0},elapsed,dt,elapsed);
    } else director.direct(take,actors.her.body,center,0,elapsed,dt);
    cast.updateMatrixWorld(true);
    if (shot) {
      ctx.scene.onBeforeRender(null,ctx.scene,ctx.camera);
      ctx.scene.updateMatrixWorld(true);
    }
  }
  return {ctx,cast,actors,director,pair,lens};
}

export function point(actor,joint,...offset) {
  return new Vector3(...offset).applyMatrix4(actor.rig.bones[joint].matrixWorld);
}
