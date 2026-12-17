import * as THREE from 'three';
import type { Ctx } from '../types';
import { shape, vertexShader, fragmentShader } from './shaders';

type Shape = typeof shape[keyof typeof shape];
type Options = {
  vector?: THREE.Vector3; angle?: number; delay?: number; tint?: THREE.Color; energy?: number;
};

export function batch(ctx: Ctx) {
  const capacity = [48, 112, 176][ctx.quality.tier];
  const stride = 16;
  const values = new Float32Array(capacity * stride);
  const buffer = new THREE.InstancedInterleavedBuffer(values, stride).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0], 3));
  geometry.setIndex([0,1,2, 2,3,0]);
  for (const [index, name] of ['origin','motion','style','dye'].entries()) {
    geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, index * 4));
  }
  geometry.instanceCount = 0;
  const ready = { value: false };
  const atlas = new THREE.TextureLoader().load(`${ctx.base}textures/vfx/frost.webp`, () => { ready.value = true; });
  atlas.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, atlas: { value: atlas }, ready }, defines: shape,
    vertexShader, fragmentShader, transparent: true, depthWrite: false, premultipliedAlpha: true,
    side: THREE.DoubleSide, forceSinglePass: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'vfx';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 6;
  const time = ctx.uniforms.uTime;
  const still = new THREE.Vector3(), white = new THREE.Color(1,1,1);
  let dirty = false;

  function emit(kind: Shape, point: THREE.Vector3, duration: number, size: number,
    { vector = still, angle = 0, delay = 0, tint = white, energy = 1 }: Options = {}) {
    if (geometry.instanceCount >= capacity) return;
    const offset = geometry.instanceCount++ * stride;
    point.toArray(values, offset);
    values[offset + 3] = time.value + delay;
    vector.toArray(values, offset + 4);
    values[offset + 7] = duration;
    values[offset + 8] = kind;
    values[offset + 9] = size;
    values[offset + 10] = angle;
    values[offset + 11] = Math.random() * Math.PI * 2;
    tint.toArray(values, offset + 12);
    values[offset + 15] = energy;
    dirty = true;
  }

  function update() {
    let count = 0;
    for (let index = 0; index < geometry.instanceCount; index++) {
      const offset = index * stride;
      if (time.value >= values[offset + 3] + values[offset + 7]) continue;
      if (count !== index) {
        values.copyWithin(count * stride, offset, offset + stride);
        dirty = true;
      }
      count++;
    }
    geometry.instanceCount = count;
    mesh.visible = count > 0;
    if (dirty && count) buffer.needsUpdate = true;
    dirty = false;
  }
  function clear() {
    geometry.instanceCount = 0;
    mesh.visible = false;
  }
  return { emit, update, clear, mesh, dispose() {
    clear();
    mesh.removeFromParent();
    geometry.dispose(); material.dispose(); atlas.dispose();
  } };
}
