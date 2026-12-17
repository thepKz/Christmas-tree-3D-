import { MathUtils, SkinnedMesh, Vector3, type Object3D } from 'three';
import type { Character, Rig } from '../../src/character/rig';
import type { Gait } from '../../src/character/animation';
import type { Ctx } from '../../src/types';
import { cueVfx } from '../../src/vfx/cue';
import { bank, catalog, joints } from './reel';
import { boot, chain } from './kinematics';

const { smoothstep, clamp, lerp, damp } = MathUtils;
const clips = bank.map(blob => {
  const bytes = Uint8Array.from(atob(blob), char => char.charCodeAt(0));
  return new DataView(bytes.buffer);
});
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

export function perform(ctx: Ctx, body: Object3D, rig: Rig, rest: Vector3, offset: number) {
  const character = body.name as Character;
  const reel = catalog[character];
  const { hips, spine, head } = rig.bones;
  const bones = joints.map(name => rig.root.getObjectByName(name)!);
  const skin = rig.root.getObjectByName(character+'Body') as SkinnedMesh;
  const pose = new Float32Array(3+joints.length*3), previous = pose.slice(), layer = pose.slice();
  const left = chain(rig.bones.leftUpperArm,rig.bones.leftLowerArm,rig.bones.leftHand);
  const right = chain(rig.bones.rightUpperArm,rig.bones.rightLowerArm,rig.bones.rightHand);
  const first = boot(ctx,body,rig,'left'), second = boot(ctx,body,rig,'right');
  const origin = new Vector3();
  const clock = ctx.uniforms.uTime;
  let last: Take | null = null, blend = 1, lastSpeed = 0, phase = 0, slope = 0, idle = 0;
  let air = 0, fall = 0, direction = 1, remaining = 0, duration = 0, cue: Take = 'idle';
  let wave = 0, requested = false, gaze = 0, lastYaw = body.rotation.y;
  const status = { take:'idle' as Take, phase:0, first:first.contact, second:second.contact };

  function play(name: Take, at: number, dt: number, mirror = false) {
    status.take = name;
    if (last !== name) {
      previous.set(pose);
      blend = last ? 0 : 1;
      last = name;
    }
    sample(clips[reel[name]],at,pose);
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
    const breath = Math.sin(time*2.39)*.008;
    spine.rotation.x += breath;
    head.rotation.x -= breath*.8;
  }

  function plant(at: number, stride: number, stance: number, height: number, toes = 0, reset = false) {
    status.phase = at;
    const drop = Math.max(first.place(at,stride,stance,height,toes,reset),
      second.place((at+.5)%1,stride,stance,height,toes,reset));
    hips.position.y -= drop;
    first.apply();
    second.apply();
  }

  function release() { first.release(); second.release(); }

  function correct() {
    const weights = skin?.morphTargetInfluences, keys = skin?.morphTargetDictionary;
    if (!weights || !keys) return;
    weights[keys['Shoulder.L']] = smoothstep(Math.abs(left.upper.rotation.x),.6,1.78);
    weights[keys['Shoulder.R']] = smoothstep(Math.abs(right.upper.rotation.x),.6,1.78);
    weights[keys['Knee.L']] = smoothstep(rig.bones.leftLowerLeg.rotation.x,.56,1.72);
    weights[keys['Knee.R']] = smoothstep(rig.bones.rightLowerLeg.rotation.x,.56,1.72);
  }

  function trigger(name: Cue | 'soft' | 'hard', sign = 1) {
    if (name === 'wave') { wave = 1.82; return; }
    direction = sign;
    cue = name;
    duration = remaining = name === 'turn90' ? .37 : name === 'turn180' ? .54 : name === 'pivot' ? .34 :
      name === 'hard' ? .52 : name === 'soft' ? .36 : name === 'jump' ? .16 : name === 'stop' ? .32 : .24;
  }

  function solo(dt: number, gait: Gait, target: Vector3, audible: boolean) {
    const { grounded, speed, turn } = gait;
    const time = clock.value+offset;
    const position = body.position, yaw = body.rotation.y;
    const delta = Math.atan2(target.x-position.x,target.z-position.z)-yaw;
    const aim = Math.atan2(Math.sin(delta),Math.cos(delta));
    const moving = speed > .065, wasMoving = lastSpeed > .065;
    const dx = position.x-origin.x, dz = position.z-origin.z;
    const distance = Math.hypot(dx,dz);
    const reset = !last || distance > Math.max(.45,speed*dt*2);
    const travel = reset || !moving ? 0 : Math.min(distance,speed*dt*1.3);
    const step = position.y-origin.y;
    const angle = Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));
    origin.copy(position);
    lastYaw = yaw;
    slope = damp(slope,travel && grounded ? clamp(step/travel,-1,1) : 0,14,dt);
    if (!grounded) {
      if (!air && gait.vertical > 1 && cue !== 'jump') trigger('jump');
      air += dt;
      fall = Math.min(fall,gait.vertical);
    } else if (air) {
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
    const run = smoothstep(speed,1.8,5.6);
    const stride = moving ? stairs ? .78 : clamp(speed*.42+.57,.62,2.91) : 0;
    const stance = stairs ? .57 : .545-.235*run;
    const height = stairs ? .215 : .083+run*.165;
    const advance = (travel/Math.max(stride,.1)) + (moving || reset ? 0 : Math.abs(angle)/Math.PI);
    const next = phase+advance;
    if (audible && grounded && moving && Math.floor(phase*2) !== Math.floor(next*2)) {
      cueVfx(ctx,{kind:'step',left:next>=1});
      ctx.emit('sound:sfx',{name:'step-snow'});
    }
    phase = next%1;
    const takingOff = remaining > 0 && cue === 'jump';
    const turning = remaining > 0 && (cue === 'turn90' || cue === 'turn180' || cue === 'pivot');
    const at = duration ? 1-remaining/duration : 0;
    if (!grounded && !takingOff) play('air',Math.max(0,air-.15)/.52,dt);
    else if (remaining > 0) play(cue,at,dt,turning && direction < 0);
    else if (gait.emote === 'hug') play('hug',.41,dt);
    else if (moving) play(stairs ? 'stairs' : grade ? 'slope' : speed >= 5 ? 'sprint' : speed > 3.35 ? 'run' : speed > 2 ? 'jog' : 'walk',phase,dt);
    else {
      const cold = (time+offset*3)%15;
      if (idle > .8 && cold > 7 && cold < 11) play('cold',(cold-7)/4,dt);
      else play('idle',(time%4.3)/4.3,dt);
    }
    if (wave > 0) {
      const progress = 1-wave/1.82;
      sample(clips[reel.wave],progress,layer);
      const weight = smoothstep(progress,0,.11)*(1-smoothstep(progress,.87,1));
      for (let channel = 36; channel < 45; channel++) pose[channel] = lerp(pose[channel],layer[channel],weight);
      wave = Math.max(0,wave-dt);
    }
    apply(time);
    spine.rotation.z -= clamp(turn*.029,-.19,.19)*run;
    spine.rotation.x += clamp(slope,-.35,.35)*.22;
    gaze = damp(gaze,Math.abs(aim) < 2.01 && !turning ? clamp(aim,-.61,.61)*(moving ? .23 : .74) : 0,7,dt);
    head.rotation.y += gaze;
    if (rig.expression) {
      const blink = Math.abs(time%4.37-2.8);
      rig.expression.set(gaze*.54,.04-.16*Number(status.take === 'cold'),1-smoothstep(blink,.047,.14),
        wave > 0 ? .9 : moving ? .08 : .26+.21*Math.sin(time*1.29));
    }
    if (grounded || (takingOff && at < .5)) {
      plant(phase,stride,stance,moving ? height : turning ? .087 : 0,0,reset || moving !== wasMoving);
    } else release();
    correct();
    rig.update(dt);
    lastSpeed = speed;
    remaining = Math.max(0,remaining-dt);
  }

  return { body, rig, status, left, right, play, apply, plant, correct, release, trigger, solo, external:false };
}
