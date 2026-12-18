import { streetView } from '../render/mobileTier.ts';
import { plaza, mounts } from '../render/plaza.ts';
import * as THREE from 'three';
import { loadGLB } from '../core/gltf';
import type { Ctx } from '../types';
import { Batch, finish } from './batch';
import { craft } from './craft';
import { walls, type Site } from './layout';
import { facade, type Paints } from './materials';

export type Anchors = Map<string, THREE.Vector3>;

function existingCabin(scene: THREE.Scene) {
  for (const group of scene.children) {
    const snow = group.children.find(node => node instanceof THREE.Mesh && node.material.name === 'Windblown powder');
    const location = snow instanceof THREE.Mesh ? snow.material.uniforms?.lodge?.value : undefined;
    if (!(location instanceof THREE.Vector2)) continue;
    const cabin = group.children.find(node => node.position.x === location.x && node.position.z === location.y);
    if (cabin) return cabin;
  }
  return scene.children.flatMap(group=>group.children).find(node=>Math.hypot(node.position.x+58,node.position.z)<1);
}

export function placeCabin(cabin: THREE.Object3D, site: Site) {
  const position = cabin.position.clone(), angle = cabin.rotation.y;
  const plume = cabin.parent?.children.find(node => node instanceof THREE.Mesh && node.material.name === 'Woodsmoke');
  const chimney = plume?.position.clone();
  cabin.position.copy(site.center);
  cabin.rotation.y = site.yaw;
  if (plume) plume.position.sub(position).applyAxisAngle(new THREE.Vector3(0,1,0),site.yaw-angle).add(site.center);
  return () => {
    cabin.position.copy(position);
    cabin.rotation.y = angle;
    if (chimney) plume!.position.copy(chimney);
  };
}

export async function library(ctx: Ctx, preview = false) {
  const roots = new Map<string, THREE.Object3D>();
  const west = existingCabin(ctx.scene);
  const pack = preview && plaza(ctx);
  if (pack) {
    for (const kind of Object.keys(pack.mounts)) roots.set(kind, new THREE.Group());
    return { roots, west };
  }
  const names = ['houses', 'church', 'market', 'plaza'];
  if (!west) names.push('cabin');
  await Promise.all(names.map(async name => {
    const url = `${ctx.base}models/${name === 'cabin' ? '' : 'village/'}${name}.glb`;
    const model = await loadGLB(url, plaza(ctx) ? 120000 : 8500);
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
  return { geometry, material: facade(maps, false, surface, glass), anchors, surface, glass };
}

export function square(group: THREE.Group, maps: Paints, root?: THREE.Object3D, points: THREE.Vector3[] = []) {
  const plaza = root && unpack(root, maps, true);
  const parapets = walls(plaza ? [...plaza.anchors.values()] : points);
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

function distantHouse(source: THREE.BufferGeometry) {
  const proxy = new THREE.BufferGeometry();
  for (const [name,attribute] of Object.entries(source.attributes)) proxy.setAttribute(name,attribute);
  const {position,paint} = source.attributes;
  const origin = new THREE.Vector3(), side = new THREE.Vector3(), edge = new THREE.Vector3();
  const indices = source.index!.array, kept: number[] = [];
  for (let index=0; index<indices.length; index+=3) {
    const first = indices[index], second = indices[index+1], third = indices[index+2];
    origin.fromBufferAttribute(position,first);
    side.fromBufferAttribute(position,second).sub(origin);
    edge.fromBufferAttribute(position,third).sub(origin);
    const longTrim = Math.max(side.lengthSq(),edge.lengthSq(),side.distanceToSquared(edge)) >= .74**2;
    const minArea = longTrim ? .035 : .16;
    if (paint.getW(first) === finish.glass || side.cross(edge).lengthSq() >= minArea**2) kept.push(first,second,third);
  }
  return proxy.setIndex(kept);
}

export function buildings(ctx: Ctx, group: THREE.Group, sites: Site[], maps: Paints, assets: Awaited<ReturnType<typeof library>>) {
  const { tier } = ctx.quality;
  const pack = plaza(ctx);
  const anchors = new Map<string, Anchors>();
  const batches = new Map<THREE.InstancedMesh,Site[]>();
  const close = facade(maps), distant = facade(maps,true);
  const kinds = new Set(sites.map(site => site.kind));
  const entries: {site: Site; full: THREE.InstancedMesh; proxy: THREE.InstancedMesh; reach: number; distance: number; bounds: THREE.Sphere}[] = [];
  for (const kind of kinds) {
    if (kind === 'cabin' && assets.west) continue;
    const copies = sites.filter(site => site.kind === kind);
    const model = assets.roots.get(kind);
    const detailed = model && unpack(model,maps);
    if (detailed) anchors.set(kind,detailed.anchors);
    else if (pack) anchors.set(kind, mounts(pack, kind));
    const batch = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, suffix: string) => {
      const mesh = new THREE.InstancedMesh(geometry,material,copies.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name = `${kind}/${suffix}`;
      mesh.count = 0;
      group.add(mesh);
      batches.set(mesh,[]);
      return mesh;
    };
    const full = detailed ? batch(detailed.geometry,detailed.material,'glb') : batch(craft(copies[0],false),close,'craft');
    const home = kind.startsWith('house') || kind === 'cabin';
    const proxy = detailed && kind.startsWith('house')
      ? batch(distantHouse(detailed.geometry),tier === 0 ? detailed.material : facade(maps,true,detailed.surface,detailed.glass),'glb-lod')
      : home || (detailed && ['lamp_post','bench','church','fence'].includes(kind))
      ? batch(craft(copies[0],true),home ? distant : close,'lod') : full;
    const houseReach = tier === 1 && detailed && kind.startsWith('house') ? 40 : 44.6;
    const reach = home ? houseReach : kind === 'church' ? 46 : [15,24,36][tier];
    for (const site of copies) {
      const center = site.center.clone();
      center.y += site.height/2;
      const bounds = new THREE.Sphere(center,Math.hypot(site.width,site.depth,site.height)/2+1.5);
      entries.push({site,full,proxy,reach,bounds,distance:0});
    }
  }
  const cutoff = [45,58,68][tier];
  let lastBudget = -1, lastCompact = false;
  const last = new THREE.Vector3(Infinity,0,0);
  const projection = new THREE.Matrix4(), previous = new THREE.Matrix4();
  const frustum = new THREE.Frustum(), orientation = new THREE.Quaternion();
  function refresh(available: number, camera = ctx.camera) {
    const eye = camera.position;
    const compact = streetView(ctx,camera);
    if (lastBudget===available && lastCompact===compact && last.distanceToSquared(eye)<.16 &&
        Math.abs(camera.quaternion.dot(orientation))>.99995 && previous.equals(camera.projectionMatrix)) return;
    lastCompact = compact;
    lastBudget = available;
    last.copy(eye);
    orientation.copy(camera.quaternion);
    previous.copy(camera.projectionMatrix);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(previous,camera.matrixWorldInverse));
    for (const mesh of batches.keys()) mesh.count = 0;
    for (const entry of entries) {
      entry.distance = frustum.intersectsSphere(entry.bounds) ? eye.distanceTo(entry.site.center) : Infinity;
    }
    for (let index=1;index<entries.length;index++) {
      const entry = entries[index];
      let slot = index;
      while (slot>0 && entries[slot-1].distance>entry.distance) {
        entries[slot] = entries[slot-1];
        slot--;
      }
      entries[slot] = entry;
    }
    for (const entry of entries) {
      if (entry.distance >= cutoff) break;
      const cost = triangles(entry.proxy);
      if (cost > available) entry.distance = Infinity;
      else available -= cost;
    }
    for (const { site, distance, full, proxy, reach } of entries) {
      if (distance >= cutoff) continue;
      const cost = triangles(full) - triangles(proxy);
      const range = !compact ? reach : site.kind === 'church' ? 23 : site.kind.startsWith('house') ? 15 : 11;
      const mesh = distance < range && cost <= available ? full : proxy;
      if (mesh === full) available -= cost;
      const previousSites = batches.get(mesh)!;
      const slot = mesh.count++;
      if (previousSites[slot] === site) continue;
      previousSites[slot] = site;
      mesh.setMatrixAt(slot,site.matrix);
      mesh.boundingSphere = null;
    }
    for (const [mesh,placed] of batches) {
      mesh.visible = mesh.count > 0;
      const changed = mesh.boundingSphere === null;
      if (mesh.visible && (changed || mesh.count !== placed.length)) {
        if (changed) mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
      placed.length = mesh.count;
    }
  }
  return { anchors, refresh };
}
