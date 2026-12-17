// STUB (lane D replaces): night sky color + PMREM room env + flat snow ground.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Ctx, SceneModule } from '../types';

export async function createEnvironment(ctx: Ctx): Promise<SceneModule> {
  const group = new THREE.Group();
  ctx.scene.background = new THREE.Color('#0B1930');
  const pmrem = new THREE.PMREMGenerator(ctx.renderer);
  ctx.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  ctx.scene.environment = ctx.envMap;
  ctx.scene.environmentIntensity = 0.35;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: '#c9d6ea', roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground, new THREE.HemisphereLight('#6d86c9', '#1a2236', 0.6));
  const moon = new THREE.DirectionalLight('#b9c8ff', 0.8); moon.position.set(-6, 10, 4);
  group.add(moon);
  return { name: 'environment', object: group };
}
