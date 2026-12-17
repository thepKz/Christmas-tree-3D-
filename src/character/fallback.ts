import * as THREE from 'three';
import type { Tier } from '../types';
import { skeleton, type Character, type Rig } from './rig';
import { design } from './design';
import type { fabrics } from './toon';

export function fallback(tier: Tier, character: Character, fabric: ReturnType<typeof fabrics>): Rig {
  const female = character === 'her';
  const bones = skeleton(female);
  const geometry = design(tier, bones, female);
  const material = fabric.material(character);
  const breath = fabric.breath(character);
  bones.head.add(breath);
  bones.hips.updateMatrixWorld();
  const skin = new THREE.Skeleton(Object.values(bones));
  const root = new THREE.Group();
  root.add(bones.hips);
  for (const pass of [material.fill,material.outline]) {
    if (!pass) continue;
    const mesh = new THREE.SkinnedMesh(geometry, pass);
    mesh.bind(skin, new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.89,0),1.22);
    root.add(mesh);
  }
  root.scale.setScalar(female ? .975 : 1.055);
  return { root, bones, cloth:bones, expression:material.expression,
    update() { material.update(bones.head); },
    dispose() { geometry.dispose(); skin.dispose(); material.dispose(); breath.material.dispose(); },
  };
}
