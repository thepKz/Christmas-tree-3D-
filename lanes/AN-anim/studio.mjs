import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3, Vector4, ShaderMaterial, Texture, PerspectiveCamera } from 'three';
import { World } from '../../src/core/world.ts';
import { winterMotion } from '../../src/wardrobe/winterMotion.ts';
import { winter } from '../../src/wardrobe/style.ts';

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

export async function studio(tier = 1, localRole = 'her', wind) {
  const cast = new Group();
  const ctx = { scene:new Scene(), camera:new PerspectiveCamera(47,667/375,.04,100), world:new World(), quality:{tier},
    uniforms:{uTime:{value:0},uWind:{value:wind ?? 0}}, bus:new EventTarget(), emit(){} };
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
    const model = {root:rig.root,body:rig.root.getObjectByName(role+'Body')};
    const drape = wind === undefined ? undefined : winterMotion(ctx,model,role,winter);
    actors[role] = Object.assign(actor,{animator,drape});
  }
  const center = new Vector3();
  const player = {character:localRole,position:new Vector3(),velocity:new Vector3(),yaw:0,active:true};
  ctx.player = player;
  const peer = {position:new Vector3(localRole==='her' ? .88 : 0,0,7),velocity:new Vector3(),yaw:Math.PI};
  const hugStart = localRole==='her' ? 53.032 : 52.734;
  const director = motion(ctx,cast,false);
  const orbit = follow(ctx);
  let shot;
  function lens(take) {
    const subjects = {};
    for (const role of roles) {
      const {body,rig} = actors[role];
      subjects[role] = {body,bones:rig.bones,eyeLine:rig.bones.leftEye.getWorldPosition(new Vector3()).y,relight(weight){rig.parting.value = weight; rig.update(0);}};
    }
    shot = moments(ctx,cast,subjects,new AbortController().signal);
    const kind = take === 'cheek' ? 'kiss' : take;
    const detail = {kind,lead:take==='cheek' ? localRole : 'her',active:true,yaw:take==='hug' ? Math.PI : 0};
    if (kind==='kiss') director.kissShot(detail);
    ctx.bus.dispatchEvent(new CustomEvent('social:pair',{detail}));
    orbit.reset();
  }
  function pair(take, at, speed = 1.64) {
    const elapsed = at*(take==='cheek'||take==='forehead'?6:5);
    const paired = take==='hug' && !!shot;
    ctx.uniforms.uTime.value = paired ? hugStart+elapsed : elapsed;
    if (paired) player.position.set(localRole==='her' ? 0 : .88,0,7);
    else player.position.set(take==='hands' ? -.42 : localRole==='her' ? .33 : -.33,0,take==='hands' ? elapsed*speed : 0);
    player.yaw = paired ? Math.PI : 0;
    player.velocity.z = take==='hands' ? speed : 0;
    if (shot) {
      const radius = orbit.update(dt,player.position,player.yaw,false,1.58,shot.active());
      shot.stage(dt,localRole,radius,false);
    }
    if (take === 'hands' || take === 'hug' || take === 'cheek') {
      const kind = take === 'cheek' ? 'kiss' : take;
      const lead = take==='cheek' ? localRole : 'her';
      const scene = {kind,lead,mine:localRole===lead,id:kind,active:true,
        x:paired ? .44 : 0,z:paired ? 7 : 0,yaw:player.yaw};
      director.update(player,paired ? peer : null,scene,elapsed,dt,ctx.uniforms.uTime.value);
    } else director.direct(take,actors[localRole].body,center,0,elapsed,dt);
    for (const role of roles) actors[role].drape?.update(dt,false,false);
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
