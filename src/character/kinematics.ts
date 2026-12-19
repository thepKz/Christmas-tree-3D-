import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import type { Rig } from './rig';
import type { Ctx } from '../types';

const { clamp, smoothstep } = MathUtils;
const up = new Vector3(0,1,0);
const flexion = MathUtils.degToRad(150);

export function chain(upper: Object3D, lower: Object3D, tip: Object3D) {
  const toward = new Vector3(), pole = new Vector3(), bend = new Vector3();
  const first = lower.position.length(), second = tip.position.length();
  const rest = lower.position.clone().normalize(), distal = tip.position.clone().normalize();
  const rotation = new Quaternion(), inverse = new Quaternion();
  const length = first+second-.00003;
  function solve(goal: Vector3, lateral: number, height: number, depth: number, weight: number, minReach = 0) {
    upper.parent!.worldToLocal(toward.copy(goal)).sub(upper.position);
    const distance = clamp(toward.length(),Math.max(minReach,Math.abs(first-second)+.0001),length);
    if (toward.lengthSq() < 1e-9) return;
    toward.normalize();
    const along = (distance*distance+first*first-second*second)/(2*distance);
    pole.set(lateral,height,depth);
    pole.addScaledVector(toward,-pole.dot(toward));
    if (pole.lengthSq() < .00001) pole.set(toward.y,-toward.x,0);
    bend.copy(toward).multiplyScalar(along).addScaledVector(pole.normalize(), Math.sqrt(Math.max(0,first*first-along*along)));
    toward.multiplyScalar(distance).sub(bend).normalize();
    rotation.setFromUnitVectors(rest,bend.normalize());
    upper.quaternion.slerp(rotation,weight);
    toward.applyQuaternion(inverse.copy(rotation).invert());
    lower.quaternion.slerp(rotation.setFromUnitVectors(distal,toward),weight);
  }
  return { solve, length, upper, lower, tip };
}

export function boot(ctx: Ctx, body: Object3D, rig: Rig, side: 'left' | 'right') {
  const { bones } = rig;
  const leg = chain(bones[`${side}UpperLeg`],bones[`${side}LowerLeg`],bones[`${side}Foot`]);
  const thigh = leg.lower.position, shin = leg.tip.position;
  const restFlex = Math.atan2(-shin.z,-shin.y)-Math.atan2(-thigh.z,-thigh.y);
  const minReach = Math.sqrt(thigh.lengthSq()+shin.lengthSq()+2*thigh.length()*shin.length()*Math.cos(flexion));
  function limitKnee() {
    const bend = clamp(leg.lower.rotation.x+restFlex,0,flexion);
    leg.lower.rotation.set(bend-restFlex,0,0);
  }
  const scale = rig.root.scale.y;
  const lateral = leg.upper.position.x * scale;
  const sole = rig.root.position.y + scale * (bones.hips.position.y + leg.upper.position.y + leg.lower.position.y + leg.tip.position.y);
  const anchor = new Vector3(), target = new Vector3(), from = new Vector3(), hip = new Vector3();
  const inverse = new Quaternion(), orientation = new Quaternion(), pitch = new Quaternion();
  const axis = new Vector3(1,0,0);
  let planted = false, valid = false, yaw = 0, liftoff = 0, roll = 0;
  let swingStart = 0, resting = false, support = false;
  const contact = { planted:false, target, sole };
  const swing = new Vector3(), forward = new Vector3();
  let tracking = false;
  function place(phase: number, stride: number, stance: number, height: number, toes: number, reset: boolean, settle = 1, captured = false) {
    tracking = captured;
    const heading = body.rotation.y;
    const landing = stride * stance * .5;
    const standing = !height;
    if (standing && !resting) support = planted && phase < .5;
    const returnPhase = support ? clamp(2*settle-1,0,1) : Math.min(1,2*settle);
    const down = standing ? returnPhase >= 1 || (support && !returnPhase) : phase < stance;
    const ahead = down ? landing-phase*stride : landing+Math.min(.16,(1-phase)*stride);
    anchor.set(lateral,0,standing ? 0 : ahead).applyAxisAngle(up,heading).add(body.position);
    anchor.y += clamp(ctx.world.floorAt(anchor.x,anchor.z,anchor.y,.06)-anchor.y,-.35,.35) + sole;
    const changed = reset || !valid || target.distanceToSquared(body.position) > 1;
    if (changed || (down && !planted)) {
      target.copy(anchor);
      yaw = heading;
      liftoff = heading;
      from.copy(target);
      swingStart = 0;
    }
    if (!down) {
      if (planted || resting !== standing) {
        from.copy(target);
        liftoff = yaw;
        swingStart = Math.max(phase,stance);
      }
      const start = Math.max(stance,swingStart);
      const progress = standing ? returnPhase : Math.max(0,(phase-start)/(1-start));
      const blend = smoothstep(progress,0,1);
      const arc = Math.sin(Math.PI*progress);
      target.lerpVectors(from,anchor,blend);
      target.y += (standing ? .046 : height)*arc*arc + Math.max(0,anchor.y-from.y)*arc*.49;
      yaw = liftoff + Math.atan2(Math.sin(heading-liftoff),Math.cos(heading-liftoff))*blend;
      roll = arc*(standing ? .1 : .22+height*1.6)*Math.cos(progress*Math.PI*.72);
      if (captured && stride && !standing) {
        leg.tip.getWorldPosition(swing);
        const amount = smoothstep(progress,0,.24)*(1-smoothstep(progress,.78,1));
        const pitch = leg.upper.rotation.x+leg.lower.rotation.x+leg.tip.rotation.x+bones.hips.rotation.x;
        roll = MathUtils.lerp(roll,pitch,amount);
        swing.y = Math.max(swing.y,anchor.y+.14*Math.max(0,Math.sin(roll))+.025*arc);
        target.lerp(swing,amount);
      }
    } else {
      roll = toes;
      if (standing && returnPhase >= 1) {
        target.copy(anchor);
        target.y += .132*Math.sin(roll) + .049*(Math.cos(roll)-1);
        yaw = heading;
      }
    }
    resting = standing;
    valid = true;
    planted = contact.planted = down;
    if (!down) return 0;
    leg.upper.getWorldPosition(hip);
    const span = (hip.x-target.x)**2+(hip.z-target.z)**2;
    const knee = captured && stride ? clamp(leg.lower.rotation.x,0,.74) : 0;
    const reach = leg.length*scale*Math.cos(.5*knee);
    return clamp((hip.y-target.y-Math.sqrt(Math.max(.01,reach**2-span)))/scale,0,.38);
  }
  function apply() {
    if (tracking) {
      forward.set(0,0,1).applyAxisAngle(up,yaw).applyQuaternion(leg.upper.parent!.getWorldQuaternion(inverse).invert());
      leg.solve(target,forward.x,forward.y,forward.z,1,minReach);
    } else leg.solve(target,lateral,0,1,1);
    leg.lower.getWorldQuaternion(inverse).invert();
    orientation.setFromAxisAngle(up,yaw).multiply(pitch.setFromAxisAngle(axis,roll));
    leg.tip.quaternion.multiplyQuaternions(inverse,orientation);
  }
  function release() { valid = planted = contact.planted = false; }
  return { place, apply, release, contact, limitKnee };
}
