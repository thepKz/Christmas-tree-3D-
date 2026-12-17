import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { foldedSprig, needles } from './foliage';
import { grow } from './growth';
import { firMaterial } from './shading';

export async function createTree(ctx: Ctx): Promise<SceneModule> {
  const tier = ctx.quality.tier;
  const loader = new THREE.TextureLoader().setPath(`${ctx.base}textures/tree/`);
  const maps = ['bark.webp', 'bark-n.webp', 'fir.webp'].map(file => loader.loadAsync(file));
  const { wood, snow, sprays, shoots, tufts } = grow(tier, ctx.config.memories.length);
  const [bark, normal, atlas] = await Promise.all(maps);
  bark.colorSpace = atlas.colorSpace = THREE.SRGBColorSpace;
  bark.wrapS = bark.wrapT = normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  atlas.anisotropy = [1, 2, 4][tier];
  const timber = firMaterial(ctx, { map: bark, normalMap: normal, normalScale: new THREE.Vector2(0.73, 0.73) });
  const powder = firMaterial(ctx, { color: '#e3eefb', roughness: 0.96 });
  powder.defines = { ...powder.defines, FIR_SNOW: 1 };
  const leaves = firMaterial(ctx, { map: atlas, side: THREE.DoubleSide, alphaTest: 0.4 });
  const tips = firMaterial(ctx, { side: THREE.DoubleSide });
  leaves.defines = { ...leaves.defines, FIR_NEEDLES: 1 };
  tips.defines = { ...tips.defines, FIR_NEEDLES: 1 };
  const meshes = [
    new THREE.Mesh(wood.geometry(), timber),
    new THREE.Mesh(snow.geometry(), powder),
    tufts.mesh(needles(tier), tips),
    sprays.mesh(foldedSprig(tier, false), leaves),
    shoots.mesh(foldedSprig(tier, true), leaves),
  ];
  const tree = new THREE.Group();
  tree.add(...meshes);
  return {
    name: 'tree', object: tree,
    dispose() {
      for (const mesh of meshes) {
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        mesh.geometry.dispose();
      }
      for (const material of [timber, powder, leaves, tips]) material.dispose();
      for (const texture of [bark, normal, atlas]) texture.dispose();
    },
  };
}
