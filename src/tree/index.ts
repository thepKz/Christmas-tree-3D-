// STUB (lane A replaces): stacked cones following profile.ts.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { TREE_HEIGHT, TRUNK_HEIGHT, radiusAt } from './profile';

export async function createTree(_ctx: Ctx): Promise<SceneModule> {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) { const y = TRUNK_HEIGHT + (i / 40) * (TREE_HEIGHT - TRUNK_HEIGHT); pts.push(new THREE.Vector2(radiusAt(y) * 0.96, y)); }
  const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshStandardMaterial({ color: '#123D32', roughness: 0.8, side: THREE.DoubleSide }));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, TRUNK_HEIGHT + 0.2), new THREE.MeshStandardMaterial({ color: '#4a3020' }));
  trunk.position.y = TRUNK_HEIGHT / 2;
  g.add(cone, trunk);
  return { name: 'tree', object: g };
}
