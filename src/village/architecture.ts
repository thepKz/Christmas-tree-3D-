import * as THREE from 'three';
import { loadGLB } from '../core/gltf';
import type { Ctx } from '../types';
import { Batch, finish } from './batch';
import { craft } from './craft';
import { walls, type Site } from './layout';
import { facade, type Paints } from './materials';

export type Anchors = Map<string, THREE.Vector3>;

export async function library(ctx: Ctx) {
  const roots = new Map<string, THREE.Object3D>();
  const west = ctx.scene.children.some(group => group.children.some(child => child.position.distanceToSquared(new THREE.Vector3(-58,0,0)) < 4));
  const names = ['houses', 'church', 'market', 'plaza'];
  if (!west) names.push('cabin');
  await Promise.all(names.map(async name => {
    const url = `${ctx.base}models/${name === 'cabin' ? '' : 'village/'}${name}.glb`;
    const model = await Promise.race([loadGLB(url, 8500), new Promise<null>(resolve => setTimeout(() => resolve(null), 9200))]);
    if (!model) return;
    model.scene.updateMatrixWorld(true);
    if (name === 'cabin') roots.set(name, model.scene);
    else for (const child of model.scene.children) roots.set(child.name, child);
  }));
  return { roots, west };
}

function unpack(root: THREE.Object3D, maps: Paints, plaza = false) {
  const batch = new Batch(), anchors: Anchors = new Map();
  let surface: THREE.MeshStandardMaterial | undefined, glass: THREE.Texture | undefined;
  root.traverse(child => {
    if (/^(smoke|steam|lights|wall)_/.test(child.name)) {
      const anchor = child.getWorldPosition(new THREE.Vector3());
      if (plaza) anchor.y = /_(0|8)$/.test(child.name) ? 1.13 : anchor.y-.032;
      anchors.set(child.name, anchor);
    }
    if (!(child instanceof THREE.Mesh) || !child.geometry.attributes.normal) return;
    const material = child.material as THREE.MeshStandardMaterial;
    if (plaza && material.name === 'paving') return;
    if (material.name === 'window_emissive') {
      glass = material.emissiveMap ?? material.map ?? undefined;
      batch.append(child.geometry, child.matrixWorld, glass ? 0xffffff : 0xffc77f, glass ? finish.glass : finish.glow);
    } else {
      surface = material;
      batch.append(child.geometry, child.matrixWorld, material.color, material.map ? finish.atlas : finish.plain);
    }
  });
  const geometry = batch.build();
  if (!geometry.index?.count) return null;
  if (plaza) geometry.translate(0, -.032, 0);
  return { geometry, material: facade(maps, false, surface, glass), anchors };
}

export function square(group: THREE.Group, maps: Paints, root?: THREE.Object3D) {
  const plaza = root && unpack(root, maps, true);
  const parapets = walls(plaza ? [...plaza.anchors.values()] : []);
  if (plaza) group.add(new THREE.Mesh(plaza.geometry, plaza.material));
  else {
    const batch = new Batch();
    for (const point of parapets) {
      batch.frame.makeRotationY(Math.atan2(point.x, point.z)).setPosition(point.x, 0, point.z);
      batch.box(0,.31,0,.748,.658,.51,0xc7bab0,finish.stone);
      batch.box(0,.646,0,.759,.083,.6,0x42556c);
      batch.box(0,.719,0,.761,.11,.64,0xedf6ff,finish.snow);
    }
    group.add(new THREE.Mesh(batch.build(),facade(maps)));
  }
  return parapets;
}

export function triangles(mesh: THREE.Mesh) {
  return (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
}

export function buildings(ctx: Ctx, group: THREE.Group, sites: Site[], maps: Paints, assets: Awaited<ReturnType<typeof library>>) {
  const { tier } = ctx.quality;
  const anchors = new Map<string, Anchors>();
  const batches: THREE.InstancedMesh[] = [];
  const close = facade(maps), distant = facade(maps,true);
  const kinds = new Set(sites.map(site => site.kind));
  const entries: {site: Site; full: THREE.InstancedMesh; proxy: THREE.InstancedMesh; reach: number; distance: number}[] = [];
  for (const kind of kinds) {
    if (kind === 'cabin' && assets.west) continue;
    const copies = sites.filter(site => site.kind === kind);
    const model = assets.roots.get(kind);
    const detailed = model && unpack(model,maps);
    if (detailed) anchors.set(kind,detailed.anchors);
    const batch = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, suffix: string) => {
      const mesh = new THREE.InstancedMesh(geometry,material,copies.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = `${kind}/${suffix}`;
      mesh.count = 0;
      group.add(mesh);
      batches.push(mesh);
      return mesh;
    };
    const full = detailed ? batch(detailed.geometry,detailed.material,'glb') : batch(craft(copies[0],false),close,'craft');
    const home = kind.startsWith('house') || kind === 'cabin';
    const proxy = home || (detailed && ['lamp_post','bench','church','fence'].includes(kind))
      ? batch(craft(copies[0],true),home ? distant : close,'lod') : full;
    const reach = home ? [25,34,44.6][tier] : kind === 'church' ? 46 : [15,24,36][tier];
    for (const site of copies) entries.push({site, full, proxy, reach, distance: 0});
  }
  const last = new THREE.Vector3(Infinity,0,0);
  function refresh(available: number) {
    const eye = ctx.camera.position;
    if (last.distanceToSquared(eye) < .16) return;
    last.copy(eye);
    for (const mesh of batches) mesh.count = 0;
    for (const entry of entries) {
      entry.distance = eye.distanceTo(entry.site.center);
      if (entry.distance < 68) available -= triangles(entry.proxy);
    }
    entries.sort((first,second) => first.distance - second.distance);
    for (const { site, distance, full, proxy, reach } of entries) {
      if (distance >= 68) continue;
      const cost = triangles(full) - triangles(proxy);
      const mesh = distance < reach && cost <= available ? full : proxy;
      if (mesh === full) available -= cost;
      mesh.setMatrixAt(mesh.count++,site.matrix);
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    }
  }
  return { anchors, refresh };
}
