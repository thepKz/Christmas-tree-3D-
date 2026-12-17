import { MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import type { Ctx } from '../types';
import type { Partner } from '../net/sync';
import type { Character } from '../character/rig';
import { locomotion } from '../character/physics';
import { layout } from '../village/layout';
import type { Pair } from '../../server/social-rules';

export type Player = NonNullable<Ctx['player']> & {
  character: Character; velocity: Vector3; yaw: number; emote: string | null;
};
const sides = ['left', 'right'] as const;
const up = new Vector3(0, 1, 0);
const toward = new Vector3(), bend = new Vector3(), arm = new Vector3(), rest = new Vector3();
const inverse = new Quaternion();
const caches = new WeakMap<Object3D, Map<string, Object3D>>();
function joint(body: Object3D, name: string) {
  const rig = body.children.at(-1) ?? body;
  let cache = caches.get(rig);
  if (!cache) { cache = new Map(); caches.set(rig, cache); }
  let bone = cache.get(name);
  if (!bone) {
    bone = body.getObjectByName(name);
    if (bone) cache.set(name, bone);
  }
  return bone;
}

export function reach(body: Object3D, side: 'left' | 'right', goal: Vector3) {
  const upper = joint(body, `${side}UpperArm`), lower = joint(body, `${side}LowerArm`), hand = joint(body, `${side}Hand`);
  if (!upper?.parent || !lower || !hand) return;
  upper.parent.worldToLocal(toward.copy(goal)).sub(upper.position);
  const first = lower.position.length(), second = hand.position.length();
  const distance = MathUtils.clamp(toward.length(), Math.abs(first - second) + .0001, first + second - .0001);
  const along = (distance * distance + first * first - second * second) / (2 * distance);
  toward.normalize();
  bend.set(side === 'left' ? .45 : -.45, -1, -.44);
  bend.addScaledVector(toward, -bend.dot(toward)).normalize();
  arm.copy(toward).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, first * first - along * along)));
  upper.quaternion.setFromUnitVectors(rest.copy(lower.position).normalize(), arm.normalize());
  toward.multiplyScalar(distance).addScaledVector(arm, -first).applyQuaternion(inverse.copy(upper.quaternion).invert());
  lower.quaternion.setFromUnitVectors(rest.copy(hand.position).normalize(), toward.normalize());
}

function stride(body: Object3D, phase: number, amount: number, seat = 0, lean = 0) {
  for (const side of sides) {
    const thigh = joint(body, `${side}UpperLeg`), shin = joint(body, `${side}LowerLeg`), foot = joint(body, `${side}Foot`);
    if (!thigh || !shin || !foot) continue;
    const wave = side === 'left' ? phase : phase + Math.PI;
    thigh.rotation.x = -Math.sin(wave) * amount - seat * 1.53 - lean * .82;
    shin.rotation.x = Math.max(0, -Math.cos(wave)) * amount * .95 + seat * 1.57 + lean * 1.46;
    foot.rotation.x = -thigh.rotation.x - shin.rotation.x;
    const sleeve = joint(body, `${side}UpperArm`);
    if (sleeve) sleeve.rotation.x = Math.sin(wave) * amount * .73;
  }
  const spine = joint(body, 'spine');
  if (spine) spine.rotation.x = .06 * seat + lean * .72;
  const front = joint(body, 'front');
  if (front) front.rotation.x = -seat * 1.15 - lean * .76;
}

export function motion(ctx: Ctx, cast: Object3D, still: boolean) {
  const { world, camera } = ctx;
  const actors = { her: cast.getObjectByName('her')!, him: cast.getObjectByName('him')! };
  const benches = layout(ctx.quality.tier).filter(site => site.kind === 'bench');
  function benchAt(x: number, z: number) {
    for (const site of benches) {
      if ((x - site.center.x) ** 2 + (z - site.center.z) ** 2 < 2.35 ** 2) return site;
    }
  }
  const buddy = new Vector3(), companion = locomotion(world, buddy);
  const local = new Vector3(), other = new Vector3(), center = new Vector3();
  const head = new Vector3(), partnerHead = new Vector3(), target = new Vector3(), goal = new Vector3();
  const focus = new Vector3(), eye = new Vector3(), original = new Quaternion();
  const stage = { local, other, center, head, partnerHead, near: false, byBench: false, blocked: false, wave: false, yaw: 0 };
  let following = false, buddyYaw = 0, waving = false, waveUntil = 0, phase = 0, stuck = 0, lastId = '';
  let seat: typeof benches[number] | undefined;
  function floor(point: Vector3) {
    point.y = world.floorAt(point.x, point.z, world.groundHeight(point.x, point.z), .18);
  }
  function frame(kind: Pair['kind'], yaw: number, elapsed: number) {
    const view = kind === 'dance' ? Math.atan2(center.x, center.z) : yaw;
    const writing = kind === 'write' || kind === 'build';
    const angle = writing ? yaw + Math.PI : kind === 'hug' ? yaw + Math.PI + .17 : view;
    focus.copy(center);
    if (writing) focus.addScaledVector(target.set(Math.sin(yaw), 0, Math.cos(yaw)), .56);
    focus.y += writing ? .4 : kind === 'throw' ? 1.08 : kind === 'lantern' ? 1 + Math.max(0, elapsed - 3) * .4 : kind === 'sit' ? .7 : .97;
    const distance = Math.max(writing ? 1.45 : 3.1, (kind === 'throw' || writing ? 1.92 : 1.39) / camera.aspect);
    eye.set(Math.sin(angle) * distance, writing ? 3.7 : kind === 'photo' ? .21 : .65, Math.cos(angle) * distance).add(focus);
    const blend = still ? 1 : MathUtils.smootherstep(elapsed, 0, .85);
    original.copy(camera.quaternion);
    camera.position.lerp(eye, blend);
    camera.lookAt(focus);
    camera.quaternion.slerp(original, 1 - blend);
    camera.updateMatrixWorld();
  }
  function update(player: Player, remote: Partner | null, pair: Pair | undefined, elapsed: number, dt: number, time: number) {
    const active = pair?.active ? pair : undefined;
    const first = active?.lead ?? player.character;
    const lead = actors[first], follower = actors[first === 'her' ? 'him' : 'her'];
    const mine = active?.mine !== false;
    const me = mine ? lead : follower, them = mine ? follower : lead;
    local.copy(player.position);
    let speed = 0;
    stage.blocked = false;
    stage.wave = player.emote === 'wave' && !waving;
    waving = player.emote === 'wave';
    if (remote) {
      following = false;
      other.copy(remote.position);
      if (!active && other.distanceToSquared(local) < .49) {
        target.subVectors(other, local).setY(0);
        if (target.lengthSq() < .0001) target.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        other.copy(local).add(target.setLength(.7));
      }
      speed = Math.hypot(remote.velocity.x, remote.velocity.z);
      them.rotation.y = remote.yaw;
    } else {
      const heading = player.yaw;
      target.set(Math.cos(heading), 0, -Math.sin(heading)).multiplyScalar(.98).add(local);
      target.x += Math.sin(heading) * .76;
      target.z += Math.cos(heading) * .76;
      if (!following || buddy.distanceTo(local) > 8 || stuck > 1.6) {
        companion.spawn(target.x, target.z);
        buddyYaw = Math.atan2(local.x - buddy.x, local.z - buddy.z);
        following = true;
        stuck = 0;
      }
      const distance = target.sub(buddy).setY(0).length();
      target.setLength(Math.min(5.6, Math.max(0, distance - .04) * 6.4));
      speed = companion.advance(dt, target.x, target.z, false).speed;
      stuck = distance > 1.6 && speed < .1 ? stuck + dt : 0;
      other.copy(buddy);
      if (stage.wave) waveUntil = time + 1.85;
      if (speed < .12) target.subVectors(local, other);
      const facing = Math.atan2(target.x, target.z);
      const turn = facing - buddyYaw;
      buddyYaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (still ? 1 : 1 - Math.exp(-12 * dt));
      them.rotation.y = buddyYaw;
    }
    me.position.copy(local);
    them.position.copy(other);
    me.rotation.y = player.yaw;
    them.visible = camera.position.distanceToSquared(other) > .29;
    stage.near = local.distanceToSquared(other) <= 2.25;
    stage.byBench = stage.near && !active && Boolean(remote
      ? benchAt((local.x + remote.position.x) / 2, (local.z + remote.position.z) / 2)
      : benchAt(local.x, local.z));
    if (!active) {
      lastId = '';
      phase += dt * speed * 3.6;
      stride(them, phase, Math.min(.72, speed * .17));
      if (remote ? remote.emote === 'wave' : time < waveUntil) {
        const shoulder = joint(them, 'rightUpperArm'), elbow = joint(them, 'rightLowerArm');
        shoulder?.rotation.set(-.56, 0, -1.13);
        elbow?.rotation.set(-.4, 0, -1.7 - .32 * Math.sin(time * 10));
      }
    } else {
      const { kind } = active;
      if (lastId !== active.id) {
        lastId = active.id;
        phase = 0;
        seat = benchAt(active.x, active.z);
      }
      lead.visible = follower.visible = true;
      center.set(active.x, 0, active.z);
      let yaw = active.yaw;
      if (kind === 'hands') {
        yaw = mine ? player.yaw : remote?.yaw ?? yaw;
        speed = mine ? Math.hypot(player.velocity.x, player.velocity.z) : speed;
        phase += dt * speed * 3.65;
        target.set(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(.84).add(lead.position);
        const resolved = world.resolve(target.x, target.z, target.y, .276);
        follower.position.set(resolved.x, target.y, resolved.z);
        follower.position.y = world.floorAt(resolved.x, resolved.z, target.y, .276);
        stage.blocked = target.distanceTo(follower.position) > .36 || Math.hypot(resolved.x, resolved.z) > 70;
        if (!stage.blocked) {
          if (!mine) player.position.copy(follower.position);
          else if (!remote) buddy.copy(follower.position);
        }
        lead.rotation.y = follower.rotation.y = yaw;
        for (const body of [lead, follower]) stride(body, phase, Math.min(.72, speed * .17));
        center.lerpVectors(lead.position, follower.position, .5);
        goal.copy(center).y += .9 + .028 * Math.cos(phase);
        reach(lead, 'left', goal);
        reach(follower, 'right', goal);
      } else {
        if (kind === 'dance') {
          if (center.lengthSq() < .01) center.z = 1;
          center.setLength(5.6);
          yaw = Math.atan2(center.x, center.z) + (still ? 0 : elapsed * Math.PI / 6);
        } else if (kind === 'sit' && seat) {
          center.copy(seat.center);
          yaw = seat.yaw;
        } else if (kind === 'sit' || kind === 'photo') {
          if (kind === 'sit') {
            if (center.lengthSq() < .01) center.z = 1;
            center.setLength(5.4);
          }
          yaw = Math.atan2(center.x, center.z);
        }
        floor(center);
        const across = kind === 'throw' || kind === 'dance' || kind === 'hug';
        const half = kind === 'throw' ? 1.06 : kind === 'hug' ? .191 : kind === 'dance' ? .34 : kind === 'photo' ? .275 : kind === 'build' ? .55 : .41;
        const beat = elapsed * Math.PI * 2 / 1.8;
        const sway = kind === 'dance' && !still ? Math.sin(beat) * .11 : 0;
        for (const body of [lead, follower]) {
          const sign = body === lead ? 1 : -1;
          const position = body.position;
          target.set(sign * half + sway, 0, kind === 'hug' ? sign * .084 : 0).applyAxisAngle(up, yaw).add(center);
          floor(target);
          const blend = still || kind === 'dance' ? 1 : MathUtils.smootherstep(elapsed, 0, .6);
          position.lerp(target, blend);
          const facing = across ? yaw - sign * Math.PI / 2 : yaw;
          body.rotation.y = facing;
          const seatDepth = kind === 'sit' ? blend : 0;
          const kneel = kind === 'build' || kind === 'write' ? blend * (.69 + .24 * Math.sin(elapsed * 5 + sign)) : 0;
          const dancing = kind === 'dance';
          position.y += (seat ? -.33 : -.70) * seatDepth - .26 * kneel + (dancing && !still ? .033 * Math.sin(beat * 3) : 0);
          stride(body, beat * 1.5, dancing && !still ? .34 : 0, seatDepth, kneel);
          if (seatDepth && !seat) {
            for (const side of sides) {
              const shin = joint(body, `${side}LowerLeg`), foot = joint(body, `${side}Foot`);
              if (shin && foot) {
                shin.rotation.x = .15 * seatDepth;
                foot.rotation.x = .36 * seatDepth;
              }
            }
          }
          const headBone = joint(body, 'head');
          if (headBone) {
            headBone.rotation.z = (kind === 'hug' || kind === 'photo' ? .16 : .044) * sign;
            headBone.rotation.y = kind === 'photo' ? -sign * .14 : 0;
            headBone.rotation.x = kind === 'lantern' ? -.34 : kneel * .33;
          }
          if (kind === 'hug' || dancing) {
            for (const side of sides) {
              const spread = side === 'left' ? 1 : -1;
              goal.set(spread * (dancing ? .36 : .225), (dancing ? 1.17 : 1.12) + sign * .052,
                dancing ? half : .405).applyAxisAngle(up, facing).add(position);
              reach(body, side, goal);
            }
          } else if (kind === 'throw' || kind === 'photo') {
            const photo = kind === 'photo';
            const windup = elapsed - (sign < 0 ? .3 : 0);
            const swing = MathUtils.smootherstep(windup, .48, .94) - MathUtils.smootherstep(windup, 1.12, 1.53);
            goal.set(photo ? sign * .35 : -.24, 1.41 + .12 * Math.sin(beat), photo ? .18 : -.23 + swing * .59)
              .applyAxisAngle(up, facing).add(position);
            reach(body, photo && sign > 0 ? 'left' : 'right', goal);
          } else if (kind === 'lantern' || kneel > 0) {
            goal.copy(center).y += kneel ? .59 : 1.08 + .36 * MathUtils.smootherstep(elapsed, 1.1, 2.9);
            reach(body, sign > 0 ? 'right' : 'left', goal);
          }
        }
        frame(kind, yaw, elapsed);
      }
      stage.yaw = yaw;
      local.copy(me.position);
      other.copy(them.position);
    }
    head.copy(local).y += 1.83;
    partnerHead.copy(other).y += 1.83;
    return stage;
  }
  return { update, reset() { following = waving = false; waveUntil = 0; lastId = ''; } };
}
