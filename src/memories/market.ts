import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ctx } from '../types';
import { warmAtlas } from '../render/plaza.ts';
import { layout } from '../village/layout';
import { printBatches } from './batches';
import { Atelier } from './frame';
import type { makePrints } from './prints';

function easel(tier: number, wires: number[]) {
  const work = new Atelier();
  const sides = [8, 12, 18][tier];
  const wood = '#985347';
  const brass = '#ffe3ae';
  const box = (width: number, height: number, depth: number, x: number, y: number, z: number) =>
    new THREE.BoxGeometry(width, height, depth).translate(x, y, z);
  work.add(box(1.78, 1.2, .08, 0, 0, 0), wood, 'maple');
  work.add(new THREE.PlaneGeometry(.88, .88).rotateY(Math.PI).translate(0, 0, -.042), '#c28a66', 'engraving');
  for (const side of [-1, 1]) {
    const x = side * .926;
    work.add(box(.095, 2.23, .123, x, -.375, 0), wood, 'maple');
    work.add(box(.012, 1.95, .008, x, -.38, .062), brass);
    work.add(box(1.81, .065, .132, 0, side * .593, 0), wood, 'maple');
    work.add(box(1.82, .012, .014, 0, side * .582, .067), brass, 'gold', .38);
    for (const [y, radius, height] of [[-1.41, .128, .18], [-1.30, .096, .057], [-.59, .094, .055], [.588, .094, .055], [.72, .09, .043]]) {
      work.add(new THREE.CylinderGeometry(radius * .85, radius, height, sides).translate(x, y, 0), brass);
    }
    work.add(new THREE.SphereGeometry(.065, sides, sides / 2).scale(1, 1.34, 1).translate(x, .803, 0), '#ffdaab', 'gold', .82);
    for (const y of wires) {
      work.add(new THREE.TorusGeometry(.026, .006, 5, sides).translate(x, y, .079), brass);
      work.add(new THREE.SphereGeometry(.019, 8, 5).translate(x, y, .084), '#ad1231', 'velvet');
    }
  }
  for (const y of wires) {
    work.add(new THREE.CylinderGeometry(.004, .004, 1.852, 5).rotateZ(Math.PI / 2).translate(0, y, .079), brass);
  }
  const crest = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.92, .69, 0),
    new THREE.Vector3(0, .97, 0), new THREE.Vector3(.92, .69, 0));
  work.add(new THREE.TubeGeometry(crest, sides * 2, .017, 6), brass);
  for (let index = 1; index < 12; index++) {
    const point = crest.getPoint(index / 12);
    const drop = index === 6 ? .084 : .037;
    work.add(new THREE.CylinderGeometry(.004, .004, drop, 4).translate(point.x, point.y - drop / 2, 0), brass);
    const crystal = new THREE.OctahedronGeometry(drop * .57).scale(1, 1.5, 1).translate(point.x, point.y - drop, 0);
    crystal.setIndex(Array.from({ length: crystal.attributes.position.count }, (_, vertex) => vertex));
    work.add(crystal,
      index % 3 ? '#fff7dc' : '#ffae89', 'gold', 1.26);
  }
  return mergeGeometries(work.parts);
}

export function marketWall(ctx: Ctx, album: Awaited<ReturnType<typeof makePrints>>) {
  const stall = layout(ctx.quality.tier).find(site => site.kind === 'stall_01');
  const selection = album.frames.filter(print => print.available && ctx.config.memories[print.index].type === 'image').slice(0, 6);
  if (!stall || !selection.length || !ctx.scene.getObjectByName('village')) return;
  const group = new THREE.Group();
  group.name = 'market-keepsakes';
  group.position.set(0, 1.48, 2.21).applyMatrix4(stall.matrix);
  group.rotation.y = stall.yaw + Math.PI / 2;
  group.updateMatrix();
  const colliders = ctx.world.colliders;
  const start = colliders.length;
  for (let index = -2; index <= 2; index++) {
    const point = new THREE.Vector3(.41 * index, 0, .05).applyMatrix4(group.matrix);
    ctx.world.addCircle(point.x, point.z, .216, point.y + .64, group.name);
  }
  const owned = colliders.slice(start);
  const photos = selection.map(print => album.polaroid(print.index));
  const wires = photos.length > 3 ? [.451, -.061] : [.224];
  const stand = new THREE.Mesh(easel(ctx.quality.tier, wires), album.metal);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.14), new THREE.MeshBasicMaterial({ color: 0x0b1930 }));
  cloth.position.z = .042;
  group.add(stand, cloth);
  let disposed = false;
  new THREE.TextureLoader().load(ctx.base + 'textures/memories/nocturne.webp', map => {
    if (disposed) return map.dispose();
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    cloth.material.color.setScalar(1.4);
    cloth.material.map = map;
    cloth.material.needsUpdate = true;
    void warmAtlas(ctx, map);
  });
  const targets = photos.map(({ frame, index, size }, slot) => {
    const row = Math.floor(slot / 3);
    const count = Math.min(3, photos.length - row * 3);
    const across = (slot % 3 - (count - 1) / 2) * .515;
    frame.name = 'market-print-' + index;
    frame.rotation.z = .061 * Math.cos(slot * 2.37);
    frame.scale.setScalar(wires.length === 1 ? 1.13 : .91);
    const hook = new THREE.Vector3(0, size.outerHeight / 2 + .097, -.115);
    frame.position.set(across, wires[row], .079).sub(hook.multiply(frame.scale).applyQuaternion(frame.quaternion));
    group.add(frame);
    return frame;
  });
  const batches = printBatches(group, photos);
  batches.update(false);
  group.updateMatrixWorld(true);
  group.visible = false;
  return {
    group, targets,
    dispose() {
      disposed = true;
      for (const collider of owned) {
        const index = colliders.indexOf(collider);
        if (index >= 0) colliders.splice(index, 1);
      }
      batches.dispose();
      photos.forEach(photo => photo.dispose());
      stand.geometry.dispose();
      cloth.geometry.dispose();
      cloth.material.map?.dispose();
      cloth.material.dispose();
    },
  };
}
