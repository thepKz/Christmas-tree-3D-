import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { STAR_Y } from '../tree/profile';
import { cascades, star } from './crown';
import { finishes } from './finishes';
import { layout, listen } from './hanging';
import { bauble, bell, bow, candy, hanger, heart, icicle, pinecone } from './pendants';

const pitches = [523.25, 587.33, 659.26, 783.99, 880];
const colors = [0xebc783, 0xa1243c, 0xfff2d7, 0x16634f, 0x872438, 0xeab568, 0x123d32];
const sequence = [
  'round', 'bow', 'fluted', 'heart', 'round', 'drop', 'bell', 'onion', 'pinecone', 'round',
  'icicle', 'bow', 'round', 'candy', 'drop', 'heart', 'fluted', 'bell', 'round', 'onion',
] as const;

export async function createOrnaments(ctx: Ctx): Promise<SceneModule> {
  const { tier } = ctx.quality;
  const { uTime, uWind } = ctx.uniforms;
  const count = [60, 110, 180][tier];
  const group = new THREE.Group();
  const fabric = cascades(tier);
  const slots = layout(count, fabric.centers);
  const materials = await finishes(ctx);
  const satin = new THREE.Mesh(fabric.geometry, materials.satin);
  satin.name = 'satin';
  group.add(satin);
  const crown = star(tier);
  const frame = new THREE.Mesh(crown.frame, materials.gold);
  const jewel = new THREE.Mesh(crown.jewel, materials.amber);
  frame.name = 'star';
  jewel.name = 'amber';
  frame.position.y = STAR_Y;
  frame.scale.setScalar(0.01);
  frame.add(jewel);
  group.add(frame);

  const order = slots.map((_, index) => sequence[(index * 7 + Math.floor(index / sequence.length)) % sequence.length]);
  const meshes: THREE.InstancedMesh[] = [];
  function batch(name: string, geometry: THREE.BufferGeometry, material: THREE.Material, amount: number) {
    const mesh = new THREE.InstancedMesh(geometry, material, amount);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    meshes.push(mesh);
    group.add(mesh);
    return mesh;
  }
  const caps = batch('hanger', hanger(tier), materials.gold, count);
  function body(name: typeof sequence[number], geometry: THREE.BufferGeometry, material: THREE.Material) {
    geometry.translate(0, -6.34, 0);
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.675);
    size.x = Math.max(size.x, 8);
    size.z = Math.max(size.z, 7);
    const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
    const amount = order.filter(item => item === name).length;
    if (material === materials.glass) {
      const band = new THREE.InstancedBufferAttribute(new Float32Array(amount * 2), 2);
      for (let index = 0; index < amount; index++) {
        band.setXY(index, (index + 1) % 3, name === 'drop' ? 0.65 : name === 'onion' ? 0.37 : 0.5);
      }
      geometry.setAttribute('finishBand', band);
    }
    return { mesh: batch(name, geometry, material, amount), size, center, next: 0 };
  }
  const shapesByName = {
    round: body('round', bauble('round', tier), materials.glass),
    drop: body('drop', bauble('drop', tier), materials.glass),
    onion: body('onion', bauble('onion', tier), materials.glass),
    fluted: body('fluted', bauble('fluted', tier), materials.glass),
    icicle: body('icicle', icicle(tier), materials.ice),
    pinecone: body('pinecone', pinecone(tier), materials.pine),
    candy: body('candy', candy(tier), materials.mint),
    bell: body('bell', bell(tier), materials.bell),
    heart: body('heart', heart(tier), materials.felt),
    bow: body('bow', bow(tier), materials.velvet),
  };
  const proxy = new THREE.IcosahedronGeometry(1, 0);
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const targets = new THREE.Group();
  targets.visible = false;
  group.add(targets);
  const chimes = slots.map(({ pivot, yaw, scale, normal }, index) => {
    const shape = shapesByName[order[index]];
    const instance = shape.next++;
    if (shape.mesh.material === materials.glass) {
      shape.mesh.setColorAt(instance, new THREE.Color(colors[(instance * 3 + index + 1) % colors.length]));
    }
    const target = new THREE.Mesh(proxy, invisible);
    target.name = `${shape.mesh.name}-${instance}`;
    target.scale.copy(shape.size).multiplyScalar(scale * 0.01);
    targets.add(target);
    return { shape, instance, target, pivot, normal, yaw, scale, pitch: pitches[index % 5],
      phase: yaw * 3.7, strike: -10, amplitude: 0 };
  });
  const unlisten = listen(ctx, chimes);
  const mount = new THREE.Object3D();
  function update() {
    const now = uTime.value;
    for (let index = 0; index < chimes.length; index++) {
      const { pivot, yaw, scale, phase, strike, amplitude, shape, instance, target } = chimes[index];
      const elapsed = now - strike;
      const tap = elapsed < 3 ? amplitude * Math.exp(-3 * elapsed) * Math.sin(9 * elapsed) : 0;
      const breeze = uWind.value * 0.072 * Math.sin(now * (1.32 + 0.2 * scale) + phase);
      mount.position.copy(pivot);
      mount.scale.setScalar(scale * 0.01);
      mount.rotation.set(0, yaw, breeze + tap, 'YXZ');
      mount.updateMatrix();
      caps.setMatrixAt(index, mount.matrix);
      shape.mesh.setMatrixAt(instance, mount.matrix);
      target.position.copy(shape.center).applyMatrix4(mount.matrix);
      target.quaternion.copy(mount.quaternion);
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  }
  update();
  return {
    name: 'ornaments', object: group, update,
    dispose() {
      unlisten();
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      proxy.dispose();
      invisible.dispose();
      fabric.geometry.dispose();
      crown.frame.dispose();
      crown.jewel.dispose();
      materials.dispose();
    },
  };
}
