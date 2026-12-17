import * as THREE from 'three';

export type Character = 'her' | 'him';
export type Motion = 'idle' | 'walk' | 'run' | 'start' | 'air' | 'land' | 'turn' | 'wave' | 'hug';
export type ClipSlots = Partial<Record<Motion, THREE.AnimationClip>>;
export type Point = [number, number, number];
export const sides = ['left', 'right'] as const;
export const joints = ['hips', 'spine', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand',
  'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot',
  'rightUpperLeg', 'rightLowerLeg', 'rightFoot'] as const;
type Joint = typeof joints[number];
export type Bones = Record<Joint, THREE.Object3D>;
type FabricBone = 'scarf' | 'fringe' | 'locks' | 'tips' | 'hem' | 'front' | 'back' | 'leftCurl' | 'rightCurl';
export type Bone = Joint | FabricBone;

export interface Rig {
  root: THREE.Object3D;
  bones: Bones;
  cloth?: Record<FabricBone, THREE.Bone>;
  expression?: THREE.Vector4;
  parting?: { value: number };
  baked?: Record<Motion | 'turnRight' | 'cold', THREE.AnimationClip>;
  update(dt: number): void;
  dispose(): void;
}

export function skeleton(female: boolean) {
  const bones = {} as Record<Bone, THREE.Bone>;
  function place(name: Bone, parent: Bone | null, ...point: Point) {
    const joint = bones[name] = new THREE.Bone();
    joint.name = name;
    joint.position.set(...point);
    if (parent) {
      joint.position.sub(bones[parent].getWorldPosition(new THREE.Vector3()));
      bones[parent].add(joint);
    }
  }
  place('hips', null, 0, .826, 0);
  place('spine', 'hips', 0, .973, 0);
  place('head', 'spine', 0, 1.32, 0);
  place('locks', 'head', 0, 1.46, -.09);
  place('tips', 'locks', 0, 1.26, -.16);
  place('scarf', 'spine', 0, 1.265, -.138);
  place('fringe', 'scarf', 0, 1.013, -.205);
  place('hem', 'hips', 0, .913, 0);
  place('front', 'hem', 0, .826, 0);
  place('back', 'hem', 0, .826, 0);
  for (const side of sides) {
    const sign = side === 'left' ? 1 : -1;
    const shoulder = sign * (female ? .177 : .205);
    place(`${side}Curl`, 'head', sign*.126, 1.519, .078);
    place(`${side}UpperArm`, 'spine', shoulder, 1.195, 0);
    place(`${side}LowerArm`, `${side}UpperArm`, shoulder, .933, 0);
    place(`${side}Hand`, `${side}LowerArm`, shoulder, .712, 0);
    place(`${side}UpperLeg`, 'hips', sign * .088, .826, 0);
    place(`${side}LowerLeg`, `${side}UpperLeg`, sign * .088, .448, .013);
    place(`${side}Foot`, `${side}LowerLeg`, sign * .088, .075, 0);
  }
  return bones;
}
