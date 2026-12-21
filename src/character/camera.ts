import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import type { Character } from './rig';
import { boomLimit } from './physics';

const shoulderPitch = .085;
const minPitch = MathUtils.degToRad(-28);
const maxPitch = MathUtils.degToRad(62);
const subjectClearance = .56;
const walkDistance = 4.3;
/** Seconds of steady movement before the camera starts drifting behind the player (Genshin-style soft follow). */
const followDelay = 2.5;
const portraitDistance = 1.65;
const zoomStops = [portraitDistance, walkDistance, 5.85];
const walkTurnDamping = 14, manualTurnRate = 2.7;
const { clamp, damp, lerp, smoothstep } = MathUtils;

type Walker = NonNullable<Ctx['player']> & { character: Character; yaw: number; velocity: Vector3 };
export interface LocomotionCue {
  character: Character;
  clip: 'start' | 'stop' | 'turn90' | 'turn180' | 'pivot';
  radians: number;
  speed: number;
}

export function onLocomotion(bus: EventTarget, receive: (cue: LocomotionCue) => void, signal: AbortSignal) {
  bus.addEventListener('character:locomotion',event => receive((event as CustomEvent<LocomotionCue>).detail),{signal});
}

export function shortest(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function follow(ctx: Ctx) {
  const { camera, world } = ctx;
  const pivot = new Vector3(), ray = new Vector3(), corrected = new Vector3();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let yaw = Math.PI, pitch = shoulderPitch, desiredPitch = pitch, desiredYaw = yaw;
  let distance = walkDistance, zoom = distance, lastInput = 0;
  let turning = false, idle = false, touched = false, interrupted = false;
  let startYaw = yaw, startZoom = zoom, startPitch = pitch;
  let viewYaw = yaw;
  let basis: number | undefined, followTime = 0, lead = 0, lastBearing = 0, widen = 0;
  let recovering = false;
  let eye = walkDistance;
  let walking = false, pivoting = false, reversing = false, zoomIndex = 1, wheel = 0, lastZoom = -1;
  let minimumDistance = subjectClearance;

  function release() {
    basis = undefined;
    followTime = wheel = 0;
    walking = pivoting = false;
  }

  function reset() {
    release();
    zoomIndex = 1;
    lead = widen = 0;
    yaw = desiredYaw = viewYaw = Math.PI;
    pitch = desiredPitch = shoulderPitch;
    zoom = distance = eye = walkDistance;
    lastInput = ctx.uniforms.uTime.value;
    idle = turning = touched = interrupted = false;
  }
  function wake() {
    lastInput = ctx.uniforms.uTime.value;
    if (idle) {
      zoom = startZoom;
      desiredYaw = yaw;
      desiredPitch = pitch;
      idle = false;
    }
  }
  function interrupt() {
    wake();
    touched = true;
  }
  function orbit(horizontal: number, vertical: number) {
    interrupt();
    followTime = 0;
    basis = undefined;
    turning = false;
    // One pointer jump (finger lifted / relocated) must not throw the view around.
    desiredYaw -= clamp(horizontal,-60,60) * .0054;
    desiredPitch = clamp(desiredPitch - clamp(vertical,-60,60) * .004,minPitch,maxPitch);
  }
  function steer(right: number, forward: number, jump: boolean, rotate: boolean) {
    const player = ctx.player as Walker | null;
    const speed = Math.hypot(right,forward);
    const bearing = Math.atan2(right,forward);
    if (!speed || Math.abs(shortest(bearing-lastBearing)) > .32) {
      basis = undefined;
      followTime = 0;
    }
    lastBearing = bearing;
    if (speed) basis ??= viewYaw;
    const radians = player && basis !== undefined ? shortest(basis-bearing-player.yaw) : 0;
    const cap = 4 * Math.PI;
    // Only a near-reversal from a standstill turns on the spot; otherwise the character turns while moving.
    const inPlace = !walking && speed > .01 && Math.abs(radians) > (pivoting ? .32 : 2.6);
    const starting = speed > .01 && !inPlace;
    let clip: LocomotionCue['clip'] | undefined;
    if (inPlace && !pivoting) clip = Math.abs(radians) < Math.PI*.75 ? 'turn90' : walking ? 'pivot' : 'turn180';
    else if (starting && !walking) clip = 'start';
    else if (starting && Math.abs(radians) > 2.6 && !reversing) clip = 'pivot';
    else if (!speed && walking) clip = 'stop';
    if (clip && player) ctx.bus.dispatchEvent(new CustomEvent<LocomotionCue>('character:locomotion',{
      detail:{clip,character:player.character,radians,speed},
    }));
    reversing = starting && Math.abs(radians) > 1.2 && (reversing || Math.abs(radians) > 2.6);
    pivoting = inPlace;
    walking = starting;
    if (inPlace) return { right:0,forward:0,jump,turn:clamp(radians*walkTurnDamping,-cap,cap)/manualTurnRate };
    return { right,forward,jump,turn:Number(rotate) };
  }
  function aim(angle: number) {
    ray.set(-Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch));
  }
  let solid: typeof world.colliders = [], seen = -1;
  const lens: typeof world = Object.create(world, { colliders: { get: () => solid } });
  /** Camera collision only against walls, houses and big props: lamp posts, fences, people and other thin things never shove the lens. */
  function limit(reach: number) {
    if (seen !== world.colliders.length) {
      seen = world.colliders.length;
      solid = world.colliders.filter(collider => collider.top > 1 && (collider.kind === 'circle'
        ? collider.r > .45 : Math.min(collider.maxX-collider.minX, collider.maxZ-collider.minZ) > .3 ||
          Math.max(collider.maxX-collider.minX, collider.maxZ-collider.minZ) > 1.2));
    }
    return boomLimit(lens, pivot, ray, reach);
  }
  function clearAngle(target: number) {
    const delta = shortest(viewYaw-target);
    for (let step = 1; step <= 12; step++) {
      const side = (step%2 ? 1 : -1)*(delta < 0 ? -1 : 1);
      let clear = Math.ceil(step/2)*Math.PI/12, blocked = clear-Math.PI/12;
      aim(target+side*clear);
      if (limit(minimumDistance) < minimumDistance) continue;
      for (let pass = 0; pass < 6; pass++) {
        const mid = (clear+blocked)*.5;
        aim(target+side*mid);
        if (limit(minimumDistance) < minimumDistance) blocked = mid;
        else clear = mid;
      }
      return target+side*clear;
    }
    return target;
  }
  function update(rawDt: number, position: Vector3, heading: number, moving: boolean, eyeLine = 1.57, framing = false) {
    // A hitch or tab resume must not make damping/recenter jump (and keeps 30 fps phones like 120 fps desktops).
    const dt = Math.min(rawDt,.05);
    const player = ctx.player as Walker | null;
    const catchingUp = camera.position.distanceTo(position) > walkDistance + 1.5;
    minimumDistance = framing || catchingUp ? .56 : subjectClearance;
    if (framing) wake();
    if (!moving || framing) followTime = 0;
    if (moving) {
      interrupt();
      turning = false;
      if (!framing && !reduced && (followTime += dt) > followDelay) {
        const cap = dt*.9*smoothstep(followTime,followDelay,followDelay+1.5);
        desiredYaw += clamp(shortest(heading-desiredYaw)*dt*1.2,-cap,cap);
      }
    }
    interrupted = touched;
    touched = false;
    const rest = ctx.uniforms.uTime.value - lastInput - 8;
    if (rest > 0 && !reduced && framing) {
      if (!idle) {
        idle = true;
        startYaw = yaw;
        startZoom = zoom;
        startPitch = pitch;
      }
      const travel = smoothstep(rest,0,9);
      desiredYaw = startYaw + shortest(heading + Math.PI - startYaw)*travel;
      desiredPitch = lerp(startPitch,0,travel);
      zoom = lerp(startZoom,Math.min(1.26,startZoom),travel);
    } else if (turning) {
      const delta = shortest(heading + Math.PI - desiredYaw);
      desiredYaw += clamp(delta,-dt*2.35,dt*2.35);
      desiredPitch = damp(desiredPitch,0,5,dt);
      if (Math.abs(delta) < .002) turning = false;
    }
    yaw = damp(yaw,desiredYaw,22,dt);
    pitch = damp(pitch,desiredPitch,22,dt);
    // The wanted (zoom) distance is eased on its own; it never reads back last frame's wall hit, which made
    // the pivot height, FOV and lag flip between two values every frame in small rooms.
    eye = !dt ? zoom : damp(eye,zoom,6,dt);
    const eased = eye;
    const height = position.y + lerp(eyeLine-.035,1.21,smoothstep(eased,1.04,2.83));
    const tracking = dt && !reduced && !framing && !catchingUp && eased > 2.3 &&
      (pivot.x-position.x)**2 + (pivot.z-position.z)**2 < .65**2;
    const delay = tracking ? Math.exp(-dt*18) : 0;
    pivot.set(position.x + clamp((pivot.x-position.x)*delay,-.3,.3),
      dt ? damp(pivot.y,height,18,dt) : height,
      position.z + clamp((pivot.z-position.z)*delay,-.3,.3));
    const delta = shortest(yaw-viewYaw);
    const target = dt ? viewYaw+clamp(delta,-dt*5,dt*5) : yaw;
    aim(target);
    viewYaw = target;
    const wanted = Math.max(minimumDistance,eased);
    if (limit(minimumDistance) < minimumDistance) {
      // Pinned against a wall or the tree with no room even for the closest lens: slide around it. The slide is
      // rate-limited and also moves the goal yaw; before, only viewYaw jumped (up to 90 degrees in one frame) while
      // yaw kept pulling it back, so in small rooms the view swung back and forth every frame.
      const clear = clearAngle(target);
      viewYaw = target + clamp(shortest(clear-target),-dt*3,dt*3);
      yaw = desiredYaw = viewYaw;
      aim(viewYaw);
    }
    // Walls pull the lens in at once; once clear it eases back out slowly, so tight rooms do not pump.
    const allowed = Math.max(minimumDistance,limit(wanted));
    if (allowed < wanted - .01) recovering = true;
    else if (Math.abs(allowed-distance) < .05) recovering = false;
    distance = allowed <= distance || !dt || !recovering ? allowed :
      Math.min(damp(distance,allowed,1.6,dt),distance+2.4*dt);
    camera.position.copy(pivot).addScaledVector(ray,distance);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    const resolved = world.resolve(camera.position.x,camera.position.z,camera.position.y,.2);
    corrected.set(resolved.x,camera.position.y,resolved.z);
    if (camera.position.distanceTo(corrected) < .25) {
      camera.position.x = corrected.x;
      camera.position.z = corrected.z;
    }
    const speed = player && !framing && !reduced ? Math.hypot(player.velocity.x,player.velocity.z) : 0;
    const sprint = smoothstep(speed,4.2,6);
    const vfxKick = sprint && ctx.scene?.children.some(node => node.name === 'vfx') ? 3 : 0;
    widen = damp(widen,sprint*(4-vfxKick),8,dt);
    if (widen < .001) widen = 0;
    const fov = eased <= portraitDistance+.02 ? 43 :
      43 + (16.5+widen) * Math.pow(smoothstep(eased,portraitDistance,walkDistance),.5);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const lateral = speed && player ? player.velocity.x*Math.cos(viewYaw) - player.velocity.z*Math.sin(viewYaw) : 0;
    lead = damp(lead,clamp(lateral*.11,-.3,.3),4,dt);
    const shoulder = (.26 * smoothstep(camera.aspect,.85,1.42) - lead) * smoothstep(distance,1.4,3.4);
    camera.lookAt(pivot.x-Math.cos(viewYaw)*shoulder,pivot.y,pivot.z+Math.sin(viewYaw)*shoulder);
    camera.updateMatrixWorld();
    return distance;
  }
  return { ctx, reset, update, orbit, interrupt, wake, steer, release, yaw: () => basis ?? viewYaw, interrupted: () => interrupted,
    endPinch() { wheel = 0; },
    zoom(amount: number) {
      interrupt();
      followTime = 0;
      const time = ctx.uniforms.uTime.value;
      if (time-lastZoom > .22) wheel = 0;
      lastZoom = time;
      wheel += amount;
      if (Math.abs(wheel) < 80) return;
      const next = clamp(zoomIndex+Math.sign(wheel),0,zoomStops.length-1);
      wheel = 0;
      if (zoomIndex === next) return;
      zoomIndex = next;
      zoom = zoomStops[next];
      turning = !reduced && !next;
    },
  };
}
