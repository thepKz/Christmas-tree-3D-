import { MathUtils, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import type { Character } from './rig';
import { boomLimit } from './physics';

const shoulderPitch = .085;
const minPitch = MathUtils.degToRad(-10);
const maxPitch = MathUtils.degToRad(35);
const subjectClearance = 1.4;
const walkDistance = 3.55;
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
  let walking = false, pivoting = false, zoomIndex = 1, wheel = 0, lastZoom = -1;
  let cast: Object3D | undefined, partner: Vector3 | undefined;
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
    zoom = distance = walkDistance;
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
    desiredYaw -= horizontal * .0054;
    desiredPitch = clamp(desiredPitch - vertical * .004,minPitch,maxPitch);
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
    const inPlace = Math.abs(radians) > (pivoting ? .32 : cap/walkTurnDamping);
    const starting = speed > .01 && !inPlace;
    let clip: LocomotionCue['clip'] | undefined;
    if (inPlace && !pivoting) clip = Math.abs(radians) < Math.PI*.75 ? 'turn90' : walking ? 'pivot' : 'turn180';
    else if (starting && !walking) clip = 'start';
    else if (!speed && walking) clip = 'stop';
    if (clip && player) ctx.bus.dispatchEvent(new CustomEvent<LocomotionCue>('character:locomotion',{
      detail:{clip,character:player.character,radians,speed},
    }));
    pivoting = inPlace;
    walking = starting;
    if (inPlace) return { right:0,forward:0,jump,turn:clamp(radians*walkTurnDamping,-cap,cap)/manualTurnRate };
    return { right,forward,jump,turn:Number(rotate) };
  }
  function aim(angle: number) {
    ray.set(-Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch));
  }
  function limit(reach: number) {
    const wall = boomLimit(world,pivot,ray,reach);
    if (!partner) return wall;
    const east = partner.x-pivot.x, north = partner.z-pivot.z;
    const along = ray.x*east + ray.z*north;
    if (along <= 0) return wall;
    const flat = ray.x**2 + ray.z**2;
    const discriminant = along**2 - flat*(east**2+north**2-.72**2);
    if (discriminant <= 0 || flat < 1e-8) return wall;
    const near = Math.max(.08,(along-Math.sqrt(discriminant))/flat);
    const height = pivot.y + ray.y*near - partner.y;
    return height > 2.05 || height < -.16 ? wall : Math.min(wall,Math.max(.08,near-.08));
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
  function update(dt: number, position: Vector3, heading: number, moving: boolean, eyeLine = 1.57, framing = false) {
    const player = ctx.player as Walker | null;
    const catchingUp = camera.position.distanceTo(position) > walkDistance + 1.5;
    minimumDistance = framing || catchingUp ? .56 : subjectClearance;
    cast ??= ctx.scene?.children.find(child => child.name === 'character');
    partner = player && !framing ? cast?.children.find(child => child.name === (player.character === 'her' ? 'him' : 'her'))?.position : undefined;
    if (framing) wake();
    if (!moving || framing) followTime = 0;
    if (moving) {
      interrupt();
      turning = false;
      if (!framing && !reduced && (followTime += dt) > 1.5) {
        desiredYaw += clamp(shortest(heading-desiredYaw)*dt*3.8,-dt*2.35,dt*2.35);
        desiredPitch = damp(desiredPitch,shoulderPitch,3.8,dt);
      }
    }
    interrupted = touched;
    touched = false;
    const rest = ctx.uniforms.uTime.value - lastInput - 8;
    if (rest > 0 && !reduced) {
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
    const eased = dt ? damp(distance,zoom,6,dt) : zoom;
    const height = position.y + lerp(eyeLine-.035,1.21,smoothstep(eased,1.04,2.83));
    const tracking = dt && !reduced && !framing && !catchingUp && distance > 2.3 &&
      (pivot.x-position.x)**2 + (pivot.z-position.z)**2 < .65**2;
    const delay = tracking ? Math.exp(-dt*18) : 0;
    pivot.set(position.x + clamp((pivot.x-position.x)*delay,-.3,.3),
      dt ? damp(pivot.y,height,18,dt) : height,
      position.z + clamp((pivot.z-position.z)*delay,-.3,.3));
    const delta = shortest(yaw-viewYaw);
    const target = dt ? viewYaw+clamp(delta,-dt*5,dt*5) : yaw;
    aim(target);
    distance = limit(Math.max(minimumDistance,eased));
    if (distance < minimumDistance) {
      viewYaw = clearAngle(target);
      aim(viewYaw);
      distance = limit(Math.max(minimumDistance,eased));
    } else viewYaw = target;
    distance = Math.max(minimumDistance,distance);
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
    lead = damp(lead,clamp(lateral*.11,-.55,.55),9,dt);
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
