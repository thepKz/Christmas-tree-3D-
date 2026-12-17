import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ctx, SceneModule } from '../types';
import { STAR_Y, TREE_SCALE } from '../tree/profile';
import { bird, gingerbread, lantern, nutcracker, parcel, snowflake } from './charms';
import { cascades, star } from './crown';
import { finishes } from './finishes';
import { layout, listen } from './hanging';
import { bauble, bell, bow, candy, hanger, heart, icicle, pinecone } from './pendants';

const pitches = [523.25, 587.33, 659.26, 783.99, 880];
const colors = [0xebc783, 0xa1243c, 0xfff2d7, 0x16634f, 0x872438, 0xeab568, 0x123d32];
const sequence = [
  'round', 'bow', 'fluted', 'heart', 'round', 'drop', 'bell', 'onion', 'pinecone', 'round',
  'icicle', 'bow', 'round', 'candy', 'drop', 'bird', 'fluted', 'bell', 'lantern', 'onion',
  'round', 'gingerbread', 'fluted', 'heart', 'round', 'drop', 'bell', 'parcel', 'pinecone', 'round',
  'icicle', 'bow', 'round', 'candy', 'snowflake', 'nutcracker', 'round', 'bell', 'round', 'onion',
] as const;

export async function createOrnaments(ctx: Ctx): Promise<SceneModule> {
  const { tier } = ctx.quality;
  const { uTime, uWind } = ctx.uniforms;
  const count = [60, 110, 180][tier];
  const group = new THREE.Group();
  const fabric = cascades(tier);
  const slots = layout(count, fabric.centers, ctx.config.memories.length);
  const hooks: THREE.Matrix4[] = [], pieces: THREE.BufferGeometry[] = [];
  const materials = await finishes(ctx, hooks);
  const satin = new THREE.Mesh(fabric.geometry, materials.satin);
  satin.name = 'satin';
  group.add(satin);
  const crown = star(tier);
  const frame = new THREE.Mesh(crown.frame, materials.regalia);
  const jewel = new THREE.Mesh(crown.jewel, materials.amber);
  frame.name = 'star';
  jewel.name = 'amber';
  frame.position.y = STAR_Y;
  frame.scale.setScalar(0.01 * TREE_SCALE);
  frame.add(jewel);
  group.add(frame);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), materials.halo);
  halo.name = 'halo';
  halo.scale.setScalar(TREE_SCALE);
  halo.position.y = STAR_Y;
  group.add(halo);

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
  function body(name: typeof sequence[number], geometry: THREE.BufferGeometry,
    material: THREE.Material | [metal: number, roughness: number, glow: number]) {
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
        const vintage = name === 'round' && index % 11 === 4;
        const motif = vintage ? 3 : (index + 1) % 3;
        const glowing = index % 4 === 1;
        band.setXY(index, motif + (glowing ? 4 : 0), name === 'drop' ? 0.65 : name === 'onion' ? 0.37 : 0.5);
      }
      geometry.setAttribute('finishBand', band);
    }
    const firstHook = hooks.length;
    if (Array.isArray(material)) {
      const [metal, roughness, glow] = material;
      for (let instance = 0; instance < amount; instance++) {
        const piece = geometry.clone();
        const count = piece.getAttribute('position').count;
        const mount = new THREE.Float32BufferAttribute(new Float32Array(count * 4), 4);
        for (let vertex = 0; vertex < count; vertex++) mount.setXYZW(vertex, hooks.length, metal, roughness, glow);
        piece.setAttribute('mount', mount);
        pieces.push(piece);
        hooks.push(new THREE.Matrix4());
      }
    }
    const mesh = Array.isArray(material) ? null : batch(name, geometry, material, amount);
    return { name, mesh, size, center, firstHook, next: 0 };
  }
  const shapesByName = {
    round: body('round', bauble('round', tier), materials.glass),
    drop: body('drop', bauble('drop', tier), materials.glass),
    onion: body('onion', bauble('onion', tier), materials.glass),
    fluted: body('fluted', bauble('fluted', tier), materials.glass),
    icicle: body('icicle', icicle(tier), [0.63, 0.115, 1]),
    pinecone: body('pinecone', pinecone(tier), [0.18, 0.71, 0]),
    bird: body('bird', bird(tier), [0.39, 0.18, 1]),
    nutcracker: body('nutcracker', nutcracker(tier), [0.18, 0.36, 0]),
    gingerbread: body('gingerbread', gingerbread(tier), [0, 0.78, -2]),
    snowflake: body('snowflake', snowflake(tier), [0.54, 0.16, 2]),
    parcel: body('parcel', parcel(tier), [0.23, 0.39, 0]),
    lantern: body('lantern', lantern(tier), [0.08, 0.56, -1]),
    candy: body('candy', candy(tier), materials.mint),
    bell: body('bell', bell(tier), materials.bell),
    heart: body('heart', heart(tier), materials.felt),
    bow: body('bow', bow(tier), materials.velvet),
  };
  const keepsakes = new THREE.Mesh(mergeGeometries(pieces), materials.keepsakes);
  keepsakes.name = 'keepsakes';
  keepsakes.frustumCulled = false;
  group.add(keepsakes);
  const proxy = new THREE.IcosahedronGeometry(1, 0);
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const targets = new THREE.Group();
  targets.visible = false;
  group.add(targets);
  const chimes = slots.map(({ pivot, yaw, scale, normal }, index) => {
    const shape = shapesByName[order[index]];
    const instance = shape.next++;
    if (shape.mesh?.material === materials.glass) {
      shape.mesh.setColorAt(instance, new THREE.Color(colors[(instance * 3 + index + 1) % colors.length]));
    }
    const target = new THREE.Mesh(proxy, invisible);
    target.name = `${shape.name}-${instance}`;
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
      if (shape.mesh) shape.mesh.setMatrixAt(instance, mount.matrix);
      else hooks[shape.firstHook + instance].copy(mount.matrix);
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
      halo.geometry.dispose();
      keepsakes.geometry.dispose();
      materials.dispose();
    },
  };
}
