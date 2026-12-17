// STUB (lane E replaces): static snow points.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';

export async function createParticles(_ctx: Ctx): Promise<SceneModule> {
  const n = 1500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i += 3) { pos[i] = (Math.random() - 0.5) * 24; pos[i + 1] = Math.random() * 10; pos[i + 2] = (Math.random() - 0.5) * 24; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.03, color: '#ffffff' }));
  return { name: 'particles', object: pts };
}
