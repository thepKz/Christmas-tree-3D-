// STUB (lane C replaces): instanced emissive bulbs along garlandPoint, revealed by uReveal.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { garlandPoint } from '../tree/profile';

export async function createLights(ctx: Ctx): Promise<SceneModule> {
  const N = 300;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(4) });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), mat, N);
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  for (let i = 0; i < N; i++) { garlandPoint(i / N, p); mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)); }
  return { name: 'lights', object: mesh, update: () => { mesh.visible = ctx.uniforms.uReveal.value > 0.01; } };
}
