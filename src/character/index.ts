import { walkOverview } from '../render/mobileTier.ts';
import * as THREE from 'three';
import type { Ctx, SceneModule, BusEvents } from '../types';
import { plazaLink, preloadFetch, prioritizePair } from '../render/plazaLink.ts';
import { deliver } from './delivery.ts';
import { dissolve } from './dissolve.ts';
import { PoseGroup, shareSkinPalettes } from '../render/skinPalettes.ts';
import type { Partner } from '../net/sync';
import { animate, type Gait } from './animation';
import { follow } from './camera';
import { moments } from './moments';
import { fallback } from './fallback';
import { controls } from './input';
import { locomotion } from './physics';
import { fabrics } from './toon';
import { tuneMToon } from './mtoon';
import { attachVrmDebug } from './vrm/debug';
import { hasVrm } from './vrm-manifest.ts';
import type { Character, ClipSlots, Rig } from './rig';

export type { Character, ClipSlots } from './rig';

function actor(ctx: Ctx, name: Character, fabricsShared: ReturnType<typeof fabrics>, signal: AbortSignal) {
  const body = new PoseGroup();
  body.name = name;
  const clips: ClipSlots = {};
  body.userData.clips = clips;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.81,.56),new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{opacity:{value:.54}},
    vertexShader:`varying vec2 point;
      void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 point;uniform float opacity;
      void main(){gl_FragColor=vec4(.009,.006,.022,opacity*(1.-smoothstep(.05,1.,dot(point,point))));}`,
  }));
  shadow.rotation.x = -Math.PI/2;
  body.add(shadow);
  let current: Rig, eyeLine = 1.45;
  function mount(rig: Rig, previous?: ReturnType<typeof animate>) {
    body.held = false;
    current = rig;
    const eye = rig.root.getObjectByName('leftEye');
    if (eye) eyeLine = eye.getWorldPosition(new THREE.Vector3()).y;
    body.add(rig.root);
    return animate(ctx,body,rig,clips,name === 'her' ? 0 : 1.81,previous?.snapshot());
  }
  let animator = mount(fallback(ctx.quality.tier,name,fabricsShared));
  let transition: { fade:ReturnType<typeof dissolve>; outgoing:typeof animator } | undefined;
  function finish() {
    transition?.fade.dispose();
    transition?.outgoing.dispose();
    transition = undefined;
  }
  function replace(rig?: Rig | null) {
    if (!rig) return;
    if (signal.aborted) { rig.dispose(); return; }
    if ('version' in rig && document.documentElement.dataset.ready !== '1') {
      const discard = () => rig.dispose();
      signal.addEventListener('abort',discard,{once:true});
      window.addEventListener('scene-ready',() => {
        signal.removeEventListener('abort',discard);
        replace(rig);
      },{once:true,signal});
      return;
    }
    if (ctx.quality.tier < 2 && 'version' in rig) shareSkinPalettes(rig.root,body);
    if (!rig.baked) tuneMToon(rig.root,name);
    if ('version' in rig && ctx.player?.active && body.visible && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      rig.bones.head.rotation.copy(current.bones.head.rotation);
      if (current.expression) rig.expression?.copy(current.expression);
      transition = {fade:dissolve(current.root,rig.root),outgoing:animator};
    } else {
      body.remove(current.root);
      animator.dispose();
    }
    animator = mount(rig,animator);
  }
  function load() {
    if (signal.aborted) return Promise.resolve();
    if (hasVrm(name)) {
      return new Promise<void>(first => {
        void deliver(ctx.base,name,signal,async bytes => {
          const {parseVrm, fitsVrmBudget, fetchGarmentDetail} = await import('./vrm');
          const rig = await parseVrm(bytes,name,ctx,signal,await fetchGarmentDetail(ctx.base,name,signal));
          // Compile the VRM's MToon + outline programs off the main thread before the rig is shown;
          // otherwise all of them link synchronously on the first village frame (measured ~1 s freeze).
          if (fitsVrmBudget(rig)) {
            // Best effort only: a failed precompile must never stop the characters from mounting.
            if (typeof ctx.renderer?.compileAsync === 'function') {
              try { await (await import('../render/warmup')).compileBoth(ctx.renderer, rig.root, ctx.camera, ctx.scene); }
              catch { /* render path compiles on first draw */ }
            }
            return rig;
          }
          rig.dispose();
          return null;
        },first).then(replace);
      });
    }
    const request = new AbortController();
    const cancel = () => request.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const packed = plazaLink();
    const timer = setTimeout(cancel, packed ? 90000 : 12000);
    if (packed) preloadFetch(ctx.base+'characters/'+name+'/'+name+'_lod1.glb', 'low');
    void import('./avatar').then(module => module.avatar(ctx.base,name,request.signal,fabricsShared))
      .then(rig => request.signal.aborted ? rig?.dispose() : replace(rig))
      .catch(() => {
        if (!request.signal.aborted) console.warn(`Không tải được ${name}.vrm, dùng nhân vật có sẵn.`);
      }).finally(() => {
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
      });
    return Promise.resolve();
  }
  return { body, load, finish, get bones() { return current.bones; }, get eyeLine() { return eyeLine; },
    relight(weight: number) {
      if (current.parting) current.parting.value = weight;
      if (current.baked) current.update(0);
    },
    update(dt: number, gait: Gait, target: THREE.Vector3, audible: boolean) {
      if (current.parting) current.parting.value = 0;
      const position = body.position;
      const altitude = position.y - ctx.world.floorAt(position.x,position.z,position.y-.34,.1);
      shadow.position.y = .014 - altitude;
      shadow.material.uniforms.opacity.value = .54 / (1 + Math.max(0,altitude));
      if (transition) {
        if (transition.fade.tick(dt)) finish();
        else transition.outgoing.update(dt,gait,target,false);
      }
      return animator.update(dt,gait,target,audible);
    },
    dispose() { finish(); animator.dispose(); shadow.geometry.dispose(); shadow.material.dispose(); },
  };
}

export async function createCharacter(ctx: Ctx): Promise<SceneModule> {
  const query = new URLSearchParams(globalThis.location?.search);
  if (query.has('vrm')) {
    return (await import('./vrm/preview')).createVrmPreview(ctx);
  }
  const object = new THREE.Group();
  object.name = 'character';
  object.visible = false;
  const { camera, world } = ctx;
  const controller = new AbortController();
  if (query.has('debug')) attachVrmDebug(controller.signal);
  const shared = fabrics(ctx);
  ctx.bus.addEventListener('world:enter',shared.scan,{signal:controller.signal});
  ctx.bus.addEventListener('world:exit',shared.scan,{signal:controller.signal});
  const actors = { her:actor(ctx,'her',shared,controller.signal), him:actor(ctx,'him',shared,controller.signal) };
  object.add(actors.her.body,actors.him.body);
  const position = new THREE.Vector3(), plaza = new THREE.Vector3(), tree = new THREE.Vector3();
  const attention = new THREE.Vector3();
  const motion = locomotion(world,position,true), companion = locomotion(world,plaza);
  const orbit = follow(ctx);
  const director = moments(ctx,object,actors,controller.signal);
  const player = { position, active:false, character:'her' as Character, yaw:Math.PI, velocity:motion.velocity,
    anim:'idle', emote:null as Gait['emote'] };
  const partnerName = player.character === 'her' ? 'him' : 'her';
  let second: Promise<void> | undefined;
  const loadPartner = () => second ??= actors[partnerName].load();
  prioritizePair(actors[player.character].load().then(loadPartner));
  const gait: Gait = { speed:0, vertical:0, turn:0, grounded:true, emote:null };
  const idle: Gait = { ...gait };
  const saved = { position:new THREE.Vector3(), quaternion:new THREE.Quaternion(), zoom:1, fov:40 };
  let wavingUntil = 0;
  let partner: Partner['position'] | undefined;
  ctx.bus.addEventListener('net:partner',event => {
    const remote = (event as CustomEvent<Partner | null>).detail;
    partner = remote?.position;
    if (!remote || !player.active || player.character !== 'him' || position.x !== 0 || position.z !== 7) return;
    const { velocity, position: other } = remote;
    if (!player.velocity.lengthSq() && !velocity.x && !velocity.y && !velocity.z &&
        position.distanceToSquared(other) < .0001) motion.spawn(0,7,other);
  },{signal:controller.signal});
  let paired = false;
  ctx.bus.addEventListener('social:pair', event => {
    paired = !!(event as CustomEvent).detail?.active;
  },{signal:controller.signal});
  let idleDebt = 0;
  let idleActor: THREE.Group | undefined;
  function respawn() {
    idleDebt = 0;
    idleActor = undefined;
    motion.spawn(0,7,partner);
    companion.spawn(camera.aspect < .85 ? .69 : .94,6.04);
    player.yaw = Math.PI;
    wavingUntil = 0;
    director.reset();
    orbit.reset();
    orbit.update(0,position,player.yaw,false);
  }
  const input = controls(ctx.canvas,orbit,choice => {
    player.character = choice;
    if (choice === partnerName) void loadPartner();
  },respawn,
    () => { wavingUntil = ctx.uniforms.uTime.value + 1.72; }, ctx.config.herName);
  function visible(active: boolean) {
    if (active === player.active) return;
    object.visible = player.active = active;
    input.visible(active);
    if (active) {
      saved.position.copy(camera.position);
      saved.quaternion.copy(camera.quaternion);
      saved.zoom = camera.zoom;
      saved.fov = camera.fov;
      camera.zoom = 1;

      shared.scan();
      respawn();
      ctx.player = player;
    } else {
      actors.her.finish();
      actors.him.finish();
      director.reset();
      partner = undefined;
      camera.position.copy(saved.position);
      camera.quaternion.copy(saved.quaternion);
      camera.zoom = saved.zoom;
      camera.fov = saved.fov;
      if (ctx.player === player) ctx.player = null;
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  ctx.bus.addEventListener('mode:change',event => {
    visible((event as CustomEvent<BusEvents['mode:change']>).detail.mode === 'walk');
  },{signal:controller.signal});

  function update(dt: number) {
    if (!player.active) return;
    const command = input.read();
    const yaw = orbit.yaw();
    const east = Math.sin(yaw)*command.forward - Math.cos(yaw)*command.right;
    const north = Math.cos(yaw)*command.forward + Math.sin(yaw)*command.right;
    const moving = Math.abs(east)+Math.abs(north) > .01;
    const step = motion.advance(dt,east,north,command.jump);
    if (step.jumped) ctx.emit('sound:sfx',{name:'jump'});
    const difference = Math.atan2(east,north)-player.yaw;
    const cap = 4*Math.PI*dt;
    const change = moving ? THREE.MathUtils.clamp(Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-dt*14)),-cap,cap) : command.turn*dt*2.7;
    player.yaw += change;
    gait.turn = change / Math.max(dt,.001);
    gait.vertical = player.velocity.y;
    gait.grounded = step.grounded;
    gait.anticipation = motion.anticipation;
    gait.speed = step.speed;
    if (moving || !step.grounded) wavingUntil = 0;
    player.emote = gait.emote = ctx.uniforms.uTime.value < wavingUntil ? 'wave' : null;
    const lead = actors[player.character], other = actors[player.character === 'her' ? 'him' : 'her'];
    const wasHeld = lead.body.held;
    lead.body.held = other.body.held = false;
    const distance = orbit.update(dt,position,player.yaw,moving || !step.grounded || command.jump,lead.eyeLine,director.active());
    director.stage(dt,player.character,distance,orbit.interrupted());
    lead.body.visible = distance > .33;
    lead.body.position.copy(position);
    lead.body.rotation.y = player.yaw;
    const range = camera.position.distanceToSquared(other.body.position);
    const distantIdle = walkOverview(ctx) && !partner && !paired && !gait.emote && !director.active() &&
      other.body.visible && idleActor === other.body && range > (moving ? 1.9 : 2.2)**2;
    const separation = plaza.distanceToSquared(position);
    other.body.visible = separation > .39 && plaza.distanceToSquared(camera.position) > .42;
    other.body.position.copy(plaza);
    attention.subVectors(camera.position,position);
    const toward = attention.x*(position.x-plaza.x) + attention.z*(position.z-plaza.z);
    const near = 1-THREE.MathUtils.smoothstep(separation,2.5,8);
    attention.multiplyScalar(.46*near*THREE.MathUtils.smoothstep(toward,0,2)).add(position);
    other.body.rotation.y = Math.atan2(attention.x-plaza.x,attention.z-plaza.z);
    player.anim = lead.update(dt,gait,separation < 10 ? plaza : tree,true);
    idle.emote = gait.emote && separation < 18 ? 'wave' : null;
    const interval = range > 8**2 ? 1/8 : range > 4**2 ? 1/11 : 1/14;
    const stagger = distantIdle && !!lead.body.rig && !!other.body.rig && other.body.visible &&
      distance >= 2.3 && player.anim === 'idle' && !moving && !motion.anticipation && step.speed < .01;
    const due = idleDebt + dt >= interval;
    lead.body.held = stagger && !wasHeld && due;
    if (distantIdle && other.body.visible && (!due || (stagger && wasHeld))) {
      other.body.held = true;
      idleDebt += dt;
    } else {
      if (other.body.visible) other.update(dt + (idleActor === other.body ? idleDebt : 0),idle,attention,false);
      idleActor = other.body;
      idleDebt = 0;
    }
  }
  return { name:'character',object,update,dispose() {
    visible(false);
    controller.abort();
    input.dispose();
    actors.her.dispose();
    actors.him.dispose();
    shared.dispose();
    object.removeFromParent();
  } };
}
