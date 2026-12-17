// STUB (lane F replaces): plain photo planes at memorySlots.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { memorySlots } from '../tree/profile';

export async function createMemories(ctx: Ctx): Promise<SceneModule> {
  const g = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const items = ctx.config.memories;
  memorySlots(items.length).forEach((s, i) => {
    const item = items[i];
    const tex = loader.load(`${ctx.base}gift/${item.type === 'video' ? item.poster : item.src}`);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: tex }));
    plane.position.copy(s.position).addScaledVector(s.normal, 0.05);
    plane.lookAt(plane.position.clone().add(s.normal));
    g.add(plane);
  });
  return { name: 'memories', object: g };
}
