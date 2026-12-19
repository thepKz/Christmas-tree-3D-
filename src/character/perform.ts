import { MathUtils, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three';
import type { Character, Rig } from './rig';
import type { Gait } from './animation';
import type { Ctx } from '../types';
import { cueVfx } from '../vfx/cue';
import { bank, catalog, joints } from './reel';
import { cmu } from './cmu';
import { boot, chain } from './kinematics';
import { jumpArc } from './physics';
import { isVrmBody, retargetArm } from './vrm/pose';

const { smoothstep, clamp, lerp, damp } = MathUtils;
const identity = new Quaternion();
const maxFlex = MathUtils.degToRad(145), maxWrist = MathUtils.degToRad(40);
const leaders = new WeakMap<Ctx,{ phase: number; speed: number; body: Object3D }>();
function decode(blob: string) {
  const bytes = Uint8Array.from(atob(blob), char => char.charCodeAt(0));
  return new DataView(bytes.buffer);
}
const clips = bank.map(decode);
const capture = Object.fromEntries(Object.entries(cmu).map(([name,blob])=>[name,decode(blob)])) as Record<keyof typeof cmu,DataView>;
export type Take = keyof typeof catalog.her;
export type Cue = 'turn90' | 'turn180' | 'pivot' | 'start' | 'stop' | 'jump' | 'wave';
export type Actor = ReturnType<typeof perform>;

function sample(data: DataView, phase: number, pose: Float32Array) {
  pose.fill(0);
  const frame = data.getUint8(0)*clamp(phase,0,1);
  let offset = 1;
  while (offset < data.byteLength) {
    const channel = data.getUint8(offset++);
    const count = data.getUint8(offset++);
    const end = offset+count*3;
    while (offset+3 < end && data.getUint8(offset+3) <= frame) offset += 3;
    let value = data.getInt16(offset+1,true);
    if (offset+3 < end) {
      const first = data.getUint8(offset);
      value = lerp(value,data.getInt16(offset+4,true),(frame-first)/(data.getUint8(offset+3)-first));
    }
    pose[channel] = value / (channel < 3 ? 100000 : 10000);
    offset = end;
  }
}

const digits = ['Index','Middle','Ring','Little'];

function fitMitten(mesh: SkinnedMesh, side: string, sign: number) {
  const { bones, boneInverses } = mesh.skeleton;
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const hand = bones.findIndex(bone => bone.name === side+'Hand');
  const knuckles = digits.map(name => bones.findIndex(bone => bone.name === side+name+'Proximal'));
  if (hand < 0 || knuckles.includes(-1)) return;
  const point = new Vector3();
  for (let index=0; index<position.count; index++) {
    if (skinIndex.getX(index) !== hand || skinWeight.getX(index) !== 1) continue;
    point.fromBufferAttribute(position,index).applyMatrix4(mesh.bindMatrix).applyMatrix4(boneInverses[hand]);
    const amount = smoothstep(sign*.5*point.x-.866*point.y,.072,.134);
    if (!amount) continue;
    skinIndex.setY(index,knuckles[clamp(Math.round(1.5-point.z/.02),0,3)]);
    skinWeight.setXY(index,1-amount,amount);
  }
  skinIndex.needsUpdate = skinWeight.needsUpdate = true;
}

function gesture(root: Object3D, side: string, sign: number) {
  const joint = (name: string) => root.getObjectByName(side+name)!;
  const proximal = digits.map(name => joint(name+'Proximal'));
  const middle = digits.map(name => joint(name+'Intermediate'));
  const thumb = joint('ThumbProximal');
  return (grip: number) => {
    thumb.rotation.x = .18+.16*grip;
    thumb.rotation.z = -sign*(.12+.16*grip);
    for (let index=0;index<digits.length;index++) {
      const curl = -sign*(.18+.067*index+.42*grip);
      proximal[index].rotation.z = curl;
      middle[index].rotation.z = curl*.71;
    }
  };
}

export function perform(ctx: Ctx, body: Object3D, rig: Rig, rest: Vector3, offset: number) {
  const character = body.name as Character;
  const reel = catalog[character];
  const normalized = isVrmBody(rig.root);
  let captured = false;
  const { hips, spine, head } = rig.bones;
  const bones = joints.map(name => rig.root.getObjectByName(name)!);
  const skin = rig.root.getObjectByName(character+'Body') as SkinnedMesh;
  const pose = new Float32Array(3+joints.length*3), previous = pose.slice(), layer = pose.slice();
  const left = chain(rig.bones.leftUpperArm,rig.bones.leftLowerArm,rig.bones.leftHand);
  const right = chain(rig.bones.rightUpperArm,rig.bones.rightLowerArm,rig.bones.rightHand);
  const locks = rig.root.getObjectByName('hair_left_1')!;
  const tips = rig.root.getObjectByName('hair_right_1')!;
  const bangs = character === 'her' ? rig.root.getObjectByName('hair_side_right_1') : undefined;
  const temple = character === 'her' ? rig.root.getObjectByName('hair_side_left_1') : undefined;
  const scarf = rig.root.getObjectByName('scarf_back_1')!;
  const fringe = rig.root.getObjectByName('scarf_back_2')!;
  const chest = rig.root.getObjectByName('chest')!;
  const leftGrip = gesture(rig.root,'left',1), rightGrip = gesture(rig.root,'right',-1);
  if (character === 'her') {
    fitMitten(skin,'left',1);
    fitMitten(skin,'right',-1);
  }
  let delta = 0, facing = 0, drag = 0, trail = 0, rebound = 0, sway = 0;
  const first = boot(ctx,body,rig,'left'), second = boot(ctx,body,rig,'right');
  const origin = new Vector3(), footprint = new Vector3();
  const beat = { phase:0, speed:0, body };
  const clock = ctx.uniforms.uTime;
  let last: Take | null = null, blend = 1, lastSpeed = 0, phase = 0, slope = 0, idle = 0;
  let air = 0, fall = 0, direction = 1, remaining = 0, duration = 0, cue: Take = 'idle';
  let wave = 0, requested = false, gaze = 0, lastYaw = body.rotation.y;
  let lean = 0, brake = 0, settling = 1, compression = 0;
  const status = { take:'idle' as Take, phase:0, first:first.contact, second:second.contact };

  function play(name: Take, at: number, dt: number, mirror = false, speed = 0) {
    if (!last) facing = body.rotation.y;
    if (captured) { last = null; captured = false; }
    delta = dt;
    status.take = name;
    if (last !== name) {
      previous.set(pose);
      blend = last ? 0 : 1;
      last = name;
    }
    if (speed > 0) {
      const low = speed < 2.72 ? 'walk' : speed < 4.2 ? 'jog' : 'run';
      const high = low === 'walk' ? 'jog' : low === 'jog' ? 'run' : 'sprint';
      const weight = low === 'walk' ? smoothstep(speed,1.6,2.72) : low === 'jog' ? smoothstep(speed,2.72,4.2) : smoothstep(speed,4.2,6);
      status.take = weight < .5 ? low : high;
      sample(clips[reel[low]],at,pose);
      if (weight) {
        sample(clips[reel[high]],at,layer);
        for (let channel = 0; channel < pose.length; channel++) pose[channel] = lerp(pose[channel],layer[channel],weight);
      }
    } else sample(clips[reel[name]],at,pose);
    if (mirror) {
      pose[0] *= -1;
      for (let channel = 3; channel < 18; channel += 3) {
        pose[channel+1] *= -1;
        pose[channel+2] *= -1;
      }
      for (let channel = 18; channel < 36; channel++) {
        const sign = channel % 3 ? -1 : 1;
        const shift = pose[channel]*sign;
        pose[channel] = pose[channel+18]*sign;
        pose[channel+18] = shift;
      }
    }
    if (blend < 1) {
      blend = Math.min(1,blend+dt/(name === 'idle' ? .26 : .15));
      const amount = smoothstep(blend,0,1);
      for (let channel = 0; channel < pose.length; channel++) pose[channel] = lerp(previous[channel],pose[channel],amount);
    }
  }

  function apply(time: number) {
    hips.position.set(rest.x+pose[0],rest.y+pose[1],rest.z+pose[2]);
    for (let index = 0; index < bones.length; index++) {
      const start = index*3+3;
      bones[index].rotation.set(pose[start],pose[start+1],pose[start+2],'XYZ');
    }
    left.upper.parent!.rotation.z = right.upper.parent!.rotation.z = 0;
    locks.rotation.z = 0;
    const breath = Math.sin(time*2.39)*.008;
    sway = Math.sin(time*1.84)*.034;
    spine.rotation.z += sway*.112;
    spine.rotation.x += breath;
    head.rotation.x -= breath*.8;
    if (captured) return;
    if (!actor.external) {
      const relaxed = status.take === 'idle' || status.take === 'cold';
      const beat = Math.sin(time*1.68+offset);
      if (relaxed) {
        hips.position.x += .009*beat;
        spine.rotation.z -= .025*beat;
        head.rotation.y += .044*Math.sin(time*1.68+offset-.46);
      }
      const effort = clamp(Math.abs(left.upper.rotation.x-right.upper.rotation.x)*.54,0,1);
      left.upper.rotation.z += .025*beat+.061*effort;
      right.lower.rotation.x -= .061*effort+.021*Math.cos(time*2.32+offset);
      left.tip.rotation.z -= .052*(1+effort);
      right.tip.rotation.z += .038*(1+effort);
    }
    if (isVrmBody(rig.root)) {
      retargetArm(left.upper, left.lower, 1, spine.rotation.x, rig.root.rotation.z);
      retargetArm(right.upper, right.lower, -1, spine.rotation.x, rig.root.rotation.z);
    }
  }

  function plant(at: number, stride: number, stance: number, height: number, toes = 0, reset = false, settle = 1) {
    status.phase = at;
    const drop = Math.max(first.place(at,stride,stance,height,toes,reset,settle,captured),
      second.place((at+.5)%1,stride,stance,height,toes,reset,settle,captured));
    hips.position.y -= drop;
    first.apply();
    second.apply();
  }

  let tucked = false;
  function tuckHair(touch: number) {
    if (!touch && !tucked) return;
    tucked = touch > 0;
    bangs?.rotation.set(-.67*touch,0,.4*touch);
    temple?.rotation.set(.59*touch,0,-.44*touch);
  }

  function release() { first.release(); second.release(); tuckHair(0); }

  function correct(hug = 0) {
    tuckHair(hug);
    const look = body.rotation.y + spine.rotation.y + head.rotation.y;
    const velocity = Math.atan2(Math.sin(look-facing),Math.cos(look-facing))/Math.max(.008,delta);
    facing = look;
    drag = damp(drag,clamp(velocity,-5,5),10,delta);
    trail = damp(trail,drag,6,delta);
    rebound = damp(rebound,spine.rotation.x,7,delta);
    const turning = status.take === 'turnSmile' || status.take === 'liftSpin';
    const effort = clamp(Math.abs(left.upper.rotation.x-right.upper.rotation.x)*.33,0,1);
    const gust = Math.sin(clock.value*2.7+offset)*.023;
    const swing = turning ? .055 : .019;
    locks.rotation.z += swing*drag+gust*.45;
    tips.rotation.z = swing*trail-gust*.41;
    locks.rotation.x = .045*effort+.11*(spine.rotation.x-rebound);
    tips.rotation.x = .67*locks.rotation.x+gust*.64;
    scarf.rotation.set(-.19+.11*effort+gust,trail*.036,drag*.049-.03);
    fringe.rotation.set(-.11+.18*rebound+Math.sin(clock.value*2.7+offset-.56)*.044,.033*drag,.032*trail+gust);
    const grip = captured ? .04 : status.take === 'hands' ? .73 : status.take === 'wave' ? .09 : .32+.28*effort;
    leftGrip(grip+sway);
    rightGrip(grip-sway+.068);
    const weights = skin?.morphTargetInfluences, keys = skin?.morphTargetDictionary;
    if (!weights || !keys) return;
    weights[keys['Shoulder.L']] = smoothstep(Math.abs(left.upper.rotation.x),.6,1.78);
    weights[keys['Shoulder.R']] = smoothstep(Math.abs(right.upper.rotation.x),.6,1.78);
    weights[keys['Knee.L']] = smoothstep(rig.bones.leftLowerLeg.rotation.x,.56,1.72);
    weights[keys['Knee.R']] = smoothstep(rig.bones.rightLowerLeg.rotation.x,.56,1.72);
  }

  function trigger(name: Cue | 'soft' | 'hard', sign = 1) {
    if (name === 'wave') { wave = 1.82; return; }
    if (name === 'start' && cue === 'pivot' && remaining > 0) return;
    direction = sign;
    cue = name;
    duration = remaining = name === 'turn90' ? .37 : name === 'turn180' ? .54 : name === 'pivot' ? .34 :
      name === 'hard' ? .52 : name === 'soft' ? .36 : name === 'jump' ? .16 : name === 'stop' ? .32 : .24;
  }

  let bound = false, braking = false, stopClock = 0;
  const takeoff = pose.slice();

  function overlay(data: DataView, at: number, weight: number) {
    if (weight <= 0) return;
    sample(data,at,layer);
    for (let channel=0;channel<pose.length;channel++) pose[channel] = lerp(pose[channel],layer[channel],weight);
  }

  function gestureLayer(arm: typeof left, sign: number, start: number) {
    const { upper, lower } = arm;
    upper.rotation.set(layer[start],layer[start+1],layer[start+2]);
    lower.rotation.set(layer[start+3],layer[start+4],layer[start+5]);
    retargetArm(upper,lower,sign);
    layer[start] = upper.rotation.x;
    layer[start+1] = upper.rotation.y;
    layer[start+2] = upper.rotation.z;
    layer[start+3] = lower.rotation.x;
    layer[start+4] = lower.rotation.y;
    layer[start+5] = lower.rotation.z;
  }

  function capturedGait(gait: Gait, speed: number, time: number, dt: number, stairs: boolean, grade: boolean) {
    const windup = gait.anticipation ?? 0;
    const landing = remaining > 0 && (cue === 'soft' || cue === 'hard');
    if (!last) facing = body.rotation.y;
    delta = dt;
    if (!gait.grounded) {
      if (air === dt) {
        bound = speed > 1.6;
        takeoff.set(pose);
      }
      const rising = gait.vertical > 0;
      const ascent = clamp(1-gait.vertical/jumpArc.launch,0,1);
      const descent = clamp(-gait.vertical/jumpArc.impact,0,1);
      const frame = rising ? lerp(8,15,ascent) : lerp(15,21,descent);
      sample(bound ? capture.bound : capture.jump,frame/30,pose);
      if (rising && last) {
        const weight = smoothstep(air,0,.075);
        for (let channel=0;channel<pose.length;channel++) pose[channel] = lerp(takeoff[channel],pose[channel],weight);
      }
      status.take = rising && air < .16 ? 'jump' : 'air';
      braking = false;
    } else {
      const idlePhase = (time%3.4)/3.4;
      const blend = smoothstep(speed,1.6,4.2);
      if (speed < .01) sample(capture.idle,idlePhase,pose);
      else if (speed >= 6) sample(capture.sprint,phase,pose);
      else {
        sample(capture.walk,phase,pose);
        overlay(capture.idle,idlePhase,1-smoothstep(speed,0,1.6));
        overlay(capture.run,phase,blend);
        overlay(capture.sprint,phase,smoothstep(speed,4.2,6));
      }
      status.take = speed < .01 ? 'idle' : stairs ? 'stairs' : grade ? 'slope' :
        speed > 5.1 ? 'sprint' : speed > 3.46 ? 'run' : speed > 2.16 ? 'jog' : 'walk';
      if (!braking && speed < lastSpeed-dt*4 && !landing) {
        braking = true;
        stopClock = 0;
      }
      if (braking) {
        stopClock += dt;
        const amount = smoothstep(stopClock,0,.1)*(1-smoothstep(stopClock,.2,.32));
        if (speed > lastSpeed+.01 || stopClock >= .32) braking = false;
        else {
          overlay(capture.stop,stopClock/.32,amount);
          status.take = 'stop';
        }
      }
      if (windup) {
        overlay(speed > 1.6 ? capture.bound : capture.jump,windup*7/30,smoothstep(windup,0,.85));
      } else if (landing) {
        const elapsed = duration-remaining;
        const progress = clamp(elapsed/.23,0,1);
        overlay(bound ? capture.bound : capture.jump,lerp(.7,1,progress),compression*(1-smoothstep(progress,.36,1)));
        status.take = cue;
      } else if (remaining > 0 && !braking) {
        status.take = cue;
        if (cue === 'pivot' || cue === 'turn90' || cue === 'turn180') {
          const progress = 1-remaining/duration;
          const weight = smoothstep(progress,0,.14)*(1-smoothstep(progress,.68,1));
          sample(clips[reel[cue]],progress,layer);
          for (let channel=3;channel<18;channel++) {
            const sign = direction < 0 && channel%3 ? -1 : 1;
            pose[channel] = lerp(pose[channel],sign*layer[channel],weight);
          }
        }
      } else if (idle > .8 && !wave) {
        const cold = ((time+offset*3)%15-7)/4;
        if (cold>0 && cold<1) {
          status.take = 'cold';
          sample(clips[reel.cold],cold,layer);
          gestureLayer(left,1,18);
          gestureLayer(right,-1,36);
          const weight = smoothstep(idle,.8,1.12)*smoothstep(cold,0,.16)*(1-smoothstep(cold,.84,1));
          for (let channel=3;channel<45;channel++) {
            if (channel<27 || channel>=36) pose[channel] = lerp(pose[channel],layer[channel],weight);
          }
        }
      }
    }
    last = status.take;
  }

  function limitArm(arm: typeof left, sign: number, waving: boolean) {
    const { upper, lower, tip } = arm;
    if (!waving) {
      const spread = Math.PI/2+sign*upper.rotation.z;
      upper.rotation.z = sign*(clamp(spread,0,MathUtils.degToRad(15))-Math.PI/2);
    }
    lower.rotation.y = -sign*clamp(-sign*lower.rotation.y,0,maxFlex);
    const bend = lower.quaternion.angleTo(identity)-maxFlex;
    if (bend > 0) lower.quaternion.rotateTowards(identity,bend);
    const excess = tip.quaternion.angleTo(identity)-maxWrist;
    if (excess > 0) tip.quaternion.rotateTowards(identity,excess);
  }

  function solo(dt: number, gait: Gait, target: Vector3, audible: boolean) {
    const { grounded, turn } = gait;
    const time = clock.value+offset;
    const position = body.position, yaw = body.rotation.y;
    const delta = Math.atan2(target.x-position.x,target.z-position.z)-yaw;
    const aim = Math.atan2(Math.sin(delta),Math.cos(delta));
    const dx = position.x-origin.x, dz = position.z-origin.z;
    const distance = Math.hypot(dx,dz);
    const reset = !last || distance > Math.max(.45,gait.speed*dt*2);
    const speed = !audible && !reset && gait.speed && dt ? distance/dt : gait.speed;
    const moving = speed > .01, wasMoving = lastSpeed > .01;
    const travel = reset || !moving ? 0 : distance;
    const step = position.y-origin.y;
    const angle = Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));
    origin.copy(position);
    lastYaw = yaw;
    slope = damp(slope,travel && grounded ? clamp(step/travel,-1,1) : 0,14,dt);
    const impact = normalized && grounded && air > 0 && fall < -2;
    if (!grounded) {
      if (!air && gait.vertical > 1 && cue !== 'jump') trigger('jump');
      air += dt;
      fall = Math.min(fall,gait.vertical);
    } else if (air) {
      compression = smoothstep(-fall,1,7);
      trigger(fall < -6.4 ? 'hard' : 'soft');
      air = fall = 0;
    } else if (remaining <= 0 || (cue === 'start' && !moving) || (cue === 'stop' && moving)) {
      if (Math.abs(turn) > 2.1 && (!moving || Math.abs(turn) > 6)) {
        trigger(wasMoving && moving ? 'pivot' : Math.abs(turn) > 20 ? 'turn180' : 'turn90',turn);
      } else if (moving !== wasMoving) trigger(moving ? 'start' : 'stop');
    }
    idle = moving || !grounded || remaining > 0 ? 0 : idle+dt;
    if (gait.emote === 'wave' && !requested) trigger('wave');
    requested = gait.emote === 'wave';
    const stairs = grounded && !reset && moving && (Math.abs(step) > .054 || Math.abs(slope) > .46);
    const grade = Math.abs(slope) > .085;
    const run = smoothstep(speed,1.6,4.2);
    const stride = moving ? stairs ? .78 : clamp(speed*.47+.56,.56,2.96) : 0;
    const stance = stairs ? .57 : Math.min(.55,(normalized ? .61 : .72)/Math.max(.1,stride));
    const height = stairs ? .215 : .076+run*.138;
    const advance = Math.max(travel/Math.max(stride,.1),reset ? 0 : Math.abs(angle)/Math.PI);
    if (moving && !wasMoving && !reset && settling >= 1) phase = .21;
    phase = impact ? 0 : (phase+advance)%1;
    if (audible) {
      beat.phase = phase;
      beat.speed = grounded ? speed : 0;
      if (leaders.get(ctx) !== beat) leaders.set(ctx,beat);
    } else {
      const lead = leaders.get(ctx);
      if (lead && lead.body !== body && speed > .4 && Math.abs(lead.speed-speed) < speed*.3 &&
          lead.body.position.distanceToSquared(position) < 9 &&
          dx*Math.sin(lead.body.rotation.y)+dz*Math.cos(lead.body.rotation.y) > distance*.78) {
        const error = (lead.phase-phase+1.5)%1-.5;
        phase = (phase + clamp(error,-advance*.32,advance*.32) + 1)%1;
      }
    }
    const takingOff = remaining > 0 && cue === 'jump';
    const turning = remaining > 0 && (cue === 'turn90' || cue === 'turn180' || cue === 'pivot');
    const turningFeet = turning || (!reset && Math.abs(angle) > dt*.08);
    if ('held' in body && (moving || turningFeet || settling < 1)) body.held = false;
    const at = duration ? 1-remaining/duration : 0;
    if (normalized && gait.emote !== 'hug') {
      captured = true;
      capturedGait(gait,speed,time,dt,stairs,grade);
    } else if (!grounded && !takingOff) play('air',Math.max(0,air-.15)/.52,dt);
    else if (remaining > 0) play(cue,at,dt,turning && direction < 0);
    else if (gait.emote === 'hug') play('hug',.41,dt);
    else if (moving) play(stairs ? 'stairs' : grade ? 'slope' : 'walk',phase,dt,false,stairs || grade ? 0 : speed);
    else {
      const cold = (time+offset*3)%15;
      if (idle > .8 && cold > 7 && cold < 11) play('cold',(cold-7)/4,dt);
      else play('idle',(time%4.3)/4.3,dt);
    }
    const waving = wave > 0;
    if (waving) {
      const progress = 1-wave/1.82;
      sample(clips[reel.wave],progress,layer);
      const weight = smoothstep(progress,0,.11)*(1-smoothstep(progress,.87,1));
      if (captured) gestureLayer(right,-1,36);
      for (let channel = 36; channel < 45; channel++) pose[channel] = lerp(pose[channel],layer[channel],weight);
      wave = Math.max(0,wave-dt);
    }
    apply(time);
    lean = damp(lean,clamp(turn/9,-1,1)*run*MathUtils.degToRad(8),21,dt);
    brake = damp(brake,grounded && dt ? clamp((lastSpeed-speed)/dt/36,0,1) : 0,15,dt);
    spine.rotation.z -= lean;
    if (!captured) {
      const crouch = Math.max(gait.anticipation ?? 0,compression);
      spine.rotation.x += .15*crouch - .115*brake;
      hips.position.y -= .077*crouch + .045*brake;
      compression = Math.max(0,compression-dt*6);
    }
    spine.rotation.x += clamp(slope,-.35,.35)*.22;
    gaze = damp(gaze,Math.abs(aim) < 2.01 && !turning ? clamp(aim,-.61,.61)*(moving ? .23 : .74) : 0,7,dt);
    head.rotation.y += gaze;
    if (rig.expression) {
      const blink = Math.abs(time%4.37-2.8);
      rig.expression.set(gaze*.54,.04-.16*Number(status.take === 'cold'),1-smoothstep(blink,.047,.14),
        wave > 0 ? .9 : moving ? .08 : .26+.21*Math.sin(time*1.29));
    }
    if (grounded) {
      const leftDown = first.contact.planted, rightDown = second.contact.planted;
      settling = reset ? 1 : moving || turningFeet ? 0 : Math.min(1,settling+dt/.22);
      plant(phase,stride,stance,moving ? height : turningFeet ? .087 : 0,0,reset,settling);
      const leftHit = !leftDown && first.contact.planted;
      if (audible && !reset && speed > .23 && (leftHit || (!rightDown && second.contact.planted))) {
        const hit = leftHit ? first.contact : second.contact;
        footprint.copy(hit.target).y -= hit.sole;
        cueVfx(ctx,{kind:'step',left:leftHit,point:footprint});
        ctx.emit('sound:sfx',{name:'step-snow'});
      }
    } else {
      release();
      if (!captured) {
        const tuck = smoothstep(air,0,.16)*(1-smoothstep(-gait.vertical,1,6));
        rig.bones.leftUpperLeg.rotation.x -= .37*tuck;
        rig.bones.leftLowerLeg.rotation.x += .54*tuck;
        rig.bones.rightLowerLeg.rotation.x += .21*tuck;
      }
    }
    if (captured) {
      limitArm(left,1,false);
      limitArm(right,-1,waving);
      if (!grounded) {
        first.limitKnee();
        second.limitKnee();
      }
    }
    correct();
    rig.update(dt);
    lastSpeed = speed;
    remaining = Math.max(0,remaining-dt);
  }

  const actor = { body, rig, status, left, right, locks, chest, play, apply, plant, correct, release, trigger, solo, external:false };
  return actor;
}
