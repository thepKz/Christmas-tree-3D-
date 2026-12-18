import type { Object3D } from 'three';
import type { VrmRig } from './index';

export const vrmRigs = new WeakMap<Object3D, VrmRig>();
