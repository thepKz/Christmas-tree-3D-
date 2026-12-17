import * as THREE from 'three';
import type { Tier } from '../types';
import { GARLAND_TURNS, garlandPoint, TREE_SCALE } from './profile';

const TAU = Math.PI * 2;
const first = garlandPoint(0).y;
const rise = garlandPoint(1).y - first;
const bulb = new THREE.Vector3();

export function lampAt(point: THREE.Vector3, buffer: number[]) {
  const angle = Math.atan2(point.z, point.x) / TAU;
  const turn = Math.round((point.y * TREE_SCALE - first) * GARLAND_TURNS / rise - angle);
  const progress = THREE.MathUtils.clamp((turn + angle) / GARLAND_TURNS, 0, 1);
  garlandPoint(progress, bulb).divideScalar(TREE_SCALE);
  const arcFraction = progress * (2 - progress);
  buffer.push(bulb.x, bulb.y, bulb.z, arcFraction);
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export class Surface {
  positions: number[] = [];
  normals: number[] = [];
  colors: number[] = [];
  texcoords: number[] = [];
  lamps: number[] = [];
  indices: number[] = [];

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.texcoords.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.texcoords, 2));
    if (this.lamps.length) geometry.setAttribute('firLamp', new THREE.Float32BufferAttribute(this.lamps, 4));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

export function foldedSprig(tier: Tier, narrow: boolean, snowy = false) {
  const blade = new Surface();
  const rows = snowy ? [2, 3, 4][tier] : narrow ? [1, 1, 2][tier] : [1, 2, 3][tier];
  const center = snowy ? 0.5 : (narrow ? 880 : 368) / 1024;
  const half = snowy ? 0.5 : (narrow ? 144 : 368) / 1024;
  for (let row = 0; row <= rows; row++) {
    const along = row / rows;
    const trim = row === rows ? (narrow ? 0.8 : 0.59) : 1;
    const tint = 0.57 + along * 0.49;
    for (const side of [-1, 0, 1]) {
      const edge = side * trim;
      const bend = -Math.abs(edge) * (snowy ? 0.135 : 0.21) - Math.sin(Math.PI * along) * 0.09;
      blade.positions.push(edge * 0.5, along, bend);
      blade.normals.push(side * 0.84, 0.22 + along * 0.25, 1);
      blade.texcoords.push(center + half * edge, along);
      blade.colors.push(tint, tint * 1.03, tint * (0.94 + 0.3 * along));
      if (row && side !== 1) {
        const index = row * 3 + side + 1;
        blade.indices.push(index - 3, index - 2, index, index, index - 2, index + 1);
      }
    }
  }
  return blade.geometry();
}

export function needles(tier: Tier) {
  const tuft = new Surface();
  const random = seeded(613);
  const count = [6, 9, 26][tier];
  for (let needle = 0; needle < count; needle++) {
    const along = needle / count;
    const angle = needle * 2.39996 + random() * 0.5;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const half = (0.0011 + 0.0007 * random()) * (tier === 2 ? 0.84 : 1);
    const spread = (0.02 + random() * 0.018) * (1 - 0.47 * along);
    const height = 0.086 * along;
    const lift = 0.008 + 0.014 * random() + along * 0.015;
    const shade = 0.62 + 0.53 * random();
    const index = tuft.positions.length / 3;
    for (const side of [-1, 1]) {
      tuft.positions.push(cosine * 0.002 + side * half * sine, height, sine * 0.002 - side * half * cosine);
      tuft.normals.push(cosine, -0.58, sine);
      tuft.colors.push(0.009, 0.066 * shade, 0.039 * shade);
    }
    if (tier === 2) {
      tuft.positions.push(cosine * 0.002, height + half * 1.2, sine * 0.002);
      tuft.normals.push(cosine, -0.95, sine);
      tuft.colors.push(0.019, 0.116 * shade, 0.078 * shade);
      tuft.indices.push(index, index + 2, index + 3, index + 2, index + 1, index + 3);
    } else {
      tuft.indices.push(index, index + 1, index + 2);
    }
    tuft.positions.push(cosine * spread, height + lift, sine * spread);
    tuft.normals.push(cosine, 0.27, sine);
    tuft.colors.push(0.16 * shade, 0.36 * shade, 0.33 * shade);
  }
  return tuft.geometry();
}

export class Sprigs {
  private matrices: number[] = [];
  private colors: number[] = [];
  private lamps: number[] = [];
  private axis = new THREE.Vector3();
  private right = new THREE.Vector3();
  private face = new THREE.Vector3();
  private matrix = new THREE.Matrix4();

  add(start: THREE.Vector3, end: THREE.Vector3, width: number, roll: number, tint: number) {
    const length = this.axis.subVectors(end, start).length();
    if (length < 0.008) return;
    this.axis.divideScalar(length);
    this.right.set(-this.axis.z, 0, this.axis.x);
    if (this.right.lengthSq() < 0.00001) this.right.set(1, 0, 0);
    this.right.normalize().applyAxisAngle(this.axis, roll);
    this.face.crossVectors(this.right, this.axis);
    const scale = width || Math.min(1.1, length / 0.116);
    this.matrix.makeBasis(this.right.multiplyScalar(scale), this.axis.multiplyScalar(width ? length : scale), this.face.multiplyScalar(scale));
    this.matrix.setPosition(start).toArray(this.matrices, this.matrices.length);
    const variation = Math.sin(roll * 2.75);
    this.colors.push(tint * (1 - 0.13 * variation), tint, tint * (1 + 0.21 * variation));
    lampAt(this.axis.lerpVectors(start, end, 0.72), this.lamps);
  }

  mesh(geometry: THREE.BufferGeometry, material: THREE.MeshStandardMaterial) {
    const mesh = new THREE.InstancedMesh(geometry, material, this.colors.length / 3);
    mesh.instanceMatrix.array.set(this.matrices);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.colors), 3);
    geometry.setAttribute('firLamp', new THREE.InstancedBufferAttribute(new Float32Array(this.lamps), 4));
    return mesh;
  }
}
