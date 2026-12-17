import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import { boomLimit } from './physics';

const shoulderPitch = .085;
const walkDistance = 3.55;
const portraitDistance = .82;
const { clamp, damp, lerp, smoothstep } = MathUtils;

export function shortest(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function follow(ctx: Ctx) {
  const { camera, world } = ctx;
  const pivot = new Vector3(), ray = new Vector3();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let yaw = Math.PI, pitch = shoulderPitch, desiredPitch = pitch, desiredYaw = yaw;
  let distance = walkDistance, zoom = distance, lastInput = 0;
  let turning = false, idle = false, touched = false, interrupted = false;
  let startYaw = yaw, startZoom = zoom, startPitch = pitch;
  let viewYaw = yaw;

  function reset() {
    yaw = desiredYaw = viewYaw = Math.PI;
    pitch = desiredPitch = shoulderPitch;
    zoom = distance = walkDistance;
    lastInput = ctx.uniforms.uTime.value;
    idle = turning = touched = interrupted = false;
  }
  function wake() {
    lastInput = ctx.uniforms.uTime.value;
    if (idle) {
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
    turning = false;
    desiredYaw -= horizontal * .0054;
    desiredPitch = clamp(desiredPitch - vertical * .0045,-.75,1.14);
  }
  function aim(angle: number) {
    ray.set(-Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch));
  }
  function clearAngle(target: number) {
    const delta = shortest(viewYaw-target);
    for (let step = 1; step <= 12; step++) {
      const side = (step%2 ? 1 : -1)*(delta < 0 ? -1 : 1);
      let clear = Math.ceil(step/2)*Math.PI/6, blocked = clear-Math.PI/6;
      aim(target+side*clear);
      if (boomLimit(world,pivot,ray,.56) < .56) continue;
      for (let pass = 0; pass < 6; pass++) {
        const mid = (clear+blocked)*.5;
        aim(target+side*mid);
        if (boomLimit(world,pivot,ray,.56) < .56) blocked = mid;
        else clear = mid;
      }
      return target+side*clear;
    }
    return target;
  }
  function update(dt: number, position: Vector3, heading: number, moving: boolean, eyeLine = 1.57, framing = false) {
    if (framing) wake();
    if (moving) {
      if (idle) zoom = startZoom;
      interrupt();
      turning = false;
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
    pivot.set(position.x,dt ? damp(pivot.y,height,18,dt) : height,position.z);
    const delta = shortest(yaw-viewYaw);
    const target = dt ? viewYaw+clamp(delta,-dt*5,dt*5) : yaw;
    aim(target);
    distance = boomLimit(world,pivot,ray,eased);
    if (distance < .56 && zoom < 2.83) {
      viewYaw = clearAngle(target);
      aim(viewYaw);
      distance = boomLimit(world,pivot,ray,Math.max(.56,eased));
    } else viewYaw = target;
    camera.position.copy(pivot).addScaledVector(ray,distance);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    const fov = 43 + 16.5 * smoothstep(eased,1.1,walkDistance);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const shoulder = .26 * smoothstep(camera.aspect,.85,1.42) * smoothstep(distance,1.4,3.4);
    camera.lookAt(pivot.x-Math.cos(viewYaw)*shoulder,pivot.y,pivot.z+Math.sin(viewYaw)*shoulder);
    camera.updateMatrixWorld();
    return distance;
  }
  return { reset, update, orbit, interrupt, wake, yaw: () => viewYaw, interrupted: () => interrupted,
    zoom(amount: number) {
      interrupt();
      const next = clamp(zoom*Math.exp(amount*.0012),portraitDistance,6.6);
      if (next <= 2.35 && zoom > 2.35) turning = !reduced;
      if (next > 2.35) turning = false;
      zoom = next;
    },
  };
}
