import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import type { Ctx } from '../../src/types';
import type { Character } from '../../src/character/rig';
import type { Actor } from './perform';
import type { Gait } from '../../src/character/animation';

export type Duet = 'cheek' | 'forehead' | 'hug' | 'backHug' | 'liftSpin' | 'turnSmile' | 'hands';
const { smoothstep, smootherstep, clamp } = MathUtils;
const up = new Vector3(0,1,0);

export function company(ctx: Ctx, cast: Record<Character,Object3D>, actors: WeakMap<Object3D,Actor>) {
  const goal = new Vector3(), mouth = new Vector3(), mark = new Vector3();
  const wrist = new Quaternion(), alignment = new Quaternion();
  const axis = new Vector3(0,0,1);
  const gait: Gait = { speed:0, vertical:0, turn:0, grounded:true, emote:null };
  let phase = 0, held = false;
  const clock = ctx.uniforms.uTime;

  function follow(body: Object3D, speed: number, wave: boolean, dt: number, target: Vector3) {
    const actor = actors.get(body);
    if (!actor) return false;
    gait.speed = speed;
    gait.emote = wave ? 'wave' : null;
    actor.solo(dt,gait,target,false);
    actor.external = true;
    return true;
  }

  function release() {
    phase = 0;
    held = false;
    const her = actors.get(cast.her), him = actors.get(cast.him);
    if (her) { her.external = false; her.release(); }
    if (him) { him.external = false; him.release(); }
  }

  function hands(actor: Actor, partner: Actor, leading: boolean, speed: number, dt: number, stride: number, elapsed: number) {
    const { body, rig } = actor;
    const sign = leading ? 1 : -1;
    const beat = Math.cos(phase*Math.PI*2);
    const energy = smoothstep(speed,0,1.1);
    actor.external = true;
    actor.play('hands',phase,dt);
    actor.apply(clock.value);
    actor.plant(phase,stride,.53-.18*smoothstep(speed,2,5),.103*energy,0,!held);
    const look = .5+.5*Math.sin(elapsed*1.7);
    rig.bones.head.rotation.y = sign*(.17+.46*look);
    rig.bones.head.rotation.x = (body === cast.her ? -.09 : .09)*look;
    const inside = leading ? actor.left : actor.right;
    const contact = smoothstep(elapsed,0,.24);
    goal.lerpVectors(body.position,partner.body.position,.5);
    goal.y += .969+.024*beat*energy;
    mark.set(-sign*.015,0,.072+.12*beat*energy).applyAxisAngle(up,body.rotation.y);
    goal.add(mark);
    inside.solve(goal,sign*.18,-.5,-1,contact);
    inside.lower.getWorldQuaternion(wrist).invert();
    alignment.setFromAxisAngle(up,body.rotation.y);
    wrist.multiply(alignment).multiply(alignment.setFromAxisAngle(axis,-sign*.215));
    inside.tip.quaternion.slerp(wrist,contact);
    rig.expression?.set(.27*sign*look,0,1-smoothstep(Math.abs(elapsed%4.7-2.2),.04,.16),.57);
    actor.correct();
    rig.update(dt);
  }

  function stage(actor: Actor, take: Duet, center: Vector3, yaw: number, at: number, touch: number, lift: number, dt: number) {
    const { body, rig } = actor;
    const girl = body === cast.her;
    const sign = girl ? 1 : -1;
    const turn = take === 'turnSmile', back = take === 'backHug', kiss = take === 'cheek' || take === 'forehead';
    const spin = take === 'liftSpin';
    const half = turn ? .44 : back ? .32-.129*touch : kiss ? .32-.125*touch : .33-(spin ? .142 : .133)*touch;
    const offset = back ? .032 : kiss || turn || spin ? 0 : .031;
    const sweep = spin ? smootherstep(at,.28,.79)*Math.PI*2 : 0;
    const heading = yaw+sweep;
    body.position.set(sign*half,0,sign*offset*touch).applyAxisAngle(up,heading).add(center);
    body.position.y = ctx.world.floorAt(body.position.x,body.position.z,center.y,.12);
    body.rotation.y = heading - (back ? -1 : sign)*Math.PI*.5 + (turn ? sign*Math.PI*(1-smootherstep(at,.11,.64)) : 0);
    actor.external = true;
    const timing = kiss ? at + .22*smoothstep(at,.32,.54) : at;
    actor.play(take,turn ? smoothstep(at,0,.76) : timing,dt,turn && !girl);
    actor.apply(clock.value + (girl ? 0 : .65));
    if (take === 'hug') {
      const neck = rig.bones.head.parent!;
      neck.rotation.z -= (girl ? .49 : .19)*touch;
      rig.bones.head.rotation.z += (girl ? .41 : -.14)*touch;
      if (girl) rig.bones.head.rotation.x -= .24*touch;
    }
    if (take === 'cheek') {
      rig.bones.head.parent!.rotation.x += .164*touch;
      rig.bones.head.rotation.x -= .165*touch;
    }
    if (spin && girl) {
      rig.bones.hips.position.y += .24*lift;
      rig.bones.rightUpperLeg.rotation.x = -.23*lift;
      rig.bones.rightLowerLeg.rotation.x = 1.37*lift;
    }
    const smile = turn ? smoothstep(at,.5,.79) : touch*.71;
    const close = kiss ? smoothstep(touch,.63,.99) : turn ? 1-smoothstep(Math.abs(at-.6),.012,.055) : .84*touch;
    rig.expression?.set((girl ? -.17 : .17)*(1-touch),girl ? .07 : -.07,close,smile);
  }

  function wrap(actor: Actor, other: Actor, side: number, take: Duet, touch: number, lift: number) {
    const girl = actor.body === cast.her;
    const arm = side === 1 ? actor.left : actor.right;
    const back = take === 'backHug';
    const spin = take === 'liftSpin';
    const kiss = take === 'cheek' || take === 'forehead';
    const target = back && girl ? actor.body : other.body;
    if (back) {
      goal.set(side*(girl ? .086 : .225),girl ? 1.176 : 1.024+side*.02,girl ? .205 : .113);
    } else {
      const high = girl === spin;
      goal.set(-side*(high ? .183 : .19), (high ? 1.415 : 1.018)+side*.018+(girl ? 0 : .165*lift),
        high ? -.091 : kiss ? .022 : -.027);
      if (kiss && high) goal.set(-side*.19,1.421+side*.012,-.138);
      if (high) goal.x -= side * .24*(1-touch);
      if (spin) {
        if (girl) {
          goal.y += .131;
          goal.z += .37*(1-touch);
        }
        else {
          goal.z += .22*(1-touch);
          goal.y -= .113*(1-touch);
        }
      }
    }
    goal.applyAxisAngle(up,target.rotation.y).add(target.position);
    const high = !back && girl === spin;
    if (spin && !girl) arm.upper.rotation.x *= touch;
    const pole = high ? (kiss ? .03 : .39) : -.79;
    arm.solve(goal,side*(back ? 2.32 : 1),pole,-.07,high ? smoothstep(touch,0,.55) : touch);
    arm.tip.rotation.x -= touch*.09;
    arm.tip.rotation.y -= side*touch*.26;
  }

  function direct(take: Duet, lead: Object3D, center: Vector3, yaw: number, elapsed: number, dt: number, speed = 0, still = false) {
    const her = actors.get(cast.her), him = actors.get(cast.him);
    if (!her || !him) return false;
    if (take === 'hands') {
      const stride = clamp(.57+speed*.42,.62,2.91);
      phase = (phase+dt*speed/stride)%1;
      hands(her,him,lead === cast.her,speed,dt,stride,still ? 1 : elapsed);
      hands(him,her,lead === cast.him,speed,dt,stride,still ? 1 : elapsed);
      held = true;
      return true;
    }
    const kiss = take === 'cheek' || take === 'forehead';
    const at = still ? .49 : clamp(elapsed/(kiss ? 6 : 5),0,1);
    const touch = smootherstep(at,.04,.32)-smootherstep(at,kiss ? .54 : .76,kiss ? .78 : .99);
    const lift = take === 'liftSpin' ? smootherstep(at,.24,.39)-smootherstep(at,.69,.83) : 0;
    stage(her,take,center,yaw,at,touch,lift,dt);
    stage(him,take,center,yaw,at,touch,lift,dt);
    if (kiss) {
      him.rig.bones.head.localToWorld(mouth.set(0,.044,.102));
      her.rig.bones.head.localToWorld(take === 'forehead' ? mark.set(0,.133,.094) : mark.set(-.057,.066,.079));
      const weight = smoothstep(touch,.53,1);
      mouth.sub(mark).multiplyScalar(weight);
      her.rig.bones.hips.position.y += clamp(mouth.y,-.069,0);
      him.rig.bones.hips.position.y -= clamp(mouth.y,0,.069);
      mouth.y = 0;
      her.body.position.addScaledVector(mouth,.5);
      him.body.position.addScaledVector(mouth,-.5);
    }
    const turning = take === 'turnSmile';
    const step = turning ? smoothstep(at,.11,.64) : take === 'liftSpin' ? (3*smoothstep(at,.28,.79))%1 : 0;
    const foot = step > 0 && step < 1 ? .079 : 0;
    if (lift > .01) her.release();
    else her.plant(step,0,.51,foot,take === 'cheek' ? .34*touch : 0);
    him.plant(step,0,.51,foot);
    if (!turning) {
      wrap(her,him,1,take,touch,lift);
      wrap(her,him,-1,take,touch,lift);
      wrap(him,her,1,take,touch,lift);
      wrap(him,her,-1,take,touch,lift);
    }
    her.correct();
    him.correct();
    her.rig.update(dt);
    him.rig.update(dt);
    return true;
  }
  return { follow, direct, release };
}
