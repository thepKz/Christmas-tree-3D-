import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import { boomLimit } from '../character/physics';

export function flightCamera({camera,world}: Ctx) {
  const focus = new Vector3(), arm = new Vector3();
  let blend = 0;
  return (dt: number, feet: Vector3 | null, flying: boolean, reduced: boolean) => {
    if (!feet || reduced) { blend = 0; return; }
    blend = MathUtils.damp(blend,Number(flying),flying ? 3.7 : 6,dt);
    if (blend<.002) return;
    focus.copy(feet).y += 1.18;
    arm.subVectors(camera.position,focus);
    const length = arm.length();
    const weight = blend*MathUtils.smoothstep(length,1.35,3.1);
    if (!weight) return;
    arm.normalize();
    arm.y += .48*weight;
    arm.normalize();
    const distance = boomLimit(world,focus,arm,length+1.36*weight);
    if (distance<.48) return;
    camera.position.copy(focus).addScaledVector(arm,distance);
    camera.lookAt(focus.x - arm.z*.26*(1-weight),focus.y,focus.z + arm.x*.26*(1-weight));
    camera.updateMatrixWorld();
  };
}
