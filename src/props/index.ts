// STUB (lane J replaces): Christmas props and rare events around the clearing.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';

export async function createProps(_ctx: Ctx): Promise<SceneModule> {
  return { name: 'props', object: new THREE.Group() };
}
