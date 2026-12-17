// STUB (lane O replaces): private room link + two-player presence.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
export async function createNet(_ctx: Ctx): Promise<SceneModule> { return { name: 'net', object: new THREE.Group() }; }
