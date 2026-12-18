import { streetView, walkOverview } from '../render/mobileTier.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ctx, SceneModule } from '../types';
import { clipSections } from '../render/ranges';
import { STAR_Y, TREE_SCALE } from '../tree/profile';
import { bird, gingerbread, lantern, nutcracker, parcel, parcelsUnderTree, snowflake } from './charms';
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
  const pieces: THREE.BufferGeometry[] = [], blown: THREE.BufferGeometry[] = [];
  const starRow = count + 1;
  const poses = new Float32Array((starRow + 1) * 16);
  const hooks = new THREE.DataTexture(poses, 4, starRow + 1, THREE.RGBAFormat, THREE.FloatType);
  function mountPiece(part: THREE.BufferGeometry, row: number, metal: number, roughness: number, finish: number) {
    const mount = new THREE.BufferAttribute(new Float32Array(part.attributes.position.count * 4), 4);
    for (let vertex = 0; vertex < mount.count; vertex++) mount.setXYZW(vertex, row, metal, roughness, finish);
    pieces.push(part.setAttribute('mount', mount));
  }
  new THREE.Matrix4().toArray(poses, count * 16);
  for (const present of parcelsUnderTree(tier)) mountPiece(present, count, .18, .38, -4);
  const materials = await finishes(ctx, hooks);
  const satin = new THREE.Mesh(fabric.geometry, materials.satin);
  satin.name = 'satin';
  group.add(satin);
  const crown = star(tier);
  const frame = new THREE.Object3D();
  frame.name = 'star';
  frame.position.y = STAR_Y;
  frame.scale.setScalar(0.01 * TREE_SCALE);
  mountPiece(crown.frame, starRow, 1, .186, 8);
  mountPiece(crown.jewel, starRow, .44, .18, 9);
  group.add(frame);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), materials.halo);
  halo.name = 'halo';
  halo.scale.setScalar(TREE_SCALE);
  halo.position.y = STAR_Y;
  group.add(halo);

  const order = slots.map(({ kind }, index) => kind ?? sequence[(index * 7 + Math.floor(index / sequence.length)) % sequence.length]);
  const cap = hanger(tier);
  for (let index = 0; index < count; index++) mountPiece(cap.clone(), index, 1, .235, 7);
  function body(name: typeof sequence[number], geometry: THREE.BufferGeometry,
    coat?: [metal: number, roughness: number, finish: number]) {
    geometry.translate(0, -6.34, 0);
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.675);
    size.x = Math.max(size.x, 8);
    size.z = Math.max(size.z, 7);
    const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
    let instance = 0;
    order.forEach((kind, index) => {
      if (kind !== name) return;
      const piece = geometry.clone();
      const vertices = piece.attributes.position.count;
      const mount = new THREE.BufferAttribute(new Float32Array(vertices * 4), 4);
      const featured = slots[index].kind === 'round';
      const motif = featured ? 1 : name === 'round' && instance % 11 === 4 ? 3 : (instance + 1) % 3;
      const band = motif + (instance % 4 === 1 ? 4 : 0);
      const offset = name === 'drop' ? .65 : name === 'onion' ? .37 : .5;
      const tint = new THREE.Color(featured ? 0xb00629 : colors[(instance * 3 + index + 1) % colors.length]);
      const color = piece.attributes.color;
      for (let vertex = 0; vertex < vertices; vertex++) {
        if (coat) mount.setXYZW(vertex, index, ...coat);
        else {
          mount.setXYZW(vertex, index, band, offset, 0);
          color.setXYZ(vertex, color.getX(vertex)*tint.r, color.getY(vertex)*tint.g, color.getZ(vertex)*tint.b);
        }
      }
      piece.setAttribute('mount', mount);
      (coat ? pieces : blown).push(piece);
      instance++;
    });
    const hitBox = new THREE.Matrix4().makeScale(size.x, size.y, size.z).setPosition(center);
    return { name, size, hitBox, next: 0 };
  }
  const shapesByName = {
    round: body('round', bauble('round', tier)),
    drop: body('drop', bauble('drop', tier)),
    onion: body('onion', bauble('onion', tier)),
    fluted: body('fluted', bauble('fluted', tier)),
    icicle: body('icicle', icicle(tier), [0.63, 0.115, 1]),
    pinecone: body('pinecone', pinecone(tier), [0.18, 0.71, 0]),
    bird: body('bird', bird(tier), [0.39, 0.18, 1]),
    nutcracker: body('nutcracker', nutcracker(tier), [0.14, 0.34, -3]),
    gingerbread: body('gingerbread', gingerbread(tier), [0, 0.78, -2]),
    snowflake: body('snowflake', snowflake(tier), [0.54, 0.16, 2]),
    parcel: body('parcel', parcel(tier), [0.23, 0.39, 0]),
    lantern: body('lantern', lantern(tier), [0.08, 0.56, -1]),
    candy: body('candy', candy(tier), [0, .26, 3]),
    bell: body('bell', bell(tier), [1, .21, 4]),
    heart: body('heart', heart(tier), [0, .84, 5]),
    bow: body('bow', bow(tier), [0, .89, 6]),
  };
  function pendants(parts: THREE.BufferGeometry[], material: THREE.Material) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    let end = 0;
    clipSections(mesh, parts.map(part => {
      const row = part.attributes.mount.getX(0);
      part.computeBoundingSphere();
      end += part.index!.count;
      if (row === count) return { end, bounds: part.boundingSphere! };
      const { center, radius } = part.boundingSphere!;
      const pivot = row === starRow ? frame.position : slots[row].pivot;
      const scale = row === starRow ? frame.scale.x : slots[row].scale * .01;
      const bounds = new THREE.Sphere(pivot, (center.length() + radius) * scale);
      if (row === starRow) return { end, bounds };
      const hook = part.attributes.mount.getW(0) === 7;
      const radial = pivot.x**2 + pivot.z**2;
      const enabled = () => {
        const { position } = ctx.camera;
        const street = streetView(ctx) && position.y < 4;
        const distance = position.x**2 + position.z**2;
        if (hook && distance >= (street ? 7.5**2 : 12**2)) return false;
        if (!street || distance < 6**2) return true;
        const back = position.x*pivot.x + position.z*pivot.z;
        return back >= 0 || back*back < (distance > 15**2 ? .16 : .36)*distance*radial;
      };
      return { end, bounds, enabled };
    }));
    mesh.frustumCulled = false;
    return mesh;
  }
  const glass = pendants(blown, materials.glass);
  glass.name = 'mercury';
  group.add(glass);
  const keepsakes = pendants(pieces, materials.keepsakes);
  keepsakes.name = 'keepsakes';
  group.add(keepsakes);
  const proxy = new THREE.IcosahedronGeometry(1, 0);
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const targets = new THREE.Group();
  targets.visible = false;
  group.add(targets);
  const chimes = slots.map(({ pivot, yaw, scale, normal }, index) => {
    const shape = shapesByName[order[index]];
    const instance = shape.next++;
    const target = new THREE.Mesh(proxy, invisible);
    target.name = `${shape.name}-${instance}`;
    target.scale.copy(shape.size).multiplyScalar(scale * 0.01);
    target.matrixAutoUpdate = false;
    targets.add(target);
    const anchor = new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3().setScalar(scale * 0.01)).setPosition(pivot);
    return { anchor, hitBox: shape.hitBox, target, normal, scale, pitch: pitches[index % 5],
      phase: yaw * 3.7, strike: -10, amplitude: 0 };
  });
  const unlisten = listen(ctx, chimes);
  const mount = new THREE.Matrix4(), swing = new THREE.Matrix4();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let lastSwing = -Infinity;
  function update() {
    const now = uTime.value;
    if (walkOverview(ctx) && now >= lastSwing && now - lastSwing < 1/8 &&
      ctx.camera.position.lengthSq() > 8**2 && ctx.player && ctx.player.position.lengthSq() > 5**2) return;
    lastSwing = now;
    frame.rotation.y = reduced?.matches ? 0 : 0.52 * Math.sin(now * 0.18);
    frame.updateMatrix();
    frame.matrix.toArray(poses, starRow * 16);
    for (let index = 0; index < chimes.length; index++) {
      const { anchor, hitBox, scale, phase, strike, amplitude, target } = chimes[index];
      const elapsed = now - strike;
      const tap = elapsed < 3 ? amplitude * Math.exp(-3 * elapsed) * Math.sin(9 * elapsed) : 0;
      const breeze = uWind.value * 0.072 * Math.sin(now * (1.32 + 0.2 * scale) + phase);
      mount.multiplyMatrices(anchor, swing.makeRotationZ(breeze + tap));
      mount.toArray(poses, index * 16);
      target.matrix.multiplyMatrices(mount, hitBox);
      target.position.setFromMatrixPosition(target.matrix);
      target.matrixWorldNeedsUpdate = true;
    }
    hooks.needsUpdate = true;
  }
  update();
  return {
    name: 'ornaments', object: group, update,
    dispose() {
      unlisten();
      glass.geometry.dispose();
      hooks.dispose();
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
