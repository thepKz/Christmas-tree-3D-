// STUB (lane B replaces): simple gold baubles on ornamentSlots + star placeholder.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { ornamentSlots, STAR_Y } from '../tree/profile';

export async function createOrnaments(ctx: Ctx): Promise<SceneModule> {
  const g = new THREE.Group();
  const slots = ornamentSlots(40);
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshStandardMaterial({ color: '#EBC783', metalness: 1, roughness: 0.2 }), slots.length);
  const m = new THREE.Matrix4();
  slots.forEach((s, i) => mesh.setMatrixAt(i, m.makeTranslation(s.position.x, s.position.y - 0.06, s.position.z)));
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffcc66', emissiveIntensity: 3 }));
  star.position.y = STAR_Y;
  g.add(mesh, star);
  ctx.interactive.push(mesh);
  return { name: 'ornaments', object: g };
}
