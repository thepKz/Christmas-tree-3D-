import * as THREE from 'three';
import type { Ctx } from '../types';
import { cueVfx } from '../vfx/cue';
import { joints, palette, sides, type Motion, type ClipSlots, type Rig } from './rig';
import { onLocomotion } from './camera';
import type { Actor, Cue } from './perform';
import { isVrmBody } from './vrm/pose';

export const performers = new WeakMap<THREE.Object3D,Actor>();

export function cueMotion(body: THREE.Object3D, name: Cue, direction = 1) {
  const actor = performers.get(body);
  actor?.trigger(name,direction);
  return Boolean(actor);
}

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;

function pendulum(length: number, offset: number, bodyRadius: number) {
  let previous = 0, angle = 0;
  return (dt: number, drive: number) => {
    const steps = Math.max(1,Math.ceil(dt * 90));
    const seconds = dt / steps;
    for (let step = 0; step < steps; step++) {
      const next = angle + (angle - previous) * Math.exp(-seconds * 10) + (drive - angle) * 115 * seconds ** 2;
      previous = angle;
      const height = length * Math.cos(next);
      const cap = Math.max(0,height - .31);
      const clearance = Math.sqrt(Math.max(0,bodyRadius ** 2 - cap ** 2));
      angle = clamp(next, Math.asin(clamp((clearance-offset)/length,-.4,.7)), 1.09);
    }
    return angle;
  };
}

export type Gait = { speed: number; vertical: number; turn: number; grounded: boolean; anticipation?: number; emote: 'wave' | 'hug' | null };

interface Stride {
  phase: number; air: number; landing: number; movement: number; run: number; salute: number; hug: number;
  previousSpeed: number; grounded: boolean; warmth: number; glance: number; resting: number;
}

export function animate(ctx: Ctx, body: THREE.Group, rig: Rig, clips: ClipSlots, phaseOffset: number, stride?: Stride) {
  const { bones, cloth } = rig;
  const cues = new AbortController();
  let disposed = false;
  let film: Actor | undefined;
  async function prepare() {
    if ((!rig.baked?.idle && !('character' in rig)) || !rig.root.getObjectByName('upperChest') || (body.name !== 'her' && body.name !== 'him')) return;
    const rest = bones.hips.position.clone();
    palette(rig.root,body.name === 'her');
    const { perform } = await import('./perform');
    if (disposed) return;
    mixer.stopAllAction();
    action = null;
    film = perform(ctx,body,rig,rest,phaseOffset);
    performers.set(body,film);
    if (ctx.bus) onLocomotion(ctx.bus,cue => {
      if (cue.character === body.name && !film?.external) film?.trigger(cue.clip,cue.radians);
    },cues.signal);
  }
  const hips = bones.hips.position.y;
  const tail = pendulum(.25,.17,.178), edge = pendulum(.27,.206,.17);
  const hair = pendulum(.21,.15,.154), tips = pendulum(.16,.18,.166), coat = pendulum(.33,.172,.153);
  const curls = sides.map(() => pendulum(.165,.148,.133));
  const mixer = new THREE.AnimationMixer(rig.root);
  const played = rig.baked ? joints.map(name => bones[name].quaternion.clone()) : [];
  let state: Motion = 'idle', action: THREE.AnimationAction | null = null;
  let phase = 0, air = 0, landing = 0, movement = 0, run = 0, salute = 0, hug = 0, previousSpeed = 0;
  let grounded = true;
  let warmth = 0, glance = 0, resting = 0;
  if (stride) ({phase,air,landing,movement,run,salute,hug,previousSpeed,grounded,warmth,glance,resting} = stride);
  const foot = new THREE.Vector3();
  const heights = [0,0];
  const ready = prepare().catch(() => console.warn('Không tải được chuyển động, dùng clip có sẵn.'));

  function update(dt: number, gait: Gait, target: THREE.Vector3, audible: boolean) {
    if (!film?.external && isVrmBody(rig.root)) rig.root.relaxArms();
    const { speed, turn, vertical, emote } = gait;
    const time = ctx.uniforms.uTime.value + phaseOffset;
    const position = body.position;
    const breathing = Math.sin(time * 2.47);
    const yaw = body.rotation.y;
    const look = Math.atan2(target.x - position.x, target.z - position.z) - yaw;
    const delta = Math.atan2(Math.sin(look), Math.cos(look));
    if (!grounded && gait.grounded) landing = 1;
    grounded = gait.grounded;
    landing = Math.max(0,landing - dt * 5);
    state = !grounded ? vertical > 3 ? 'start' : 'air' : landing > .1 ? 'land' : emote ??
      (speed > 2.55 ? 'run' : speed > .06 ? 'walk' : Math.abs(turn) > .22 ? 'turn' : 'idle');
    if (film && !clips[state]) {
      if (action) { mixer.stopAllAction(); action = null; }
      if (!film.external) film.solo(dt,gait,target,audible);
      film.external = false;
      return state;
    }
    const { baked } = rig;
    resting = state==='idle' && !clips.idle ? resting+dt : 0;
    const still = THREE.MathUtils.smoothstep(resting,.6,1.3);
    const warmTime = (time+phaseOffset*3)%15;
    const warm = 1-THREE.MathUtils.smoothstep(Math.abs(warmTime-9),1.04,1.96);
    warmth = damp(warmth,cloth ? still*warm : 0,resting ? 10 : 21,dt);
    const rub = warmth*Math.sin(time*14.3);
    const watch = Math.sin(time*.89)+.43*Math.sin(time*2.3);
    glance = damp(glance,watch*.22*still*(1-warmth),4,dt);
    const motion = state === 'turn' && turn < 0 ? 'turnRight' : state === 'idle' && still*warm > .5 ? 'cold' : state;
    const desired = clips[state] ?? baked?.[motion];
    if (desired !== action?.getClip()) {
      action?.fadeOut(.17);
      const fade = action !== null || !baked;
      action = desired ? mixer.clipAction(desired).reset().play() : null;
      if (action && fade) action.fadeIn(.17);
      if (action && baked && (state === 'start' || state === 'land' || state === 'wave' || state === 'hug')) {
        action.setLoop(THREE.LoopOnce,1);
        action.clampWhenFinished = true;
      }
    }
    movement = damp(movement, Math.min(1, speed * 1.5), 13, dt);
    run = damp(run, clamp((speed-1.9)/2.35,0,1), 10, dt);
    air = damp(air, Number(!grounded), 22, dt);
    salute = damp(salute, Number(state === 'wave'), 12, dt);
    hug = damp(hug, Number(state === 'hug'), 9, dt);
    const step = (speed / (1.46 + run * .99) + Math.min(1,Math.abs(turn)) * .26) * dt * Math.PI * 2;
    const next = phase + step;
    if (audible && grounded && speed > .23 && Math.floor((phase+1.57)/Math.PI) !== Math.floor((next+1.57)/Math.PI)) {
      cueVfx(ctx, { kind:'step', left:Math.sin(next) > 0 });
      ctx.emit('sound:sfx',{name:'step-snow'});
    }
    phase = next % (Math.PI * 2);
    const stride = movement * (1-air);
    const turnStep = Math.min(1, Math.abs(turn) * .4) * (1-movement);
    const swing = Math.sin(phase) * stride;
    const bounce = (.031 + run*.016) * (Math.cos(phase * 2)-1) * stride;
    const crouch = Math.max(Math.sin(Math.PI * landing) * .105, (gait.anticipation ?? 0)*.077);
    const angle = clamp(turn, -2, 2);
    const attention = (1 - movement*.8) * (Math.abs(delta) < 2.06 ? 1 : 0);
    if (rig.expression) {
      const cycle = time % 17.7;
      const blink = Math.min(Math.abs(cycle-2.2), Math.abs(cycle-6.1), Math.abs(cycle-11.7), Math.abs(cycle-15.2));
      const gaze = attention*clamp(delta-(baked ? 0 : bones.head.rotation.y),-.62,.62)*(1-warmth)+glance;
      const fond = still * THREE.MathUtils.smoothstep(Math.sin(time*1.38 + .4),-.48,.94);
      const smile = Math.max(salute, hug*.68, air*.84, warmth*.28, fond*.54);
      rig.expression.set(damp(rig.expression.x,gaze*.37,11,dt), .049*attention+.02*breathing-.2*warmth,
        1-THREE.MathUtils.smoothstep(blink,.044,.14), smile);
    }
    if (baked) {
      for (let index = 0; index < played.length; index++) {
        const joint = bones[joints[index]].quaternion;
        if (!joint.equals(played[index])) joint.copy(played[index]);
      }
      mixer.update(dt);
      for (const [index,pose] of played.entries()) pose.copy(bones[joints[index]].quaternion);
      if (ctx.camera) {
        const camera = ctx.camera.position;
        const bearing = Math.atan2(camera.x-position.x,camera.z-position.z) - yaw;
        const side = Math.atan2(Math.sin(bearing),Math.cos(bearing));
        const profile = THREE.MathUtils.smoothstep(Math.abs(side),.56,2.46)
          * (1-THREE.MathUtils.smoothstep(Math.abs(side),2.2,3.08));
        const distance = THREE.MathUtils.smoothstep(camera.distanceToSquared(position),4,9);
        bones.head.rotateY(Math.sign(side)*profile*1.04*distance);
      }
      rig.update(dt);
      return state;
    }
    const previousYaw = bones.head.rotation.y;
    bones.spine.rotation.set(.045*movement+.132*run + crouch + .008*breathing, -.135*swing + .059*angle, -.038*angle);
    bones.head.rotation.set(damp(bones.head.rotation.x,-.026-.095*run-attention*.059+breathing*.022+.275*warmth-.15*glance,6,dt),
      damp(bones.head.rotation.y,(1-warmth)*attention*clamp(delta,-.36,.36)+angle*.12+glance,6,dt),.035*Math.sin(time*1.65)+salute*.084);
    bones.hips.rotation.y = swing * .094;

    const settle = .003*breathing + bounce - .005 - crouch;
    bones.hips.position.y = hips + settle / rig.root.scale.y;
    for (const [index,side] of sides.entries()) {
      const sign = index ? -1 : 1;
      const wave = index ? salute : 0;
      const beat = sign * Math.cos(phase);
      const lift = Math.max(0,beat) * (stride * (.076 + .136*run) + turnStep*.056);
      const thigh = bones[`${side}UpperLeg`], shin = bones[`${side}LowerLeg`], ankle = bones[`${side}Foot`];
      foot.set(.088*sign,0,sign * swing * (.294 + run*.084));
      const lateral = position.x + foot.x * Math.cos(yaw) + foot.z * Math.sin(yaw);
      const depth = position.z - foot.x * Math.sin(yaw) + foot.z * Math.cos(yaw);
      const level = grounded ? ctx.world.floorAt(lateral,depth,position.y,.062) : position.y;
      heights[index] = damp(heights[index], clamp(level - position.y,0,.28),22,dt);
      const reach = .751 + settle - heights[index] - lift;
      const flex = Math.acos(clamp(Math.hypot(foot.z,reach)/.751,.48,1));
      thigh.rotation.x = -.5*air*(index ? .12 : 1.7) - (Math.atan2(foot.z,reach)+flex) * (1-air);
      shin.rotation.x = 2*flex*(1-air) + air*(index ? .82 : .73);
      ankle.rotation.x = -thigh.rotation.x - shin.rotation.x + 1.24*lift + .23*air;
      const upper = bones[`${side}UpperArm`], forearm = bones[`${side}LowerArm`];
      const rest = cloth ? 0 : -Math.PI / 2;
      upper.rotation.set(.055+sign*swing*(.38+.35*run) + run*.42 - hug*1.21 - wave*.54,0,
        sign*(rest+.161+.021*breathing+.21*air+.89*wave+.34*hug),'XYZ');
      const elbow = -.179-.72*run-.31*air-.11*movement-wave*.18-.48*hug;
      forearm.rotation.set(cloth ? elbow : 0,cloth ? 0 : sign*elbow,
        sign*(wave*(1.87+.36*Math.sin(time*10)) - .074 - hug*.59));
      const hand = bones[`${side}Hand`];
      hand.rotation.z = sign*wave*.26*Math.cos(time*10);
      if (cloth && warmth>.0001) {
        upper.rotation.x = THREE.MathUtils.lerp(upper.rotation.x,-.52,warmth)+sign*.067*rub;
        upper.rotation.z = THREE.MathUtils.lerp(upper.rotation.z,sign*.25,warmth);
        forearm.rotation.x = THREE.MathUtils.lerp(forearm.rotation.x,-2.09,warmth)+sign*.049*rub;
        const inward = Math.abs(upper.position.x) > .19 ? .966 : .82;
        forearm.rotation.z = THREE.MathUtils.lerp(forearm.rotation.z,-sign*inward,warmth);
      }
      if (cloth) {
        hand.rotation.z += sign*.69*warmth;
        hand.rotation.y = sign*.68*warmth;
      }
    }
    if (cloth) {
      const gust = ctx.uniforms.uWind.value * (.5 + .5*Math.sin(time*3.7));
      const pull = .035 + speed*.137 + gust*.19 + (speed-previousSpeed)*.22 + air*.2;
      cloth.scarf.rotation.set(tail(dt,pull),0,.15*angle + .065*swing);
      cloth.fringe.rotation.set(edge(dt,.38*pull+.12*Math.sin(time*6)),0,.09*Math.sin(time*4)*gust);
      cloth.locks.rotation.set(hair(dt,.43*pull),-.085*angle,.053*swing);
      cloth.tips.rotation.x = tips(dt,pull*.18+.065*Math.sin(time*4));
      const sway = clamp((bones.head.rotation.y-previousYaw)/Math.max(dt,.001)+angle,-3,3);
      for (const [index,side] of sides.entries()) {
        const sign = index ? -1 : 1;
        const curl = curls[index](dt,pull*.27+sign*(sway*.14+.11*swing)+.055*Math.sin(time*3.2+index));
        cloth[`${side}Curl`].rotation.set(.37*curl,-.09*sway,sign*(.57*curl+.031));
      }
      cloth.hem.rotation.set(coat(dt,pull*.115),0,.022*swing);
      const left = bones.leftUpperLeg.rotation.x, right = bones.rightUpperLeg.rotation.x;
      cloth.front.rotation.x = Math.min(0,Math.min(left,right)+.11)*.86;
      cloth.back.rotation.x = Math.max(0,Math.max(left,right)-.1)*.78;
    }
    previousSpeed = speed;
    if (mixer.stats.actions.inUse > 0) mixer.update(dt);
    rig.update(dt);
    return state;
  }
  function snapshot(): Stride {
    return {phase,air,landing,movement,run,salute,hug,previousSpeed,grounded,warmth,glance,resting};
  }
  return { update, ready, snapshot, dispose() {
    disposed = true;
    cues.abort();
    if (film && performers.get(body) === film) performers.delete(body);
    mixer.stopAllAction(); mixer.uncacheRoot(rig.root); rig.dispose();
  } };
}
