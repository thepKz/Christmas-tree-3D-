import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';

export function instances(count: number, shape: THREE.BufferGeometry = new THREE.PlaneGeometry()) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(shape.index);
  for (const [key, attribute] of Object.entries(shape.attributes)) geometry.setAttribute(key, attribute);
  geometry.instanceCount = count;
  return geometry;
}

export function skyLayers(ctx: Ctx) {
  const group = new THREE.Group();
  const still = { value: false };
  const pixels = { value: ctx.canvas.height };
  const textures: THREE.Texture[] = [];
  const loader = plazaTextures(ctx);

  function texture(name: string, srgb = true) {
    const ready = { value: false };
    const map = loader.load(`${ctx.base}textures/sky/${name}.webp`, () => { ready.value = true; });
    map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    textures.push(map);
    return { atlas: { value: map }, ready };
  }

  function add(name: string, geometry: THREE.BufferGeometry, order: number,
    options: THREE.ShaderMaterialParameters, points = false) {
    const material = new THREE.ShaderMaterial({
      name, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      ...options,
      uniforms: { ...ctx.uniforms, still, pixels, ...options.uniforms },
      vertexShader: `
        uniform float uTime, uWind, uReveal, pixels;
        uniform bool still;
        float fade(float age, float end, float duration) {
          return smoothstep(0.,duration,age) * (1. - smoothstep(end-duration,end,age));
        }
        vec4 distant(vec3 direction) {
          return (projectionMatrix * vec4(mat3(viewMatrix) * direction, 1.)).xyww;
        }
        ${options.vertexShader}`,
    });
    material.forceSinglePass = true;
    const mesh = points ? new THREE.Points(geometry, material) : new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }

  function dispose() {
    group.traverse(child => {
      if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
    textures.forEach(map => map.dispose());
    group.clear();
  }

  return { group, add, texture, still, pixels, dispose, tier: ctx.quality.tier };
}

export type Layers = ReturnType<typeof skyLayers>;

export const ember = `
  varying vec4 radiance;
  void main() {
    vec2 offset = gl_PointCoord * 2. - 1.;
    float radius = dot(offset,offset);
    float glint = exp(-75. * min(offset.x*offset.x,offset.y*offset.y));
    float light = exp(-7. * radius) + (.18 + .26 * glint) * exp(-3.7 * radius);
    gl_FragColor = vec4(radiance.rgb, radiance.a * light);
  }`;
