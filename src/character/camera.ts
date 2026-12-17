import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import { boomLimit } from './physics';

const shoulderPitch = .085;
const walkDistance = 3.55;

export function follow(ctx: Ctx) {
  const { camera, world } = ctx;
  const pivot = new Vector3(), ray = new Vector3();
  let yaw = Math.PI, pitch = shoulderPitch, desiredPitch = pitch, desiredYaw = yaw;
  let distance = walkDistance, zoom = distance, lastInput = 0;
  function reset() {
    yaw = desiredYaw = Math.PI;
    pitch = desiredPitch = shoulderPitch;
    zoom = distance = walkDistance;
    lastInput = ctx.uniforms.uTime.value;
  }
  function orbit(horizontal: number, vertical: number) {
    desiredYaw -= horizontal * .0054;
    desiredPitch = MathUtils.clamp(desiredPitch - vertical * .0045,-.75,1.14);
    lastInput = ctx.uniforms.uTime.value;
  }
  function update(dt: number, position: Vector3, heading: number, moving: boolean) {
    if (!moving && ctx.uniforms.uTime.value - lastInput > 3.6) {
      const delta = heading-desiredYaw;
      desiredYaw += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-dt*2.1));
      desiredPitch = MathUtils.damp(desiredPitch,shoulderPitch,1.6,dt);
    }
    yaw = MathUtils.damp(yaw,desiredYaw,22,dt);
    pitch = MathUtils.damp(pitch,desiredPitch,22,dt);
    const height = position.y + 1.21 + .24 * (1-MathUtils.smoothstep(zoom,.9,2.83));
    pivot.set(position.x,dt ? MathUtils.damp(pivot.y,height,18,dt) : height,position.z);
    ray.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    const eased = dt ? MathUtils.damp(distance,zoom,10,dt) : zoom;
    distance = boomLimit(world,pivot,ray,eased);
    camera.position.copy(pivot).addScaledVector(ray,distance);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    const fov = 43 + 16.5 * MathUtils.smoothstep(eased,1.1,walkDistance);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const shoulder = .26 * MathUtils.smoothstep(camera.aspect,.85,1.42) * MathUtils.smoothstep(distance,1.4,3.4);
    camera.lookAt(pivot.x-Math.cos(yaw)*shoulder,pivot.y,pivot.z+Math.sin(yaw)*shoulder);
    camera.updateMatrixWorld();
    return distance;
  }
  return { reset, update, orbit, yaw: () => yaw,
    zoom(amount: number) { zoom = MathUtils.clamp(zoom*Math.exp(amount*.0012),.84,6.6); },
  };
}
