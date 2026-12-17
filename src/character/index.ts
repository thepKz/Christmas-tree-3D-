// STUB (lane K replaces): playable characters.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
export async function createCharacter(_ctx: Ctx): Promise<SceneModule> { return { name: 'character', object: new THREE.Group() }; }
