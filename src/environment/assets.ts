import * as THREE from 'three';
import type { Ctx } from '../types';

const loader = new THREE.TextureLoader();

export async function texture(ctx: Ctx, name: string, color = true, repeat = false) {
  const map = await loader.loadAsync(`${ctx.base}textures/env/${name}.webp`);
  map.name = name;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export async function landscape(ctx: Ctx) {
  const variant = ctx.quality.tier === 2 ? '-hd' : '';
  const [moon, dust, ridge, wind, snow, treads, spruce, ice, afterglow] = await Promise.all([
    texture(ctx, 'moon', false), texture(ctx, `dust${variant}`), texture(ctx, `ridge${variant}`),
    texture(ctx, 'wind', false, true), texture(ctx, 'snow-nrg', false, true), texture(ctx, 'treads', false),
    texture(ctx, 'spruce'), texture(ctx, 'ice', false), texture(ctx, 'afterglow'),
  ]);
  ridge.wrapS = spruce.wrapS = treads.wrapT = THREE.RepeatWrapping;
  snow.anisotropy = ice.anisotropy = treads.anisotropy = [1, 2, 4][ctx.quality.tier];
  return { moon, dust, ridge, wind, snow, treads, spruce, ice, afterglow };
}

export type Landscape = Awaited<ReturnType<typeof landscape>>;

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function disposeWorld(root: THREE.Object3D, textures: Set<THREE.Texture>) {
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  root.traverse(child => {
    if (child instanceof THREE.InstancedMesh) child.dispose();
    if (!(child instanceof THREE.Mesh || child instanceof THREE.Points)) return;
    geometries.add(child.geometry);
    for (const material of [child.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    for (const entry of Object.values(material)) {
      if (entry instanceof THREE.Texture && !entry.isRenderTargetTexture) textures.add(entry);
    }
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const map of textures) {
    map.dispose();
    if (typeof ImageBitmap !== 'undefined' && map.image instanceof ImageBitmap) map.image.close();
  }
}
