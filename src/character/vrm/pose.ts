import type { Object3D } from 'three';
import type { VrmBody } from './body';

export function isVrmBody(root: Object3D): root is VrmBody {
  return 'relaxArms' in root;
}

const restRoll = 1.31;
const reelIdle = .34;

export function poseArm(upper: Object3D, lower: Object3D, sign: number,
  swing = .06, roll = -sign * reelIdle, flex = -.26, curl = 0) {
  const lift = roll + sign * reelIdle;
  const pitch = swing > 0 ? .44 * Math.tanh(swing / .56) : .88 * Math.tanh(swing);
  upper.rotation.set(pitch, 0, -sign * restRoll + .8 * lift);
  lower.rotation.set(0, sign * flex, curl - sign * .08);
}

export function retargetArm(upper: Object3D, lower: Object3D, sign: number, lean = 0, bank = 0) {
  poseArm(upper, lower, sign, upper.rotation.x, upper.rotation.z, lower.rotation.x, lower.rotation.z);
  const highSide = Math.max(0, sign * bank);
  upper.rotation.z -= sign * Math.min(highSide, Math.max(0, restRoll + sign * upper.rotation.z));
  upper.rotation.x -= Math.max(0, lean - .22) * .82 + highSide * Math.max(0, upper.rotation.x);
}
