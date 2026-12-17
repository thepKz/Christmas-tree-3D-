// STUB (lane I replaces): sound module. Listens to bus events; owns music, SFX and ambience.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';

export async function createSound(_ctx: Ctx): Promise<SceneModule> {
  return { name: 'sound', object: new THREE.Group() };
}
