import * as THREE from 'three';
import type { Ctx } from '../types';
import { printBatches } from './batches';
import type { makePrints } from './prints';
import { projector } from './projector';

type Album = Awaited<ReturnType<typeof makePrints>>;

const wires = [
  { end: 5, center: [0, 2.416, -3.135], yaw: 0, span: 6.952, dip: .356, steps: 34, pitch: .5, scale: 1.09 },
  { end: 11, center: [-2.247, 3.482, -.758], yaw: 0, span: 3.31, dip: .697, steps: 18, pitch: .512, scale: 1.08 },
  { end: 17, center: [2.247, 3.482, -.758], yaw: 0, span: 3.31, dip: .697, steps: 18, pitch: .512, scale: 1.08 },
  { end: 24, center: [3.712, 2.753, -.544], yaw: -Math.PI / 2, span: 4.692, dip: .332, steps: 23, pitch: .556, scale: .85 },
];

const aroundCandles = [[0], [-.25, .25], [-1.038, 0, 1.038], [-1.038, -.25, .25, 1.038],
  [-1.55, -1.038, -.25, .25, 1.038]];

export function suspension(slot: number, total: number) {
  const row = wires.findIndex(wire => slot < wire.end);
  const wire = wires[row];
  const start = wires[row - 1]?.end ?? 0;
  const count = Math.min(wire.end, total) - start;
  const offset = row === 0 ? aroundCandles[count - 1][slot] : (slot - start - (count - 1) / 2) * wire.pitch;
  const step = (offset / wire.span + .5) * wire.steps;
  const drop = (index: number) => wire.dip * Math.sin(Math.PI * index / wire.steps);
  const sag = THREE.MathUtils.lerp(drop(Math.floor(step)), drop(Math.ceil(step)), step % 1);
  const anchor = new THREE.Vector3(offset * Math.cos(wire.yaw), -sag, -offset * Math.sin(wire.yaw));
  anchor.add(new THREE.Vector3().fromArray(wire.center));
  return { anchor, yaw: wire.yaw, scale: wire.scale };
}

export function hangMemories(ctx: Ctx, room: THREE.Object3D, album: Album) {
  const group = new THREE.Group();
  group.name = 'attic-keepsakes';
  const photos = album.frames.filter(print => print.available && ctx.config.memories[print.index].type === 'image')
    .slice(0, 24).map(print => album.polaroid(print.index));
  const video = album.frames.find(print => print.available && ctx.config.memories[print.index].type === 'video');
  const screen = video && projector(ctx, video, album.metal);
  if (screen) {
    screen.frame.position.set(2.238, 1.148, -3.066);
    group.add(screen.frame);
  }
  const strings = photos.map(({ frame, size }, slot) => {
    const { anchor, yaw, scale } = suspension(slot, photos.length);
    const hook = new THREE.Vector3(0, size.outerHeight / 2 + .097, -.115).multiplyScalar(scale);
    frame.scale.setScalar(scale);
    group.add(frame);
    return { frame, anchor, hook, yaw, phase: 2.4 * slot + .25 };
  });
  const batches = printBatches(group, photos);
  batches.update(false);
  room.add(group);
  const targets: THREE.Object3D[] = photos.map(print => print.frame);
  if (screen) targets.push(screen.frame);
  const sources = album.frames.filter(({ index }) => {
    const item = ctx.config.memories[index];
    return item.type === 'image' ? item.src : item.poster;
  });
  const mounts: THREE.Object3D[] = [];
  room.traverse(node => { if (node.name.startsWith('photo_')) mounts.push(node); });
  const fixed = mounts.flatMap((mount, offset) => {
    if (!sources.length) return [];
    const print = sources[(12 + offset) % sources.length];
    if (!print?.available) return [];
    const { width, height } = mount.userData;
    const proxy = new THREE.Mesh(new THREE.PlaneGeometry(width, height), print.frame.material);
    proxy.userData.memoryIndex = print.index;
    proxy.visible = false;
    mount.add(proxy);
    targets.push(proxy);
    return [{ proxy, mount }];
  });
  const offset = new THREE.Vector3();
  function update(reduced: boolean, hover: THREE.Object3D | undefined) {
    const { uTime, uWind } = ctx.uniforms;
    const breeze = reduced ? 0 : .5 + .5 * uWind.value;
    for (const { frame, anchor, hook, yaw, phase } of strings) {
      const weight = breeze * (frame === hover ? 1.6 : 1);
      const time = uTime.value;
      frame.rotation.set(-.09 + weight * .024 * Math.sin(time * 1.2 + phase),
        yaw + weight * .047 * Math.cos(time + phase),
        .057 * Math.cos(phase) + weight * .043 * Math.sin(1.41 * time + phase), 'YXZ');
      frame.position.copy(anchor).sub(offset.copy(hook).applyQuaternion(frame.quaternion));
    }
    for (const { proxy, mount } of fixed) if (!proxy.visible) proxy.visible = !!mount.getObjectByName('memory-print');
  }
  update(true, undefined);
  room.updateWorldMatrix(true, true);
  return {
    targets, screen, update,
    dispose() {
      group.removeFromParent();
      for (const { proxy } of fixed) {
        proxy.removeFromParent();
        proxy.geometry.dispose();
      }
      batches.dispose();
      photos.forEach(print => print.dispose());
      screen?.dispose();
    },
  };
}
