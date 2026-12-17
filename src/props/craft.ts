import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadGLB } from '../core/gltf';
import type { Ctx, Tier } from '../types';

export type Point = [number, number, number];
export type Paint = {
  color: THREE.ColorRepresentation;
  rough?: number;
  metal?: number;
  light?: number;
  tile?: 'cedar' | 'scarf' | 'silk' | 'bethlehem';
  sway?: (height: number) => number;
};
export const brass: Paint = { color: '#ffca75', metal: .82, rough: .24 };
export const coal: Paint = { color: '#151627', rough: .36, metal: .36 };
export const berry: Paint = { color: '#bb1833', rough: .23, metal: .21 };
export const cedar: Paint = { color: '#fff3cb', tile: 'cedar' };
export const snow: Paint = { color: '#eff7ff', rough: .88 };
export const amber: Paint = { color: '#ffca75', light: 5 };
export const tau = 2 * Math.PI;

const wind = `
  #ifdef USE_INSTANCING
    float phase = instanceMatrix[3].z * .86 + instanceMatrix[3].x;
    float angle = (.024 + .076*uWind) * (sin(1.87*uTime+phase) + .34*sin(2.68*uTime-phase));
    transformed.x += angle * sway;
    transformed.z += .6 * angle * sway;
  #else
    float wave = uTime*2.7 - sway*2.8;
    transformed.x += sway * (.016+.06*uWind) * (sin(wave)+.33*sin(wave*1.7));
    transformed.z += sway * uWind * (.035+.02*cos(wave));
  #endif
`;

const reflect = `
  #include <lights_fragment_end>
  float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * uReveal *
    (vec3(.51,.245,.089) + vec3(.34,.41,.55)*rim);
`;

export async function createFinish(ctx: Ctx) {
  const loader = plazaTextures(ctx).setPath(`${ctx.base}textures/props/`);
  const [map, normalMap] = await Promise.all([
    loader.loadAsync('atelier.webp'), ctx.quality.tier ? loader.loadAsync('relief.webp') : null,
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = ctx.quality.tier ? 4 : 1;
  const material = new THREE.MeshStandardMaterial({ name: 'Christmas atelier', map, normalMap,
    vertexColors: true, side: THREE.DoubleSide, normalScale: new THREE.Vector2(.68, .68) });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, ctx.uniforms);
    shader.vertexShader = `
      attribute vec4 finish;
      varying vec3 surface;
      uniform float uWind, uTime;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      surface = finish.xyz;
      float sway = finish.w;
      ${wind}
    `);
    shader.fragmentShader = `
      varying vec3 surface;
      uniform float uReveal, uTime;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 ink = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb *= mix(vec3(1.), ink, step(.001, vMapUv.x));
    `).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = surface.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = surface.y;')
      .replace('#include <emissivemap_fragment>', `
        float breath = 1. + .055*sin(2.14*uTime) + .018*sin(5.9*uTime);
        totalEmissiveRadiance += diffuseColor.rgb * surface.z * breath * (.05+.95*uReveal);
      `).replace('#include <lights_fragment_end>', reflect);
  };
  return material;
}

export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  readonly sides: number;

  constructor(readonly tier: Tier) { this.sides = [8, 12, 20][tier]; }

  add(shape: THREE.BufferGeometry, paint: Paint, east = 0, height = 0, south = 0) {
    shape.translate(east, height, south);
    if (!shape.attributes.normal) shape.computeVertexNormals();
    const { position, normal, uv } = shape.attributes;
    const tint = new THREE.Color(paint.color);
    const count = position.count;
    const colors = new Float32Array(count * 3);
    const params = new Float32Array(count * 4);
    const coords = new Float32Array(count * 2);
    const tile = paint.tile && { cedar: 0, scarf: 1, silk: 2, bethlehem: 3 }[paint.tile];
    for (let index = 0; index < count; index++) {
      tint.toArray(colors, index * 3);
      params[index*4] = paint.rough ?? .62;
      params[index*4+1] = paint.metal ?? 0;
      params[index*4+2] = paint.light ?? 0;
      params[index*4+3] = paint.sway?.(position.getY(index)) ?? 0;
      if (tile !== undefined && uv) {
        coords[index*2] = (tile % 2) * .5 + (16 + 480 * THREE.MathUtils.clamp(uv.getX(index), 0, 1)) / 1024;
        coords[index*2+1] = (tile < 2 ? .5 : 0) + (16 + 480 * THREE.MathUtils.clamp(uv.getY(index), 0, 1)) / 1024;
      }
    }
    const part = new THREE.BufferGeometry();
    part.setAttribute('position', position);
    part.setAttribute('normal', normal);
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    part.setAttribute('finish', new THREE.BufferAttribute(params, 4));
    part.setAttribute('uv', new THREE.BufferAttribute(coords, 2));
    part.setIndex(shape.index ?? Array.from({ length: count }, (_, index) => index));
    this.parts.push(part);
  }

  box(size: Point, center: Point, paint: Paint, bevel = 0) {
    this.add(bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new THREE.BoxGeometry(...size), paint, ...center);
  }

  oval(size: Point, center: Point, paint: Paint, sides = this.sides) {
    this.add(new THREE.SphereGeometry(1, sides, Math.ceil(sides * .65)).scale(...size), paint, ...center);
  }

  rod(start: Point, end: Point, radius: number, paint: Paint, tip = radius, sides = 6) {
    const direction = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
    const center = new THREE.Vector3(...start).addScaledVector(direction, .5);
    const length = direction.length();
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    this.add(new THREE.CylinderGeometry(tip, radius, length, sides).applyQuaternion(rotation), paint, ...center.toArray());
  }

  tube(points: Point[], radius: number, paint: Paint, segments = 10) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    this.add(new THREE.TubeGeometry(path, segments, radius, this.tier === 2 ? 7 : 5), paint);
  }

  finish() {
    const result = mergeGeometries(this.parts);
    this.parts = [];
    return result;
  }
}

export function disposeMeshes(group: THREE.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  group.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child instanceof THREE.InstancedMesh) resources.add(child);
    resources.add(child instanceof THREE.BatchedMesh ? child : child.geometry);
    for (const mat of [child.material].flat()) {
      resources.add(mat);
      for (const prop of Object.values(mat)) if (prop instanceof THREE.Texture) resources.add(prop);
    }
  });
  for (const resource of resources) resource.dispose();
}

export async function model(ctx: Ctx, name: string, limits: Point, drawLimit: number) {
  if (!limits[ctx.quality.tier]) return;
  const asset = await loadGLB(`${ctx.base}models/${name}.glb`);
  if (!asset) return;
  let triangles = 0, draws = 0;
  asset.scene.updateMatrixWorld();
  asset.scene.traverseVisible(child => {
    if (!(child instanceof THREE.Mesh)) return;
    triangles += (child.geometry.index ?? child.geometry.attributes.position).count / 3;
    draws += child.material instanceof THREE.MeshStandardMaterial ? 1 : Infinity;
  });
  if (triangles && triangles <= limits[ctx.quality.tier] && draws <= drawLimit) return asset.scene;
  disposeMeshes(asset.scene);
}

export function baked(root: THREE.Object3D, ctx: Ctx, pivot?: THREE.Matrix4) {
  const parts: THREE.BufferGeometry[] = [];
  const materials: THREE.MeshStandardMaterial[] = [];
  const height = new THREE.Box3().setFromObject(root,true).max.y;
  root.traverseVisible(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const mat = child.material as THREE.MeshStandardMaterial;
    const scarf = /knit|scarf|fringe/i.test(mat.name);
    if (scarf) {
      mat.emissiveMap = mat.map;
      mat.emissive.set('#ff8a72');
      mat.emissiveIntensity = .25;
    }
    if (mat.name === 'star_glow') mat.emissiveIntensity = 3.94;
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,ctx.uniforms);
      shader.vertexShader = `attribute float sway; uniform float uTime, uWind;\n` +
        shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind}`);
      shader.fragmentShader = `uniform float uTime, uReveal;\n` + shader.fragmentShader
        .replace('#include <lights_fragment_end>', reflect)
        .replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          totalEmissiveRadiance *= (.075+.925*uReveal)*(1.+.059*sin(2.3*uTime));
        `);
    };
    const shape = new THREE.BufferGeometry();
    const source = child.geometry as THREE.BufferGeometry;
    const count = source.attributes.position.count;
    for (const [name, size] of [['position',3],['normal',3],['color',3],['uv',2]] as const) {
      const attr = source.attributes[name];
      const packed = new THREE.BufferAttribute(new Float32Array(count*size),size);
      if (attr) for (let index = 0; index < count; index++) {
        packed.setXY(index,attr.getX(index),attr.getY(index));
        if (size === 3) packed.setZ(index,attr.getZ(index));
      }
      else if (name === 'color') packed.array.fill(1);
      shape.setAttribute(name,packed);
    }
    shape.setIndex(source.index ?? Array.from({length:count},(_,index)=>index));
    shape.applyMatrix4(child.matrixWorld);
    if (pivot) shape.applyMatrix4(pivot);
    const movement = new Float32Array(count);
    if (scarf) for (let index = 0; index < count; index++) {
      movement[index] = THREE.MathUtils.smoothstep(.65-shape.attributes.position.getY(index)/height,0,.23);
    }
    shape.setAttribute('sway',new THREE.BufferAttribute(movement,1));
    parts.push(shape);
    materials.push(mat);
  });
  const geometry = mergeGeometries(parts,true);
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const center = bounds.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, -bounds.min.y, -center.z);
  return new THREE.Mesh(geometry,materials);
}
