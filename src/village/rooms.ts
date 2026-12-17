import * as THREE from 'three';
import { loadGLB } from '../core/gltf';
import { World } from '../core/world';
import type { Ctx } from '../types';
import type { Door } from './doors';
import type { Paints } from './materials';
import { contactShadows, fireplace, photographs, windowView } from './roomLight';
import { cottage } from './cottage';

export type Room = Awaited<ReturnType<typeof loadRoom>>;

function release(root: THREE.Object3D, maps: Paints) {
  const shared = new Set(Object.values(maps).map(uniform => uniform.value));
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    node.geometry.dispose();
    for (const material of [node.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture && !shared.has(value) && !value.isRenderTargetTexture) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
}

function prepare(model: THREE.Object3D, door: Door) {
  const root = new THREE.Group();
  root.name = door.house.replace('house','interior');
  root.position.copy(door.site.center);
  root.rotation.y = Math.round(door.site.yaw / (Math.PI/2)) * Math.PI/2;
  root.add(model);
  root.updateMatrixWorld(true);
  const world = new World();
  const bounds = new THREE.Box3();
  const photos: THREE.Object3D[] = [], fires: THREE.Object3D[] = [];
  const spawn = model.getObjectByName('spawn_in')?.getWorldPosition(new THREE.Vector3());
  const exit = model.getObjectByName('exit_door')?.getWorldPosition(new THREE.Vector3());
  if (!spawn || !exit || !Number.isFinite(spawn.distanceToSquared(exit))) return;
  model.traverse(node => {
    if (node.name.startsWith('photo_')) photos.push(node);
    if (node.name.startsWith('fire_')) fires.push(node);
    if (node.name.startsWith('col_')) {
      node.visible = false;
      const box = new THREE.Box3().setFromObject(node,true);
      if (box.isEmpty() || !Number.isFinite(box.min.lengthSq()+box.max.lengthSq())) return;
      if (node.name === 'col_tree' || node.name === 'col_cocoa') {
        const centre = box.getCenter(new THREE.Vector3());
        const half = node.name === 'col_tree' ? .67 : .46;
        box.min.x = centre.x-half;
        box.max.x = centre.x+half;
        box.min.z = centre.z-half;
        box.max.z = centre.z+half;
      }
      const {min,max} = box;
      max.y = Math.max(max.y,spawn.y+1.04);
      world.addBox(min.x,min.z,max.x,max.z,max.y,node.name);
      bounds.union(box);
      return;
    }
    if (!(node instanceof THREE.Mesh)) return;
    for (const material of [node.material].flat()) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      if (material.name === 'lamp_emissive') material.emissiveIntensity = 2.35;
      if (material.name === 'ember_emissive') material.emissiveIntensity = 3.1;
      if (material.name.endsWith('_emissive') && material.emissive.getHex() === 0) {
        material.emissive.set(0xffc682);
        material.emissiveIntensity = 2.3;
      }
      if (material.userData.lightmap && material.emissiveMap && node.geometry.getAttribute('uv1')) {
        material.emissiveMap.channel = 1;
      }
    }
  });
  const resolved = world.resolve(spawn.x,spawn.z,spawn.y,.276);
  bounds.min.y = spawn.y-.35;
  bounds.max.y = spawn.y+3;
  if (world.colliders.length < 4 || !bounds.containsPoint(spawn) || !bounds.clone().expandByScalar(.35).containsPoint(exit)
    || Math.hypot(resolved.x-spawn.x,resolved.z-spawn.z) > .01) return;
  return {root,model,door,spawn,exit,photos,fires,colliders:world.colliders,
    contains(point: THREE.Vector3) { return Number.isFinite(point.lengthSq()) && bounds.containsPoint(point); },
  };
}

async function readModel(ctx: Ctx, door: Door, maps: Paints) {
  const url = ctx.base + 'models/village/' + door.house.replace('house','interior') + '.glb';
  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<null>(resolve => {
    timer = setTimeout(() => { expired = true; resolve(null); },4800);
  });
  try {
    const model = await Promise.race([deadline,loadGLB(url,4800).then(asset => {
      if (expired && asset) release(asset.scene,maps);
      return asset?.scene;
    })]);
    if (model) {
      const room = prepare(model,door);
      if (room) return room;
      release(model,maps);
    }
  } finally { clearTimeout(timer); }
  const room = prepare(cottage(ctx,door,maps),door);
  if (!room) throw new Error('Không tìm thấy lối ra');
  return room;
}

export async function loadRoom(ctx: Ctx, door: Door, maps: Paints) {
  const room = await readModel(ctx,door,maps);
  const view = windowView(ctx,room.root,room.exit);
  const mantel = room.photos.find(node => node.name === 'photo_mantel');
  const lights = room.fires.map(anchor => fireplace(ctx,anchor,maps.uTime,mantel));
  const fill = new THREE.HemisphereLight(0xffead7,0xbb7587,.65);
  const lamp = new THREE.PointLight(0xffce95,4.45,6,1.7);
  lamp.position.set(.4,2.32,.15);
  room.root.add(lamp,fill);
  contactShadows(room.root,room.model);
  const first = { house_01:0, house_02:6, house_03:8, house_04:2, house_05:10, house_06:12, house_07:4, house_08:17 }[door.house];
  const stop = photographs(ctx,room.photos,first);
  return { ...room, capture:view.capture,
    update() { for (const light of lights) light.update(); },
    dispose() {
      for (const light of lights) light.dispose();
      stop();
      view.dispose();
      release(room.root,maps);
    },
  };
}
