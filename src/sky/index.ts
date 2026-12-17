// STUB (lane N replaces): sky events (lanterns, fireworks, sleigh, shooting stars).
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
export async function createSky(_ctx: Ctx): Promise<SceneModule> { return { name: 'sky', object: new THREE.Group() }; }
