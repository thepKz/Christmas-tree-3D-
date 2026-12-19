import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import type { Character } from '../character/rig';
import type { Actor } from '../character/perform';
import type { Gait } from '../character/animation';
import { isVrmBody, retargetArm } from '../character/vrm/pose';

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

  function follow(body: Object3D, speed: number, wave: boolean, dt: number, target: Vector3,
    step?: Pick<Gait,'grounded'|'vertical'|'anticipation'>) {
    const actor = actors.get(body);
    if (!actor) return false;
    gait.speed = speed;
    gait.grounded = step?.grounded ?? true;
    gait.vertical = step?.vertical ?? 0;
    gait.anticipation = step?.anticipation ?? 0;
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

  function turnPhase(seconds: number, delay: number) {
    return smootherstep(seconds,delay,delay+1.32);
  }

  function glance(actor: Actor, seconds: number, sign: number, hips: number) {
    const { spine, head } = actor.rig.bones;
    const shoulders = turnPhase(seconds,.1);
    const eyes = turnPhase(seconds,0);
    const nod = smoothstep(seconds,1.34,1.62)-smoothstep(seconds,1.62,2.08);
    const smile = smoothstep(seconds,1.55,2.28);
    const twist = sign*Math.PI*(hips-shoulders);
    const look = sign*(Math.PI*(shoulders-eyes) + .618*eyes + .047*nod);
    actor.rig.bones.hips.rotation.y = 0;
    spine.rotation.y = twist*.67;
    actor.chest.rotation.y = twist*.33;
    head.parent!.rotation.y = look*.36;
    head.rotation.y = look*.64;
    head.rotation.x += -.11*sign*eyes + .095*nod + .019*Math.sin(seconds*3.7)*smile;
    head.rotation.z += .092*sign*smile;
    actor.rig.expression?.set(-sign*.59*eyes,.115*sign,1-smoothstep(Math.abs(seconds-1.56),.025,.118),smile);
  }

  function stage(actor: Actor, take: Duet, center: Vector3, yaw: number, at: number, touch: number, lift: number, dt: number) {
    const { body, rig } = actor;
    const vrm = 'character' in rig;
    const girl = body === cast.her;
    const sign = girl ? 1 : -1;
    const turn = take === 'turnSmile', back = take === 'backHug', kiss = take === 'cheek' || take === 'forehead';
    const spin = take === 'liftSpin';
    const breathIn = take === 'cheek' ? smoothstep(at,0,1/30)-smoothstep(at,1/30,.18) : 0;
    const shy = take === 'cheek' && girl ? smootherstep(at,.55,.72)-smoothstep(at,.87,1) : 0;
    const seconds = at*5-(girl ? .34 : 1.12);
    const pivot = turn ? turnPhase(seconds,.2) : 0;
    const half = turn ? .36 : back ? .32-.129*touch : kiss ? .32-.125*touch+.013*breathIn+.022*shy : .33-(spin ? .142 : .147)*touch;
    const offset = back ? .032 : kiss || turn || spin ? 0 : -.062;
    const arc = kiss ? Math.sin(Math.PI*touch)*.034 : 0;
    const sweep = spin ? smootherstep(at,.28,.79)*Math.PI*2 : 0;
    const heading = yaw+sweep;
    body.position.set(sign*half,0,sign*(offset*touch+arc)).applyAxisAngle(up,heading).add(center);
    body.position.y = ctx.world.floorAt(body.position.x,body.position.z,center.y,.12);
    body.rotation.y = heading - (back ? -1 : sign)*Math.PI*.5 + (turn ? sign*Math.PI*(1-pivot) : 0);
    actor.external = true;
    const timing = kiss ? at + .22*smoothstep(at,.32,.54) : at;
    actor.play(take,turn ? smoothstep(seconds,0,1.94) : timing,dt,turn && girl);
    actor.apply(clock.value + (girl ? 0 : .65));
    if (turn) {
      glance(actor,seconds,sign,pivot);
      return;
    }
    if (take === 'hug') {
      const { hips, spine, head } = rig.bones;
      const neck = head.parent!;
      if (girl) {
        hips.position.y -= (vrm ? .035 : .15)*touch;
        spine.rotation.z += .13*touch;
        spine.rotation.x += (vrm ? .08 : .256)*touch;
        neck.rotation.set((vrm ? .04 : .17)*touch,(vrm ? -.28 : -.45)*touch,(vrm ? .24 : .56)*touch);
        actor.locks.rotation.z -= .77*touch;
        head.rotation.set((vrm ? -.18 : -1.14)*touch,(vrm ? -.28 : -.52)*touch,(vrm ? .04 : .07)*touch);
      } else {
        spine.rotation.z -= .088*touch;
        spine.rotation.x -= .024*touch;
        actor.left.upper.parent!.rotation.z = -.372*touch;
        neck.rotation.set(.02*touch,.12*touch,.4*touch);
        head.rotation.set(.13*touch,.445*touch,-.23*touch);
      }
    }
    if (take === 'cheek') {
      const { spine, head } = rig.bones;
      const recoil = Math.sin(Math.PI*shy)*shy;
      spine.rotation.x -= .06*breathIn + .066*recoil;
      spine.rotation.z += sign*(.068*shy-.035*breathIn);
      head.parent!.rotation.x += .164*touch;
      head.rotation.x += -.165*touch + .315*shy - .049*breathIn;
      head.rotation.y += .95*shy;
      head.rotation.z -= .115*shy;
    }
    if (back) {
      rig.bones.head.rotation.y += (girl ? -1.2 : -.18)*touch;
      rig.bones.head.rotation.x -= (girl ? .065 : -.036)*touch;
    }
    if (spin && girl) {
      rig.bones.hips.position.y += .24*lift;
      rig.bones.head.rotation.z -= .085*lift;
      rig.bones.leftLowerLeg.rotation.x += .43*lift;
      rig.bones.rightUpperLeg.rotation.x = -.23*lift;
      rig.bones.rightLowerLeg.rotation.x = 1.37*lift;
    }
    const smile = take === 'hug' ? touch*(girl ? .47 : .4) : touch*.71 + shy*.87;
    const close = take === 'hug' && girl ? smoothstep(touch,.38,.93) :
      kiss ? smoothstep(touch,.63,.99) : .84*touch;
    rig.expression?.set((girl ? -.17 : .17)*(1-touch),girl ? .07-.24*shy : -.07,close,smile);
  }

  function kissArm(actor: Actor, other: Actor, side: number, at: number, touch: number, cheek: boolean) {
    const girl = actor.body === cast.her;
    const arm = side === 1 ? actor.left : actor.right;
    const near = side === (girl ? 1 : -1);
    const head = actor.rig.bones.head;
    const arc = Math.sin(touch*Math.PI);
    arm.upper.parent!.rotation.z = -side*(girl ? .052 : .095)*touch;
    arm.upper.rotation.set(.13 + (near ? girl ? -.14 : .07 : -.06)*touch,0,-side*(.34-.08*touch));
    arm.lower.rotation.set(-.32-(near ? girl ? .75 : .18 : .04)*touch,side*.085,side*.026);
    if (isVrmBody(actor.rig.root)) retargetArm(arm.upper, arm.lower, side);
    if (!girl && near) {
      const reach = smoothstep(touch,.01,.47);
      goal.set(.171+.121*arc,1.049+.05*arc,.1+.315*(1-touch));
      goal.applyAxisAngle(up,other.body.rotation.y).add(other.body.position);
      arm.solve(goal,-1.44,-1.08,-.04,reach);
      arm.tip.rotation.set(-.14*reach,.34*reach,-.18*reach);
    } else if (girl && !near && cheek) {
      const cradle = smootherstep(at,.6,.756)-smootherstep(at,.87,.995);
      const curve = Math.sin(cradle*Math.PI);
      head.localToWorld(goal.set(-.094-.065*curve,-.048-.14*curve,.084+.124*curve));
      arm.solve(goal,-.34,-1,.42,cradle);
      arm.lower.getWorldQuaternion(wrist).invert();
      wrist.multiply(head.getWorldQuaternion(alignment));
      wrist.multiply(alignment.setFromAxisAngle(axis,-2.86));
      arm.tip.quaternion.slerp(wrist,cradle);
    }
  }

  function wrap(actor: Actor, other: Actor, side: number, take: Duet, touch: number, lift: number) {
    const girl = actor.body === cast.her;
    const vrm = 'character' in actor.rig;
    const arm = side === 1 ? actor.left : actor.right;
    const back = take === 'backHug';
    const spin = take === 'liftSpin';
    const target = back && girl ? actor.body : other.body;
    if (back) {
      goal.set(side*(girl ? .049 : .194), girl ? 1.102+side*.032 : 1.024+side*.024,
        vrm && !girl ? .025 : girl ? .205 : .113);
    } else {
      const high = vrm && take === 'hug' ? false : girl === spin;
      goal.set(-side*(high ? .183 : .19), (high ? 1.415 : 1.018)+side*.018+(girl ? 0 : .165*lift),
        high ? -.091 : -.027);
      if (take === 'hug') {
        goal.x += (girl ? .024 : side === 1 ? -.099 : -.056)*touch;
        if (vrm && girl) goal.y += (side === 1 ? .18 : .30)*touch;
        if (high) {
          goal.z += .24*(1-touch);
          goal.x += side*.155*(1-touch);
          goal.y -= (side === 1 ? .343 : .071)*touch;
          goal.z += (side === 1 ? .125 : .038)*touch;
        }
      }
      if (high) goal.x -= side * .24*(1-touch);
      if (spin) {
        if (girl) {
          goal.y += .131-.073*lift;
          goal.z += .37*(1-touch);
        }
        else {
          goal.z += .22*(1-touch);
          goal.y -= .113*(1-touch);
        }
        if (vrm) {
          goal.x = -side*(girl ? .15 : .143);
          goal.y = (girl ? 1.115 + .33 * lift : 1.12) + side * .014;
          goal.z = girl ? .02 + .13 * (1 - lift) : .045;
        }
      }
    }
    goal.applyAxisAngle(up,target.rotation.y).add(target.position);
    const high = !back && girl === spin;
    if (spin && !girl) arm.upper.rotation.x *= touch;
    const lateral = vrm && back ? 1.4 : vrm && spin ? girl ? .55 : .7 :
      back ? 2.32 : take === 'hug' && girl && side === -1 ? .34 : 1;
    const pole = vrm && back ? -1.05 : vrm && spin ? -1.15 :
      take === 'hug' && high ? (side === 1 ? -.172 : -.36) : high ? .39-.3*lift :
        (vrm && take === 'hug' ? -1.2 : -.79);
    arm.solve(goal,side*lateral,pole,-.07,high ? smoothstep(touch,0,spin ? .55 : .96) : touch);
    arm.tip.rotation.x -= touch*.09;
    arm.tip.rotation.y -= side*touch*.26;
    if (take === 'hug' && high && side === 1) {
      arm.lower.getWorldQuaternion(wrist).invert();
      wrist.multiply(alignment.setFromAxisAngle(up,actor.body.rotation.y));
      wrist.multiply(alignment.setFromAxisAngle(axis,-1.62));
      arm.tip.quaternion.slerp(wrist,smoothstep(touch,.48,.96));
    }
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
    const spinStep = take === 'liftSpin' ? (3*smoothstep(at,.28,.79))%1 : 0;
    const herStep = turning ? turnPhase(at*5-.34,.2) : spinStep;
    const hisStep = turning ? turnPhase(at*5-1.12,.2) : spinStep;
    if (lift > .01) her.release();
    else her.plant(herStep,0,.51,herStep > 0 && herStep < 1 ? .079 : 0,take === 'cheek' ? .34*touch : 0);
    him.plant(hisStep,0,.51,hisStep > 0 && hisStep < 1 ? .079 : 0);
    if (kiss) {
      const cheek = take === 'cheek';
      kissArm(her,him,1,at,touch,cheek);
      kissArm(her,him,-1,at,touch,cheek);
      kissArm(him,her,1,at,touch,cheek);
      kissArm(him,her,-1,at,touch,cheek);
    } else if (!turning) {
      wrap(her,him,1,take,touch,lift);
      wrap(her,him,-1,take,touch,lift);
      wrap(him,her,1,take,touch,lift);
      wrap(him,her,-1,take,touch,lift);
    }
    if (touch > 0 && take !== 'liftSpin') {
      if (isVrmBody(her.rig.root)) her.rig.root.fitEmbrace();
      if (isVrmBody(him.rig.root)) him.rig.root.fitEmbrace();
    }
    her.correct(take === 'hug' ? touch : 0);
    him.correct();
    her.rig.update(dt);
    him.rig.update(dt);
    return true;
  }
  return { follow, direct, release };
}
