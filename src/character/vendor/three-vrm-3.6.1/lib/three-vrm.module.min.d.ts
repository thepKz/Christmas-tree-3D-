import type { Object3D, Group } from 'three';
import type { GLTFParser } from 'three/addons/loaders/GLTFLoader.js';

export interface Avatar {
  scene: Group;
  humanoid: { getNormalizedBoneNode(name: string): Object3D | null; getRawBoneNode(name: string): Object3D | null };
  meta: { metaVersion: string };
  update(dt: number): void;
}
export class VRMLoaderPlugin {
  constructor(parser: GLTFParser);
  name: string;
}
export const VRMUtils: { rotateVRM0(avatar: Avatar): void; deepDispose(scene: Object3D): void };
