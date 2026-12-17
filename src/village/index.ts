import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { buildings, library, placeCabin, square, triangles } from './architecture';
import { doors } from './doors';
import { festival } from './festival';
import { footprints, landscape } from './landscape';
import { layout, register } from './layout';
import { paints } from './materials';
import { people, villagers } from './people';

export async function createVillage(ctx: Ctx): Promise<SceneModule> {
  const { tier } = ctx.quality;
  const [maps, assets, shapes] = await Promise.all([paints(ctx),library(ctx),villagers(ctx)]);
  const group = new THREE.Group();
  group.name = 'village';
  const sites = layout(tier);
  const walls = square(group,maps,assets.roots.get('plaza'));
  const architecture = buildings(ctx,group,sites,maps,assets);
  const crowd = people(ctx,maps,sites,shapes);
  let available = [114000,198000,448000][tier];
  function refresh(camera = ctx.camera) {
    architecture.refresh(available-crowd.update(camera),camera);
  }
  const entrances = doors(ctx,group,sites,assets.roots,maps,refresh);
  group.add(landscape(tier,sites,maps),footprints(tier),
    ...festival(tier,assets.west ? sites.filter(site=>site.kind!=='cabin') : sites,architecture.anchors,maps));
  group.traverse(child => {
    if (child instanceof THREE.Mesh) available -= triangles(child) * (child instanceof THREE.InstancedMesh ? child.count : 1);
  });
  for (const mesh of crowd.meshes) group.add(mesh);
  refresh();
  const unregister = register(ctx.world,sites,walls,assets.roots);
  const restoreCabin = assets.west && placeCabin(assets.west,sites.find(site=>site.kind==='cabin')!);
  return {
    name: 'village', object: group,
    update(dt) {
      if (entrances.update(dt)) return;
      refresh();
    },
    dispose() {
      entrances.dispose();
      restoreCabin?.();
      unregister();
      group.removeFromParent();
      const textures = new Set<THREE.Texture>();
      const materials = new Set<THREE.Material>();
      const geometries = new Set<THREE.BufferGeometry>();
      group.traverse(child => {
        if (!(child instanceof THREE.Mesh)) return;
        if (child instanceof THREE.InstancedMesh) child.dispose();
        geometries.add(child.geometry);
        materials.add(child.material);
      });
      for (const material of materials) {
        if (material instanceof THREE.ShaderMaterial) {
          for (const {value} of Object.values(material.uniforms)) if (value instanceof THREE.Texture) textures.add(value);
        }
        material.dispose();
      }
      for (const texture of textures) texture.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
