import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import { boomLimit } from './physics';

export function follow(ctx: Ctx) {
  const { camera, world } = ctx;
  const pivot = new Vector3(), ray = new Vector3();
  let yaw = Math.PI, pitch = .177, desiredPitch = pitch, desiredYaw = yaw;
  let distance = 3.82, zoom = distance, lastInput = 0;
  function reset() {
    yaw = desiredYaw = Math.PI;
    pitch = desiredPitch = .177;
    zoom = distance = camera.aspect < .85 ? 4.45 : 3.82;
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
      desiredPitch = MathUtils.damp(desiredPitch,.177,1.6,dt);
    }
    yaw = MathUtils.damp(yaw,desiredYaw,22,dt);
    pitch = MathUtils.damp(pitch,desiredPitch,22,dt);
    const height = position.y + 1.09 + .36 * (1-MathUtils.smoothstep(zoom,.9,2.83));
    pivot.set(position.x,dt ? MathUtils.damp(pivot.y,height,18,dt) : height,position.z);
    ray.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    const eased = dt ? MathUtils.damp(distance,zoom,10,dt) : zoom;
    distance = boomLimit(world,pivot,ray,eased);
    camera.position.copy(pivot).addScaledVector(ray,distance);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    camera.lookAt(pivot);
    camera.updateMatrixWorld();
    return distance;
  }
  return { reset, update, orbit, yaw: () => yaw,
    zoom(amount: number) { zoom = MathUtils.clamp(zoom*Math.exp(amount*.0012),.84,6.6); },
  };
}
