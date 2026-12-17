import { MathUtils, Quaternion, Vector3, type Object3D, type Skeleton } from 'three';
import type { Character } from '../character/rig';
import type { Ctx } from '../types';
import type { Walker } from './flight';
import type { Model } from './rig';
import type { Look } from './style';

const { clamp, smoothstep } = MathUtils;
const blend = .3;
type Gesture = 'scarf' | 'tree' | 'warm' | 'partner';

function spring(stiffness: number, damping: number) {
  let value = 0, velocity = 0;
  return {
    reset() { value = velocity = 0; },
    step(dt: number, target: number) {
      const count = Math.ceil(dt*90), step = dt/count;
      for (let index=0;index<count;index++) {
        velocity += ((target-value)*stiffness-velocity*damping)*step;
        value += velocity*step;
      }
      return value;
    },
  };
}

function armPose(skeleton: Skeleton, side: 'left' | 'right', scarf: boolean) {
  const upper = skeleton.getBoneByName(side+'UpperArm')!;
  const lower = skeleton.getBoneByName(side+'LowerArm')!;
  const hand = skeleton.getBoneByName(side+'Hand')!;
  const sign = side==='left' ? 1 : -1;
  const span = upper.position.x + upper.parent!.position.x;
  const wrist = new Vector3(sign*(scarf ? .138 : .088)-span,scarf ? -.099 : -.006,scarf ? .234 : .242);
  const length = wrist.length(), first = lower.position.length(), second = hand.position.length();
  const along = (first*first-second*second+length*length)/(2*length);
  const axis = wrist.clone().normalize();
  const elbow = new Vector3(sign*.3,-1,.12);
  elbow.addScaledVector(axis,-axis.dot(elbow)).setLength(Math.sqrt(Math.max(0,first*first-along*along))).addScaledVector(axis,along);
  const shoulder = new Quaternion().setFromUnitVectors(lower.position.clone().normalize(),elbow.clone().normalize());
  const forearm = new Quaternion().setFromUnitVectors(hand.position.clone().normalize(),wrist.sub(elbow).normalize());
  const fingers = new Vector3(-sign*.5,.84,scarf ? -.44 : -.25).normalize();
  const palm = new Quaternion().setFromUnitVectors(hand.position.clone().normalize(),fingers);
  palm.premultiply(forearm.clone().invert());
  forearm.premultiply(shoulder.clone().invert());
  return (weight: number, curl: number) => {
    upper.quaternion.slerp(shoulder,weight);
    lower.quaternion.slerp(forearm,weight);
    hand.quaternion.slerp(palm,weight);
    hand.rotateX(curl*weight);
  };
}

function idle(actor: Object3D, skeleton: Skeleton, who: Character, look: Look) {
  const head = skeleton.getBoneByName('head')!;
  const spine = skeleton.getBoneByName('spine')!;
  const left = skeleton.getBoneByName('leftUpperArm')!;
  const right = skeleton.getBoneByName('rightUpperArm')!;
  const adjust = armPose(skeleton,'right',true);
  const warmLeft = armPose(skeleton,'left',false), warmRight = armPose(skeleton,'right',false);
  const scarf = look.scarf!=='none' || look.outfit==='winter' || look.outfit==='wool';
  const peer = actor.parent?.children.find(other=>other.name===(who==='her' ? 'him' : 'her'));
  const target = new Vector3();
  const seen = new Set<Gesture>();
  const options: Gesture[] = [];
  let gesture: Gesture | undefined, last: Gesture | undefined;
  let wait = 2+Math.random()*2, elapsed = 0, duration = 0, release = 0;
  const bearing = (east: number, north: number) => {
    const turn = Math.atan2(east-actor.position.x,north-actor.position.z)-actor.rotation.y;
    return Math.atan2(Math.sin(turn),Math.cos(turn));
  };
  return (dt: number, resting: boolean) => {
    if (!dt) { gesture = undefined; wait = 2; return 0; }
    let available = resting && Math.abs(left.rotation.x)<.22 && Math.abs(right.rotation.x)<.22;
    if (available && (gesture || wait<=dt)) {
      available = !globalThis.document?.querySelector('.qs-stop, .qs-photo, .noel-talk[open]');
    }
    if (peer && (gesture==='partner' || (!gesture && wait<=dt))) {
      const rendered = peer.getObjectByName(peer.name+'Body');
      if (rendered) target.setFromMatrixPosition(rendered.matrixWorld);
      else target.copy(peer.position);
    }
    if (!gesture) {
      if (!available) { wait = Math.max(1.4,wait); return 0; }
      wait -= dt;
      if (wait>0) return 0;
      options.length = 0;
      if (scarf) options.push('scarf');
      if (Math.abs(bearing(0,0))<1.36) options.push('tree');
      options.push('warm');
      if (peer?.visible && actor.position.distanceToSquared(target)<36 && Math.abs(bearing(target.x,target.z))<1.58) options.push('partner');
      if (last && options.length>1 && options.includes(last)) options.splice(options.indexOf(last),1);
      const fresh = options.filter(option=>!seen.has(option));
      if (!fresh.length) seen.clear();
      const choices = fresh.length ? fresh : options;
      gesture = last = choices[Math.floor(Math.random()*choices.length)];
      seen.add(gesture);
      duration = gesture==='warm' ? 2.45 : gesture==='tree' ? 2.8 : 1.85;
      elapsed = 0;
      release = duration;
    }
    if (!available) release = Math.min(release,elapsed+Math.min(elapsed,blend));
    elapsed += dt;
    if (elapsed>=release) { gesture = undefined; wait = 3+Math.random()*3; return 0; }
    const weight = smoothstep(Math.min(elapsed,release-elapsed),0,blend);
    const wave = Math.sin(elapsed*6);
    if (gesture==='warm') {
      warmLeft(weight,.09*wave);
      warmRight(weight,-.09*wave);
      head.rotateX((.27+.04*wave)*weight);
      spine.rotateX(.083*weight);
    } else if (gesture==='scarf') {
      adjust(weight,.18*wave);
      head.rotateX(.18*weight);
      head.rotateZ(.09*weight);
      spine.rotateY(.08*weight);
    } else {
      const tree = gesture==='tree';
      const yaw = tree ? bearing(0,0) : bearing(target.x,target.z);
      const turn = clamp(yaw,-1.07,1.07)*weight;
      spine.rotateY(.24*turn);
      head.rotateY(.76*turn);
      if (tree) spine.rotateX(-.08*weight);
      head.rotateX((tree ? -.256-.028*Math.sin(elapsed*2) : (who==='her' ? -.08 : .08)+.045*wave)*weight);
      head.rotateZ((tree ? .035 : -.105)*weight);
    }
    return gesture==='tree' ? weight : 0;
  };
}

export function winterMotion(ctx: Ctx, model: Model, who: Character, look: Look) {
  const skeleton = model.body?.skeleton;
  if (!skeleton?.getBoneByName('scarf_back_2') || !skeleton.getBoneByName('coat_tail_left_2')) return;
  const actor = model.root.parent ?? model.root;
  const pose = idle(actor,skeleton,who,look);
  const previous = actor.position.clone();
  const long = who==='her';
  const hem = spring(168,17), train = spring(103,13), fringe = spring(92,12);
  const locks = long ? spring(129,15) : spring(235,20);
  const parts = skeleton.bones.filter(bone=>/^(coat_tail_.*_2|scarf_back_[12]|hair_(side_)?(left|right)_[23]|braid_right_[23]|ahoge)$/.test(bone.name))
    .map(bone=>({bone,rest:bone.position.clone()}));
  const scarf = model.neck?.children.find(item=>item.name==='wardrobe:'+look.scarf);
  const attached = scarf?.quaternion.clone();
  let paired = false;
  const pair = (event: Event) => { paired = !!(event as CustomEvent).detail?.active; };
  ctx.bus.addEventListener('social:pair',pair);
  function reset() {
    pose(0,false);
    hem.reset(); train.reset(); fringe.reset(); locks.reset();
    for (const {bone,rest} of parts) bone.position.copy(rest);
    if (scarf && attached) scarf.quaternion.copy(attached);
  }
  return {
    dispose() { ctx.bus.removeEventListener('social:pair',pair); reset(); },
    update(dt: number, reduced: boolean, open: boolean) {
      const travel = actor.position.distanceTo(previous);
      previous.copy(actor.position);
      if (reduced || dt>.2 || travel>1) return reset();
      if (dt<=0) return;
      const player = ctx.player as Walker | null;
      const walking = Math.min(1,travel/(dt*4));
      const time = ctx.uniforms.uTime.value + (long ? 0 : 1.81);
      const wind = ctx.uniforms.uWind.value*(.72+.28*Math.sin(time*3.7));
      const swing = Math.sin(time*3.2)+.42*Math.sin(time*5.3);
      const lift = hem.step(dt,(long ? .015 : .013)*wind+.036*walking);
      const pull = train.step(dt,.023*wind+.032*walking);
      const tip = fringe.step(dt,pull+.009*wind*swing);
      const sway = locks.step(dt,(wind+.45*walking)*swing);
      const gaze = pose(dt,!!player?.active && player.anim==='idle' && !paired && !open && walking<.02 && actor.visible);
      for (const {bone,rest} of parts) {
        const name = bone.name, point = bone.position.copy(rest);
        if (name.startsWith('coat')) {
          point.z -= lift*(1+(name.includes('left') ? .11 : -.11)*swing);
        } else if (name.startsWith('scarf')) {
          const offset = name.endsWith('1') ? .32*pull : tip;
          point.z -= offset;
          point.x += .58*offset*swing;
        } else {
          const short = name==='ahoge' || !long;
          point.x += (short ? .004 : .012)*sway;
          point.z += (name.includes('side') || name.includes('braid') ? 1 : -1)*(short ? .002 : .006)*Math.abs(sway);
          if (long && !short) point.z -= gaze*(name.includes('side') ? .075 : .037);
        }
      }
      if (scarf && attached) {
        scarf.quaternion.copy(attached);
        scarf.rotateZ(tip*swing);
        scarf.rotateX(-tip);
      }
    },
  };
}
