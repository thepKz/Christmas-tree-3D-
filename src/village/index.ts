import { plaza, mounts, afterOpening } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { buildings, library, placeCabin, square, triangles } from './architecture';
import { baubles, complete } from './baubles';
import { doors } from './doors';
import { festival } from './festival';
import { footprints, landscape } from './landscape';
import { layout, register } from './layout';
import { marketLights } from './marketLights';
import { paints } from './materials';
import { night } from './night';
import { people, villagers } from './people';

export interface VillageSoundAnchor {
  readonly name: 'bonfire' | 'carolers' | 'rink' | 'cat' | 'sledge' | 'chimney';
  readonly position: Readonly<Pick<THREE.Vector3,'x'|'y'|'z'>>;
}
const sources = new WeakMap<THREE.Scene,readonly VillageSoundAnchor[]>();
const silent: readonly VillageSoundAnchor[] = [];

export function villageSoundAnchors(scene: THREE.Scene) {
  return sources.get(scene) ?? silent;
}

export async function createVillage(ctx: Ctx): Promise<SceneModule> {
  const { tier } = ctx.quality;
  const pack = plaza(ctx);
  const [maps, assets, shapes] = await Promise.all([
    paints(ctx), library(ctx, !!pack), pack ? new Map<string,THREE.BufferGeometry>() : villagers(ctx),
  ]);
  const group = new THREE.Group();
  group.name = 'village';
  const sites = layout(tier);
  const walls = square(group,maps,assets.roots.get('plaza'),pack ? [...mounts(pack, 'plaza').values()] : []);
  let architecture = buildings(ctx,group,sites,maps,assets);
  const preview = pack && group.children.slice();
  if (preview) group.userData.preview = true;
  let crowd = people(ctx,maps,sites,shapes);
  const game = baubles(ctx);
  const market = marketLights(ctx,maps,game.state);
  const details = tier>0 ? night(ctx,maps,sites,assets.roots,crowd.meshes.length>0) : undefined;
  let available = [114000,198000,448000][tier];
  function refresh(camera = ctx.camera) {
    const figures = crowd.update(camera,ctx.uniforms.uTime.value-game.state.finished);
    details?.update(camera);
    const props = details?.mesh.visible ? triangles(details.mesh) : 0;
    architecture.refresh(available-figures-props-market.update(camera),camera);
  }
  const entrances = doors(ctx,group,sites,assets.roots,maps,refresh);
  const ground = landscape(tier,sites,maps);
  const trails = footprints(ctx,ground.geometry);
  const lights = festival(tier,assets.west ? sites.filter(site=>site.kind!=='cabin') : sites,architecture.anchors,maps);
  group.add(ground,trails.tracks,...lights.meshes);
  const anchors: VillageSoundAnchor[] = [];
  if (lights.bonfire) anchors.push({name:'bonfire',position:lights.bonfire});
  if (crowd.choir) anchors.push({name:'carolers',position:crowd.choir});
  if (crowd.skate) anchors.push({name:'rink',position:crowd.skate});
  if (details?.cat) anchors.push({name:'cat',position:details.cat});
  if (details?.sled) anchors.push({name:'sledge',position:details.sled});
  if (lights.firstChimney) anchors.push({name:'chimney',position:lights.firstChimney});
  group.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const count = child instanceof THREE.InstancedMesh ? child.count : 1;
    available -= triangles(child)*(child===trails.tracks ? trails.tracks.instanceMatrix.count : count);
  });
  if (details) group.add(details.mesh);
  group.add(market.mesh);
  for (const mesh of crowd.meshes) group.add(mesh);
  refresh();
  const unregister = register(ctx.world,sites,walls,assets.roots);
  const restoreCabin = assets.west && placeCabin(assets.west,sites.find(site=>site.kind==='cabin')!);
  sources.set(ctx.scene,anchors);
  let disposed = false;
  if (preview) afterOpening(ctx, async () => {
    if (disposed) return;
    const [models, cast] = await Promise.all([library(ctx), villagers(ctx)]);
    if (disposed) return;
    for (const node of preview) {
      if (!(node instanceof THREE.Mesh)) continue;
      available += triangles(node) * (node instanceof THREE.InstancedMesh ? 0 : 1);
      node.removeFromParent();
      if (node instanceof THREE.InstancedMesh) node.dispose();
      node.geometry.dispose();
      node.material.dispose();
    }
    const start = group.children.length;
    square(group,maps,models.roots.get('plaza'),walls);
    for (const node of group.children.slice(start)) if (node instanceof THREE.Mesh) available -= triangles(node);
    architecture = buildings(ctx,group,sites,maps,models);
    crowd = people(ctx,maps,sites,cast);
    if (crowd.choir) anchors.push({name:'carolers',position:crowd.choir});
    if (crowd.skate) anchors.push({name:'rink',position:crowd.skate});
    for (const mesh of crowd.meshes) group.add(mesh);
    delete group.userData.preview;
    ctx.bus.dispatchEvent(new Event('plaza:detail'));
    refresh();
  });
  return {
    name: 'village', object: group,
    update(dt) {
      const inside = entrances.update(dt);
      game.update(inside);
      ground.material.uniforms.parcels.value = game.state.hung===complete ? 1+Number(game.state.paired) : 0;
      trails.update(inside);
      if (inside) return;
      refresh();
    },
    dispose() {
      disposed = true;
      if (sources.get(ctx.scene) === anchors) sources.delete(ctx.scene);
      crowd.dispose();
      game.dispose();
      trails.dispose();
      details?.dispose();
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
