import { MathUtils, Object3D, Quaternion, Vector3, type Mesh } from 'three';
import type { Ctx } from '../types';
import type { Partner } from '../net/sync';
import type { Character } from '../character/rig';
import { boomLimit } from '../character/physics';
import { companion } from './companion';
import { layout } from '../village/layout';
import type { Pair } from '../../server/social-rules';
import { performers } from '../character/animation';
import { company } from './duet';
import { isVrmBody } from '../character/vrm/pose';
import { dance, sit } from '../character/vrm/partners';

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

export function reach(body: Object3D, side: 'left' | 'right', goal: Vector3, onSnow = false) {
  const upper = joint(body, `${side}UpperArm`), lower = joint(body, `${side}LowerArm`), hand = joint(body, `${side}Hand`);
  if (!upper?.parent || !lower || !hand) return;
  upper.parent.worldToLocal(toward.copy(goal)).sub(upper.position);
  const first = lower.position.length(), second = hand.position.length();
  const distance = MathUtils.clamp(toward.length(), Math.abs(first - second) + .0001, first + second - .0001);
  const along = (distance * distance + first * first - second * second) / (2 * distance);
  toward.normalize();
  bend.set(side === 'left' ? .45 : -.45, -1, onSnow ? .05 : -.44);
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
  const film = company(ctx,actors,performers);
  const benches = layout(ctx.quality.tier).filter(site => site.kind === 'bench');
  function benchAt(x: number, z: number) {
    for (const site of benches) {
      if ((x - site.center.x) ** 2 + (z - site.center.z) ** 2 < 2.35 ** 2) return site;
    }
  }
  const guide = companion(ctx, still);
  const restHeight = new WeakMap<Object3D, number>();
  function soloStep(body: Object3D, speed: number, glance: number, dt: number) {
    const head = joint(body, 'head'), hips = joint(body, 'hips');
    if (head) head.rotation.y = .74 * glance;
    const run = MathUtils.smoothstep(speed, 1.88, 5.6);
    phase += dt * speed * 2 * Math.PI / (1.46 + .99 * run);
    stride(body, phase, Math.min(.38 + .1 * run, speed * .23));
    if (hips) {
      if (!restHeight.has(hips)) restHeight.set(hips, hips.position.y);
      let rise = Infinity;
      for (const side of sides) {
        const thigh = joint(body, side + 'UpperLeg'), shin = joint(body, side + 'LowerLeg'), foot = joint(body, side + 'Foot');
        if (!thigh || !shin || !foot) continue;
        const angle = thigh.rotation.x, bend = angle + shin.rotation.x;
        const lift = shin.position.y * (Math.cos(angle) - 1) - shin.position.z * Math.sin(angle)
          + foot.position.y * (Math.cos(bend) - 1) - foot.position.z * Math.sin(bend);
        rise = Math.min(rise, lift);
      }
      if (Number.isFinite(rise)) hips.position.y = restHeight.get(hips)! - rise;
    }
    const rig = body.children.at(-1);
    if (rig && 'queuePose' in rig && typeof rig.queuePose === 'function') {
      if ('held' in body && speed > .065) body.held = false;
      rig.queuePose(dt);
    }
  }
  const local = new Vector3(), other = new Vector3(), center = new Vector3();
  const head = new Vector3(), partnerHead = new Vector3(), target = new Vector3(), goal = new Vector3();
  const focus = new Vector3(), eye = new Vector3(), original = new Quaternion();
  const track = new Vector3(), step = new Vector3(), parcel = new Vector3();
  const stage = { local, other, center, head, partnerHead, parcel, near: false, byBench: false, blocked: false, wave: false, yaw: 0 };
  let waving = false, waveUntil = 0, phase = 0, lastId = '';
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
  let riding = false, lying = false;
  let unbind: (() => void) | undefined;
  function hugShot(mask: (her?: Object3D, him?: Object3D) => void) {
    const { scene } = ctx;
    const previous = scene.onBeforeRender;
    const contact: typeof previous = function (...args) {
      previous.apply(scene, args);
      if (args[2] === camera) mask(joint(actors.her, 'head'), joint(actors.him, 'head'));
    };
    scene.onBeforeRender = contact;
    unbind = () => {
      if (scene.onBeforeRender === contact) scene.onBeforeRender = previous;
      mask();
    };
  }
  function kissShot(pair: Pair) {
    const { scene, bus } = ctx;
    const previous = scene.onBeforeRender;
    const start = ctx.uniforms.uTime.value;
    const ownLens = bus.dispatchEvent(new CustomEvent('social:pair', {
      cancelable:true, detail:{ kind:'hug', active:true, kiss:{ lead:pair.lead, yaw:pair.yaw } },
    }));
    const contact: typeof previous = function (...args) {
      previous.apply(scene, args);
      if (args[2] !== camera) return;
      const elapsed = ctx.uniforms.uTime.value - start;
      const weight = still ? 1 : MathUtils.smootherstep(elapsed, .52, 1.75) - MathUtils.smootherstep(elapsed, 3.2, 4.6);
      const bearing = pair.yaw + (pair.lead === 'her' ? -.22 : .22);
      const staged = performers.get(actors.her)?.external && performers.get(actors.him)?.external;
      const distance = Math.max(staged ? 1.256 : 1.02, 1.22 / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360));
      target.set(Math.sin(bearing), .03, Math.cos(bearing)).normalize();
      if (ownLens && boomLimit(world, focus, target, distance) >= distance - .01) {
        const blend = still ? 1 : MathUtils.smootherstep(elapsed, 0, .68);
        eye.copy(focus).addScaledVector(target, distance);
        original.copy(camera.quaternion);
        camera.position.lerp(eye, blend);
        camera.lookAt(focus);
        camera.quaternion.slerp(original, 1 - blend);
        camera.updateMatrixWorld();
      }
      for (const body of [actors.her, actors.him]) {
        const giver = body.name === pair.lead;
        const face = joint(body, 'head');
        if (face && !performers.get(body)?.external) {
          const sign = body === actors.her ? 1 : -1;
          face.rotation.y = sign * (giver ? MathUtils.lerp(1.14, .035, weight) : 1.19);
          face.rotation.x = MathUtils.lerp(face.rotation.x, body === actors.her ? -.17 : .12, weight);
          face.updateWorldMatrix(true, true);
        }
        for (const name of ['Face', 'eye_over']) {
          const mesh = joint(body, name) as Mesh | undefined;
          if (!mesh?.morphTargetDictionary || !mesh.morphTargetInfluences) continue;
          for (const key of ['blinkLeft', 'blinkRight']) {
            const index = mesh.morphTargetDictionary[key];
            if (index !== undefined) mesh.morphTargetInfluences[index] = Math.max(mesh.morphTargetInfluences[index], weight);
          }
        }
      }
    };
    scene.onBeforeRender = contact;
    unbind = () => {
      if (scene.onBeforeRender === contact) scene.onBeforeRender = previous;
      bus.dispatchEvent(new CustomEvent('social:pair', { detail: null }));
    };
  }
  function release() {
    film.release();
    unbind?.();
    unbind = undefined;
    if (lying || riding) {
      for (const body of [actors.her, actors.him]) {
        body.rotation.set(0, body.rotation.y, 0);
        for (const side of sides) {
          const thigh = joint(body, side + 'UpperLeg');
          if (thigh) thigh.rotation.set(thigh.rotation.x, 0, 0, 'XYZ');
        }
        const shadow = body.children[0];
        if (shadow?.type === 'Mesh') shadow.visible = true;
      }
    }
    lying = riding = false;
  }
  function carry(player: Player, driver: boolean, yaw: number, speed: number, dt: number, elapsed: number) {
    const { him, her } = actors;
    if (driver) {
      if (riding) {
        step.subVectors(player.position, track).setY(0).clampLength(0, 1.48 * dt);
        const safe = world.resolve(track.x + step.x, track.z + step.z, player.position.y, .276);
        player.position.set(safe.x, player.position.y, safe.z);
        speed = step.length() / Math.max(.001, dt);
      }
      const scale = Math.max(1, Math.hypot(player.velocity.x, player.velocity.z) / 1.48);
      player.velocity.x /= scale;
      player.velocity.z /= scale;
      him.position.copy(player.position);
    } else {
      player.position.copy(him.position);
      player.velocity.set(0, 0, 0);
    }
    riding = true;
    track.copy(him.position);
    phase += dt * speed * 4.6;
    const lift = still ? 1 : MathUtils.smootherstep(elapsed, 0, .76);
    const dip = lift >= 1 ? 0 : Math.sin(lift * Math.PI) * .115;
    const bounce = still ? 0 : .016 * Math.sin(phase * 2) * Math.min(speed, 1);
    him.rotation.y = her.rotation.y = yaw;
    him.position.y -= dip;
    stride(him, phase, Math.min(.42, speed * .245), 0, dip * 2);
    joint(him, 'spine')?.rotation.set(.25 + dip, 0, 0);
    joint(him, 'head')?.rotation.set(-.23, -.13, .04);
    her.position.set(.025, .412 * lift + bounce, -.54 + .203 * lift).applyAxisAngle(up, yaw).add(him.position);
    const shadow = her.children[0];
    if (shadow?.type === 'Mesh') shadow.visible = false;
    stride(her, 0, 0, .91 * lift);
    joint(her, 'spine')?.rotation.set(.19, 0, -.105);
    joint(her, 'head')?.rotation.set(-.12, -.19, .14);
    for (const side of sides) {
      const sign = side === 'left' ? 1 : -1;
      joint(her, side + 'UpperLeg')?.rotation.set(-1.36 * lift, 0, sign * .64 * lift, 'YXZ');
      joint(her, side + 'LowerLeg')?.rotation.set(1.83 * lift, 0, 0);
      goal.set(sign * .255, 1.04 + bounce, -.074).applyAxisAngle(up, yaw).add(him.position);
      reach(him, side, goal);
      goal.set(sign * .145, 1.45 - dip, .245).applyAxisAngle(up, yaw).add(him.position);
      reach(her, side, goal);
    }
    center.lerpVectors(him.position, her.position, .5);
    const rear = target.set(0, 0, -.29).applyAxisAngle(up, yaw).add(him.position);
    const safe = world.resolve(rear.x, rear.z, rear.y + .55, .32);
    stage.blocked = Math.hypot(safe.x - rear.x, safe.z - rear.z) > .14;
    focus.copy(center).y += 1.026;
    eye.subVectors(camera.position, center).applyAxisAngle(up, -.72);
    eye.y = .67;
    eye.normalize();
    const distance = Math.max(3.18, 1.86 / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360));
    eye.multiplyScalar(boomLimit(world, focus, eye, distance)).add(focus);
    original.copy(camera.quaternion);
    camera.position.lerp(eye, lift);
    camera.lookAt(focus);
    camera.quaternion.slerp(original, 1 - lift);
    camera.updateMatrixWorld();
  }
  function together(kind: 'gift' | 'kiss' | 'stars', lead: Object3D, yaw: number, elapsed: number) {
    lying = kind === 'stars';
    const kiss = kind === 'kiss';
    const ease = MathUtils.smootherstep;
    const blend = still ? 1 : ease(elapsed, 0, .84);
    const touch = still ? 1 : ease(elapsed, .48, 1.85) - ease(elapsed, 3.15, 4.68);
    const handoff = still ? .5 : ease(elapsed, .83, 2.55);
    if (lying) {
      if (center.lengthSq() < .01) center.z = 1;
      center.setLength(6.2);
      yaw = Math.atan2(center.x, center.z);
    }
    floor(center);
    parcel.set(.125 - .22 * handoff, 1.13 + .065 * handoff, .16).applyAxisAngle(up, yaw).add(center);
    for (const body of [actors.her, actors.him]) {
      const giver = body === lead;
      const sign = body === (kiss ? actors.her : lead) ? 1 : -1;
      const half = lying ? .365 : kiss ? .268 - .095 * touch : .511;
      const offset = lying ? .85 : kiss ? (giver ? .026 : -.026) : 0;
      body.position.set(sign * half, 0, offset).applyAxisAngle(up, yaw).add(center);
      floor(body.position);
      const facing = lying ? yaw + .065 * sign : yaw - sign * (kiss ? 1.36 : 1.18);
      body.rotation.set(0, facing, 0);
      stride(body, 0, 0);
      const face = joint(body, 'head');
      if (lying) {
        const vrm = body.children.find(isVrmBody);
        vrm?.relaxArms();
        const shadow = body.children[0];
        if (shadow?.type === 'Mesh') shadow.visible = false;
        body.rotateX(-Math.PI / 2);
        body.position.y += .177;
        face?.rotation.set(.05, -sign * .16, sign * .04);
        for (const side of sides) {
          const spread = side === 'left' ? 1 : -1;
          const outer = sign === spread;
          if (outer) {
            if (!vrm) {
              joint(body, side + 'UpperArm')?.rotation.set(.015, 0, spread * .36);
              joint(body, side + 'LowerArm')?.rotation.set(-.17, 0, -spread * .122);
            }
          } else {
            goal.set(sign * .047, .176, -.007).applyAxisAngle(up, yaw).add(center);
            reach(body, side, goal, true);
          }
          joint(body, side + 'UpperLeg')?.rotation.set(0, 0, spread * .075);
        }
      } else if (kiss) {
        if (sign > 0) body.position.y += .038 * touch;
        joint(body, 'spine')?.rotation.set((giver ? .226 : .064) * touch, 0, 0);
        face?.rotation.set(0, giver ? 0 : sign * 1.1, (giver ? -.18 : .1) * touch);
        for (const side of sides) {
          const spread = side === 'left' ? 1 : -1;
          goal.set(-sign * .15, sign > 0 ? 1.26 : 1.055, spread * sign * .261 + offset).applyAxisAngle(up, yaw).add(center);
          reach(body, side, goal);
        }
      } else {
        face?.rotation.set(.21 - .17 * ease(elapsed, 2.8, 4), sign * .205, sign * .055);
        for (const side of sides) {
          const spread = side === 'left' ? 1 : -1;
          goal.set(.21 * sign, -.07 + sign * .022, spread * sign * .096).applyAxisAngle(up, yaw).add(parcel);
          reach(body, side, goal);
        }
      }
    }
    const height = lying ? 2.28 : kiss ? 1.14 : 1.39;
    const range = Math.max(height, (lying ? 1.95 : kiss ? 1.1 : 1.78) / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360));
    focus.copy(center).y += lying ? .25 : kiss ? 1.431 : 1.272;
    eye.set(0, lying ? range : .1, lying ? .008 : range).applyAxisAngle(up, yaw).add(focus);
    original.copy(camera.quaternion);
    camera.position.lerp(eye, blend);
    camera.lookAt(focus);
    camera.quaternion.slerp(original, 1 - blend);
    camera.updateMatrixWorld();
    return yaw;
  }
  function update(player: Player, remote: Partner | null, pair: Pair | undefined, elapsed: number, dt: number, time: number) {
    const active = pair?.active ? pair : undefined;
    if ((lying && active?.kind !== 'stars') || (riding && active?.kind !== 'carry')) release();
    const first = active?.lead ?? player.character;
    const lead = actors[first], follower = actors[first === 'her' ? 'him' : 'her'];
    const mine = active?.mine !== false;
    const me = mine ? lead : follower, them = mine ? follower : lead;
    local.copy(player.position);
    let speed = 0, glance = 0, attention = local;
    stage.blocked = false;
    stage.wave = player.emote === 'wave' && !waving;
    waving = player.emote === 'wave';
    if (remote) {
      guide.reset();
      other.copy(remote.position);
      if (!active && other.distanceToSquared(local) < .49) {
        target.subVectors(other, local).setY(0);
        if (target.lengthSq() < .0001) target.set(player.character === 'her' ? 1 : -1, 0, 0);
        other.copy(local).add(target.setLength(.7));
      }
      speed = Math.hypot(remote.velocity.x, remote.velocity.z);
      them.rotation.y = remote.yaw;
    } else if (!active) {
      const buddy = guide.update(local, player.yaw, dt);
      other.copy(buddy.position);
      speed = buddy.speed;
      attention = buddy.look;
      glance = buddy.glance;
      them.rotation.y = buddy.yaw;
      if (stage.wave) waveUntil = time + 1.85;
    } else {
      other.copy(guide.position);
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
      const wave = remote ? remote.emote === 'wave' : time < waveUntil;
      const driven = film.follow(them,speed,wave,dt,attention,remote ? undefined : guide.state);
      if (!driven && !remote) soloStep(them, speed, glance, dt);
      else if (!driven) {
        phase += dt * speed * 3.6;
        stride(them, phase, Math.min(.72, speed * .17));
      }
      if (!driven && wave) {
        const shoulder = joint(them, 'rightUpperArm'), elbow = joint(them, 'rightLowerArm');
        shoulder?.rotation.set(-.56, 0, -1.13);
        elbow?.rotation.set(-.4, 0, -1.7 - .32 * Math.sin(time * 10));
      }
    } else {
      const { kind } = active;
      if (lastId !== active.id) {
        film.release();
        lastId = active.id;
        phase = 0;
        seat = benchAt(active.x, active.z);
      }
      lead.visible = follower.visible = true;
      center.set(active.x, 0, active.z);
      let yaw = active.yaw;
      const acting = (kind === 'hug' || kind === 'kiss') && performers.has(lead) && performers.has(follower);
      if (acting) {
        floor(center);
        film.direct(kind === 'hug' ? 'hug' : 'cheek',lead,center,yaw,elapsed,dt,0,still);
        if (kind === 'hug') frame(kind,yaw,elapsed);
        else {
          focus.copy(center);
          focus.y += 1.338;
        }
      } else if (kind === 'carry') {
        const driver = !remote || me === actors.him;
        yaw = driver ? player.yaw : remote.yaw;
        carry(player, driver, yaw, driver ? Math.hypot(player.velocity.x, player.velocity.z) : speed, dt, elapsed);
      } else if (kind === 'gift' || kind === 'stars' || kind === 'kiss') {
        yaw = together(kind, lead, yaw, elapsed);
      } else if (kind === 'hands') {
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
          else if (!remote) guide.hold(local, follower.position, yaw);
        }
        lead.rotation.y = follower.rotation.y = yaw;
        center.lerpVectors(lead.position, follower.position, .5);
        if (!film.direct('hands',lead,center,yaw,elapsed,dt,speed,still)) {
          for (const body of [lead, follower]) stride(body, phase, Math.min(.72, speed * .17));
          goal.copy(center).y += .9 + .028 * Math.cos(phase);
          reach(lead, 'left', goal);
          reach(follower, 'right', goal);
        }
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
        const first = performers.get(lead), second = performers.get(follower);
        const duet = (kind === 'sit' || kind === 'dance') && first && second &&
          isVrmBody(first.rig.root) && isVrmBody(second.rig.root);
        const across = kind === 'throw' || kind === 'dance' || kind === 'hug';
        const half = kind === 'throw' ? 1.06 : kind === 'hug' ? .191 : kind === 'dance' ? .34 : kind === 'photo' ? .275 : kind === 'build' ? .55 : .41;
        const beat = elapsed * Math.PI * 2 / 1.8;
        const spacing = duet ? kind === 'dance' ? .274 : .304 : half;
        const sway = kind === 'dance' && !still ? duet ? .038 * Math.sin(elapsed * Math.PI) : Math.sin(beat) * .11 : 0;
        for (const body of [lead, follower]) {
          const sign = body === lead ? 1 : -1;
          const position = body.position;
          target.set(sign * spacing + sway, 0, kind === 'hug' ? sign * .084 : 0).applyAxisAngle(up, yaw).add(center);
          floor(target);
          const blend = still || kind === 'dance' ? 1 : MathUtils.smootherstep(elapsed, 0, .6);
          position.lerp(target, blend);
          if (!remote && body === them && blend < 1) {
            const arc = .82 * Math.sin(blend * Math.PI);
            position.x += Math.sin(player.yaw) * arc;
            position.z += Math.cos(player.yaw) * arc;
          }
          const facing = across ? yaw - sign * Math.PI / 2 : yaw;
          body.rotation.y = facing;
          const seatDepth = kind === 'sit' ? blend : 0;
          const kneel = kind === 'build' || kind === 'write' ? blend * (.69 + .24 * Math.sin(elapsed * 5 + sign)) : 0;
          const dancing = kind === 'dance';
          if (duet && dancing) {
            dance(body === lead ? first : second, sign, elapsed, dt, still);
            continue;
          }
          const drop = seat ? -.33 : duet ? -.817 : -.70;
          position.y += drop * seatDepth - .26 * kneel + (dancing && !still ? .033 * Math.sin(beat * 3) : 0);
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
          if (duet && kind === 'sit') {
            sit(body === lead ? first : second, sign, seatDepth, !!seat, still ? 0 : elapsed);
          } else if (kind === 'hug' || dancing) {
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
  return { update, hugShot, kissShot, direct:film.direct, release, reset() { release(); guide.reset(); waving = false; waveUntil = 0; lastId = ''; } };
}
