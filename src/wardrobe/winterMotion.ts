import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D, type Skeleton } from 'three';
import type { Character } from '../character/rig';
import type { Ctx } from '../types';
import type { Walker } from './flight';
import type { Model } from './rig';
import type { Look } from './style';

const { clamp, smoothstep } = MathUtils;
const blend = .3;
type Gesture = 'scarf' | 'tree' | 'warm' | 'partner';

function drape(skeleton: Skeleton, long: boolean, quality: Ctx['quality'], cape: boolean) {
  const hips = skeleton.getBoneByName('hips')!;
  const volume = (name: string, bone: string, east: number, height: number, front: number,
                  width: number, length: number, depth: number) => ({
    name, bone:skeleton.getBoneByName(bone)!, center:new Vector3(east,height,front),
    radii:new Vector3(width,length,depth), inverse:new Matrix4(),
  });
  const colliders = [
    volume('head','head',0,.096,.004,.091,.115,.111),
    volume('neck','neck',0,.051,0,.052,.082,.052),
    volume('collar','neck',0,.008,-.007,long ? .132 : .149,.057,.144),
    volume('chest','chest',0,.039,.004,long ? .152 : .188,.192,.127),
    volume('waist','spine',0,0,0,.145,.157,.116),
    volume('hip','hips',0,-.065,0,.168,.116,.121),
  ];
  for (const side of ['left','right']) {
    const sign = side==='left' ? 1 : -1;
    colliders.push(volume('shoulder',side+'UpperArm',-.022*sign,0,0,.086,.083,.094),
      volume('thigh',side+'UpperLeg',sign*.005,-.161,0,.079,.215,.083));
  }
  const all = skeleton.bones.filter(bone=>/^(hair_|braid_|scarf_back_|coat_tail_|ahoge)/.test(bone.name)).map((bone,index)=>{
    const name = bone.name;
    const hem = name.startsWith('coat'), scarf = name.startsWith('scarf');
    const side = name.startsWith('hair_side'), front = side || name.startsWith('braid');
    const short = name==='ahoge' || (!long && !scarf && !hem);
    const first = name.endsWith('_1');
    const root = first && !scarf;
    const sign = name.includes('left') ? 1 : -1;
    const probe = new Vector3();
    if (hem) probe.set(.008*sign,first ? -.074 : -.039,first ? -.114 : -.017);
    else if (scarf) probe.set(.028,-.075,first ? -.043 : -.018);
    else if (name==='ahoge') probe.set(long ? -.031 : -.027,long ? -.074 : .012,.015);
    else if (side) probe.set(0,first ? -.05 : long ? -.192 : -.036,long && !first ? .077 : .013);
    else if (!first && long) probe.set(0,-.085,front ? .02 : -.02);
    else probe.set(0,long ? -.103 : -.028,long ? (front ? .053 : -.064) : -.007);
    const sheet = long && !short && !front && !hem && !scarf;
    const tip = sheet && name.endsWith('_3');
    const stiffness = sheet ? (first ? 282 : tip ? 84 : 148) :
      short ? 352 : root ? 225 : scarf ? 91 : hem && !cape ? 174 : 119;
    const reach = sheet ? (first ? .009 : tip ? .039 : .024) :
      short ? (first ? .006 : .014) : root ? .011 : scarf ? (first ? .029 : .068) :
      hem ? (cape ? .066 : .042) : .034;
    const phase = sheet ? (first ? 0 : tip ? -1.08 : -.49) : index*1.967;
    return {bone,probe,rest:bone.position.clone(),stiffness,damping:(sheet ? 1.56 : 1.38)*Math.sqrt(stiffness),reach,
      sign:sheet ? 0 : sign,front,hem,phase,radius:short ? .004 : hem ? .008 : .014,
      previous:new Vector3(), speed:new Vector3(), offset:new Vector3(), velocity:new Vector3()};
  });
  const light = all.filter(({bone})=>!/^(hair_side|coat_tail)_.*_1$/.test(bone.name));
  let particles = quality.tier===0 ? light : all;
  const origin = new Vector3(), relative = new Vector3(), delta = new Vector3();
  const target = new Vector3(), sample = new Vector3(), normal = new Vector3();
  const parentInverse = new Matrix4();
  let ready = false;
  function reset() {
    ready = false;
    for (let index=0;index<particles.length;index++) {
      const joint = particles[index];
      joint.bone.position.copy(joint.rest);
      joint.offset.setScalar(0);
      joint.speed.setScalar(0);
      joint.velocity.setScalar(0);
    }
  }
  function step(dt: number, time: number, wind: number, walking: number, yaw: number) {
    const active = quality.tier===0 ? light : all;
    if (active!==particles) {
      reset();
      particles = active;
    }
    hips.updateWorldMatrix(true,true);
    for (let index=0;index<colliders.length;index++) {
      const collider = colliders[index];
      collider.inverse.copy(collider.bone.matrixWorld).invert();
    }
    const count = Math.ceil(90*dt), tick = dt/count;
    const cosine = Math.cos(yaw), sine = Math.sin(yaw);
    for (let index=0;index<particles.length;index++) {
      const joint = particles[index];
      const {bone,probe,offset,velocity,reach,stiffness} = joint;
      bone.position.copy(joint.rest);
      bone.updateWorldMatrix(false,false);
      origin.copy(probe).applyMatrix4(bone.matrixWorld);
      if (ready) {
        delta.subVectors(origin,joint.previous).multiplyScalar(1/dt).clampLength(0,7);
        velocity.addScaledVector(joint.speed,.115).addScaledVector(delta,-.115);
        joint.speed.copy(delta);
      }
      joint.previous.copy(origin);
      const wave = Math.sin(time*4.8+joint.phase);
      const gust = wind*(.72+.26*Math.sin(time*3.7)+.15*wave);
      const swing = .32*Math.sin(time*7.4)+.16*wave;
      const drag = ((joint.hem ? .94 : .62)+.12*joint.sign*wave)*walking+.29*gust;
      const lift = joint.front ? .18*gust : -drag;
      target.set(gust+walking*swing*cosine+lift*sine,
        .36*walking+.16*gust,-walking*swing*sine+lift*cosine).multiplyScalar(reach);
      target.y -= .58/stiffness*(joint.hem ? Math.min(1,walking+gust) : 1);
      for (let sub=0;sub<count;sub++) {
        velocity.addScaledVector(delta.subVectors(target,offset),stiffness*tick);
        velocity.multiplyScalar(1-joint.damping*tick);
        offset.addScaledVector(velocity,tick).clampLength(0,reach);
      }
      sample.addVectors(origin,offset);
      for (let pass=0;pass<4;pass++) {
        let contact = false;
        for (let slot=0;slot<colliders.length;slot++) {
          const collider = colliders[slot];
          relative.copy(sample).applyMatrix4(collider.inverse).sub(collider.center);
          const radii = normal.copy(collider.radii).addScalar(joint.radius);
          const distance = relative.divide(radii).lengthSq();
          if (distance>=1) continue;
          if (distance<1e-10) relative.set(0,0,joint.front ? 1 : -1);
          else relative.multiplyScalar(1.0001/Math.sqrt(distance));
          relative.multiply(radii).add(collider.center).applyMatrix4(collider.bone.matrixWorld);
          normal.subVectors(relative,sample).normalize();
          velocity.addScaledVector(normal,-Math.min(0,velocity.dot(normal)));
          sample.copy(relative);
          contact = true;
        }
        if (!contact) break;
      }
      offset.subVectors(sample,origin);
      parentInverse.copy(bone.parent!.matrixWorld).invert();
      bone.position.add(sample.applyMatrix4(parentInverse).sub(origin.applyMatrix4(parentInverse)));
      bone.updateWorldMatrix(false,false);
    }
    ready = true;
  }
  return { get particles() { return particles; },colliders,step,reset };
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
  const options: Gesture[] = [], fresh: Gesture[] = [];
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
      if (last && options.length>1) {
        const repeat = options.indexOf(last);
        if (repeat>=0) {
          for (let index=repeat;index<options.length-1;index++) options[index]=options[index+1];
          options.length--;
        }
      }
      fresh.length = 0;
      for (let index=0;index<options.length;index++) {
        if (!seen.has(options[index])) fresh.push(options[index]);
      }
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
  };
}

export function winterMotion(ctx: Ctx, model: Model, who: Character, look: Look) {
  const skeleton = model.body?.skeleton;
  if (!skeleton?.getBoneByName('scarf_back_2') || !skeleton.getBoneByName('coat_tail_left_2')) return;
  const actor = model.root.parent ?? model.root;
  const pose = idle(actor,skeleton,who,look);
  const previous = actor.position.clone();
  const chains = drape(skeleton,who==='her',ctx.quality,look.outfit==='star');
  const scarf = model.neck?.children.find(item=>item.name==='wardrobe:'+look.scarf);
  const attached = scarf?.quaternion.clone();
  const tip = skeleton.getBoneByName('scarf_back_2')!;
  const rest = tip.position.clone();
  let paired = false;
  const pair = (event: Event) => { paired = !!(event as CustomEvent).detail?.active; };
  ctx.bus.addEventListener('social:pair',pair);
  function reset() {
    pose(0,false);
    chains.reset();
    if (scarf && attached) scarf.quaternion.copy(attached);
  }
  return {
    chains,
    dispose() { ctx.bus.removeEventListener('social:pair',pair); reset(); },
    update(dt: number, reduced: boolean, open: boolean) {
      const travel = actor.position.distanceTo(previous);
      previous.copy(actor.position);
      if (reduced || dt>.2 || travel>1) return reset();
      if (dt<=0) return;
      const player = ctx.player as Walker | null;
      const walking = Math.min(1,travel/(dt*4));
      const time = ctx.uniforms.uTime.value + (who==='her' ? 0 : 1.81);
      pose(dt,!!player?.active && player.anim==='idle' && !paired && !open && walking<.02 && actor.visible);
      chains.step(dt,time,ctx.uniforms.uWind.value,walking,actor.rotation.y);
      if (scarf && attached) {
        scarf.quaternion.copy(attached);
        scarf.rotateZ((tip.position.x-rest.x)*2);
        scarf.rotateX(tip.position.z-rest.z);
      }
    },
  };
}
