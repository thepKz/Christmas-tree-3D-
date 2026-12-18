import { MathUtils, Quaternion, Vector3 } from 'three';
import type { Actor } from '../perform';
import { sides } from '../rig';
import { durations } from '../../../server/social-rules.ts';

const up = new Vector3(0, 1, 0), across = new Vector3(1, 0, 0), forward = new Vector3(0, 0, 1);
const offset = new Vector3(), target = new Vector3(), local = new Quaternion(), turn = new Quaternion();
const { smoothstep } = MathUtils;

function palm(actor: Actor, side: typeof sides[number], pitch: number, roll: number, weight: number) {
  const arm = actor[side];
  arm.lower.getWorldQuaternion(local).invert();
  local.multiply(turn.setFromAxisAngle(up, actor.body.rotation.y));
  local.multiply(turn.setFromAxisAngle(across, pitch));
  local.multiply(turn.setFromAxisAngle(forward, roll));
  local.multiply(turn.setFromAxisAngle(up, side === 'left' ? -Math.PI / 2 : Math.PI / 2));
  arm.tip.quaternion.slerp(local, weight);
}

export function sit(actor: Actor, sign: number, depth: number, bench: boolean, time: number) {
  const { bones } = actor.rig;
  const coat = actor.body.name === 'him';
  const glance = .5 + .5 * Math.sin(time * 1.32);
  bones.spine.rotation.set((bench ? .235 : .19) * depth, 0, sign * .025 * depth);
  bones.head.rotation.set(-.12 * depth, -sign * (.14 + .38 * glance) * depth, sign * .064 * depth);
  for (const side of sides) {
    const lateral = side === 'left' ? 1 : -1;
    const knee = bones[`${side}LowerLeg`];
    knee.getWorldPosition(target);
    offset.set(lateral * .012, coat ? .105 : .085, coat ? -.059 : -.136);
    target.add(offset.applyAxisAngle(up, actor.body.rotation.y));
    actor[side].solve(target, lateral * .76, -.8, -.63, depth);
    palm(actor, side, .13, -lateral * .11, depth);
  }
}

export function dance(actor: Actor, sign: number, time: number, dt: number, still: boolean) {
  const { body, rig } = actor;
  const girl = body.name === 'her';
  const beat = still ? 0 : Math.PI * time;
  const hold = still ? 1 : smoothstep(time, 0, .72) * smoothstep(durations.dance - time, 0, .72);
  actor.external = true;
  actor.play('idle', (time % 4.3) / 4.3, dt);
  actor.apply(time);
  rig.bones.hips.position.y -= .02 + .013 * Math.sin(beat * 2);
  rig.bones.spine.rotation.set(.024, 0, sign * .047 * Math.sin(beat));
  rig.bones.head.rotation.set(girl ? -.145 : .115, 0, (girl ? .065 : -.045) * hold);
  actor.plant((time / 2 + (sign > 0 ? 0 : .5)) % 1, 0, .54, still ? 0 : .062, 0, time <= dt);
  for (const side of sides) {
    const lateral = side === 'left' ? 1 : -1;
    const high = girl === (side === 'right');
    const height = (high ? 1.276 : 1.044) + .027 * Math.sin(beat + (high ? .4 : 0));
    target.set(lateral * (high ? .257 : .16) + .008, height + (girl ? .015 : -.015), .21);
    target.applyAxisAngle(up, body.rotation.y).add(body.position);
    actor[side].solve(target, lateral * .53, -1, -.33, hold);
    palm(actor, side, girl ? .06 : -.06, girl ? .36 : 2.78, hold);
  }
  rig.expression?.set(0, girl ? .09 : -.09, 1 - smoothstep(Math.abs(time % 4.1 - 2.2), .04, .14), .72);
  actor.correct();
  rig.update(dt);
}
