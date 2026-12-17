import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx, SceneModule, Tier } from '../types';
import {
  BASE_RADIUS, garlandPoint, MEMORY_CLEAR_RADIUS, memorySlots, surfacePoint, TREE_HEIGHT, TREE_SCALE, TRUNK_HEIGHT,
} from '../tree/profile';
import { bulbGeometry, bulbMaterial, bulbReach, haloMaterial } from './bulbs';
import { lightMotion } from './motion';
import { lightPool, lightSilk } from './silk';

const turn = 2 * Math.PI;

class Garland extends THREE.Curve<THREE.Vector3> {
  readonly frames: ReturnType<typeof memorySlots>;

  constructor(memories: number) {
    super();
    this.frames = memorySlots(memories);
    this.arcLengthDivisions = 2048;
  }

  getPoint(progress: number, out = new THREE.Vector3()) {
    garlandPoint(progress, out);
    let tuck = 0;
    for (const frame of this.frames) {
      const distance = frame.position.distanceTo(out);
      tuck = Math.max(tuck, 1 - THREE.MathUtils.smoothstep(distance, MEMORY_CLEAR_RADIUS, MEMORY_CLEAR_RADIUS + 0.18 * TREE_SCALE));
    }
    const scale = 1 - 0.21 * TREE_SCALE * tuck / Math.hypot(out.x, out.z);
    return out.set(out.x * scale, out.y, out.z * scale);
  }

  seedPoint(distance: number, random: () => number) {
    const point = this.getPointAt(distance);
    const height = (point.y - TRUNK_HEIGHT) / (TREE_HEIGHT - TRUNK_HEIGHT);
    const offset = THREE.MathUtils.clamp(height + (random() - 0.5) * 0.122, 0.012, 0.976);
    let angle = Math.atan2(point.z, point.x) + Math.PI + (random() - 0.5) * 1.9;
    for (let attempt = 0; attempt < 8; attempt++) {
      surfacePoint(offset, angle, random() * 0.115 - 0.017, point);
      if (this.frames.every(frame => frame.position.distanceTo(point) > MEMORY_CLEAR_RADIUS + 0.03 * TREE_SCALE)) break;
      angle += 2.4;
    }
    return point;
  }
}

function spillLights(parent: THREE.Group, tier: Tier) {
  const lower = [2, 3, 5][tier];
  const upper = [1, 1, 3][tier];
  type Sample = { position: THREE.Vector3; start: number; power: number };
  const zones = Array.from({ length: lower + upper }, () => {
    const light = new THREE.PointLight('#ffb765', 0, (tier === 2 ? 1.65 : 2.1) * TREE_SCALE, 1);
    parent.add(light);
    return { light, samples: [] as Sample[], total: 0 };
  });
  let previous = -1;
  return {
    add(position: THREE.Vector3, distance: number, power: number) {
      const angle = Math.atan2(position.z, position.x) / turn;
      const high = position.y > 2.05 * TREE_SCALE;
      const sectors = high ? upper : lower;
      const sector = (Math.round(angle * sectors) + sectors) % sectors;
      const zone = zones[(high ? lower : 0) + sector];
      zone.samples.push({ position, start: distance * 0.94, power });
      zone.total += power;
    },
    update(reveal: number) {
      if (previous === reveal) return;
      previous = reveal;
      for (const { light, samples, total } of zones) {
        let lit = 0;
        light.position.set(0, 0, 0);
        for (const { position, power, start } of samples) {
          const weight = power * THREE.MathUtils.smoothstep(reveal, start, start + 0.06);
          light.position.addScaledVector(position, weight);
          lit += weight;
        }
        if (lit > 0) light.position.divideScalar(lit);
        light.intensity = total ? [1.05, 0.86, 0.54][tier] * TREE_SCALE * lit / total : 0;
      }
    },
  };
}

export async function createLights(ctx: Ctx): Promise<SceneModule> {
  const { tier, isMobile } = ctx.quality;
  const loader = plazaTextures(ctx).setPath(`${ctx.base}textures/lights/`);
  const load = (name: string) => loader.loadAsync(`${name}.webp`).catch(() => null);
  const [glass, braid, glint, dapple] = await Promise.all([load('glass'), load('braid'), load('glint'), load('dapple')]);
  const path = new Garland(ctx.config.memories.length);
  if (glass) glass.colorSpace = THREE.SRGBColorSpace;
  if (braid) {
    braid.colorSpace = THREE.SRGBColorSpace;
    braid.wrapS = braid.wrapT = THREE.RepeatWrapping;
    braid.repeat.set(path.getLength() / (0.026 * TREE_SCALE), 1);
  }

  const group = new THREE.Group();
  const total = [800, 1800, 4000][tier];
  const main = [288, 448, 576][tier];
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(path, main - 1, 0.0026 * TREE_SCALE, [3, 3, 6][tier], false),
    new THREE.MeshStandardMaterial({ map: braid, color: braid ? '#aec8c2' : '#123d32', roughness: 0.58 }),
  );
  wire.name = 'Braided cord';
  group.add(wire);
  const spill = spillLights(group, isMobile && tier === 2 ? 1 : tier);
  const anchors: THREE.Vector3[] = [];
  const motion = lightMotion(ctx, group, anchors);
  const material = bulbMaterial(ctx, motion.uniforms, glass, braid);
  const size = [196, 226, 248][tier];
  const halo = haloMaterial(ctx, motion.uniforms, glint, size);
  const plane = new THREE.PlaneGeometry(size, size);
  const flareSignal = new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3);
  plane.setAttribute('aSignal', flareSignal);
  const flares = new THREE.InstancedMesh(plane, halo, total);
  flares.name = 'Fairy light halation';
  const silk = lightSilk(ctx, motion.uniforms, path.frames);
  const pool = lightPool(ctx, motion.uniforms, dapple);
  group.add(flares, silk, pool);
  const up = new THREE.Vector3(0, 1, 0);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const axis = new THREE.Vector3();
  let state = 20261224;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);

  const bulbs: { lamps: THREE.InstancedMesh; signal: THREE.InstancedBufferAttribute; first: number; count: number }[] = [];
  for (const seed of [false, true]) {
    const count = seed ? total - main : main;
    const geometry = bulbGeometry(tier, seed);
    const signal = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    geometry.setAttribute('aSignal', signal);
    const lamps = new THREE.InstancedMesh(geometry, material, count);
    lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    lamps.frustumCulled = false;
    lamps.name = seed ? 'Branch seeds' : 'Garland';
    for (let index = 0; index < count; index++) {
      const distance = index / (count - 1);
      const point = seed ? path.seedPoint(distance, random) : path.getPointAt(distance);
      const bearing = Math.atan2(point.z, point.x) + (random() - 0.5) * 1.7;
      axis.set(Math.cos(bearing), random() * 2.6 - 0.95, Math.sin(bearing)).normalize();
      transform.position.copy(point);
      transform.quaternion.setFromUnitVectors(up, axis);
      transform.scale.setScalar(TREE_SCALE * (seed ? 0.00041 + random() * 0.00026 : 0.00092 + random() * 0.00016));
      transform.updateMatrix();
      const hue = random();
      const power = seed ? 4.6 + random() * 2.2 : 7.3 + random() * 3.4;
      color.set(hue < 0.028 ? '#ff4968' : hue < 0.16 ? '#ff922d' : '#ffb86d');
      const flareIndex = seed ? main + index : index;
      flares.setMatrixAt(flareIndex, transform.matrix);
      flares.setColorAt(flareIndex, color.multiplyScalar(power));
      flareSignal.setXYZ(flareIndex, distance, random() * turn, 0.7 + random() * 0.54);
      if (!seed) {
        anchors.push(point);
        spill.add(point, distance, power);
      }
    }
    group.add(lamps);
    bulbs.push({ lamps, signal, first: seed ? main : 0, count });
  }

  const previous = new THREE.Vector3(Infinity, Infinity, Infinity);
  const position = new THREE.Vector3();
  const step = 0.12;
  function selectBulbs(eye: THREE.Vector3) {
    if (previous.distanceToSquared(eye) < step * step) return;
    previous.copy(eye);
    const outside = Math.hypot(eye.x, eye.z) > BASE_RADIUS * 1.02 + bulbReach + step;
    for (const { lamps, signal, first, count } of bulbs) {
      let visible = 0;
      for (let index = first; !outside && index < first + count; index++) {
        position.fromArray(flares.instanceMatrix.array, index * 16 + 12);
        if (position.distanceToSquared(eye) > (bulbReach + step) ** 2) continue;
        lamps.instanceMatrix.copyAt(visible, flares.instanceMatrix, index);
        lamps.instanceColor!.copyAt(visible, flares.instanceColor!, index);
        signal.copyAt(visible++, flareSignal, index);
      }
      lamps.count = visible;
      lamps.visible = visible > 0;
      if (!visible) continue;
      for (const attribute of [lamps.instanceMatrix, lamps.instanceColor!, signal]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, visible * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  }
  const update = () => {
    selectBulbs(ctx.camera.position);
    spill.update(ctx.uniforms.uReveal.value);
    motion.update();
  };
  update();
  return {
    name: 'lights', object: group, update,
    dispose() {
      for (const child of group.children) {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
        if (child instanceof THREE.InstancedMesh || child instanceof THREE.PointLight) child.dispose();
      }
      wire.material.dispose();
      material.dispose();
      halo.dispose();
      silk.material.dispose();
      pool.material.dispose();
      motion.dispose();
      for (const texture of [glass, braid, glint, dapple]) texture?.dispose();
    },
  };
}
