import * as THREE from 'three';
import type { Ctx } from '../types';
import { randomSequence } from './assets';

export function snowVeil(ctx: Ctx) {
  const random = randomSequence(2312);
  const tier = ctx.quality.tier;
  const count = [2100, 5200, 8200][tier];
  const field = new THREE.BufferGeometry();
  field.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, random), 3));
  const material = new THREE.ShaderMaterial({
    name: 'Spindrift', transparent: true, depthWrite: false,
    uniforms: { ...ctx.uniforms, density: { value: 0 }, pixels: { value: 1 }, shear: { value: 0 } },
    vertexShader: `
      uniform float uTime, uWind, uReveal, density, pixels, shear;
      varying vec4 frost;
      varying vec2 axis;
      void main() {
        float size = fract(dot(position,vec3(17.8,39.1,8.2)));
        float phase = position.x * 6.283185 + uTime * (.53 + .64 * position.z);
        float speed = .55 + .57 * fract(dot(position.xz, vec2(37.1, 9.8)));
        vec2 drift = uTime * vec2(.38 * speed, .1) + vec2(shear + .17 * sin(phase), .22 * cos(phase));
        vec2 delta = mod(22. * position.xz + drift - cameraPosition.xz, 22.) - 11.;
        float floorY = max(0., cameraPosition.y - 5.);
        float height = mod(12. * position.y - speed * uTime - floorY, 12.);
        vec3 world = vec3(cameraPosition.x + delta.x, height + floorY, cameraPosition.z + delta.y);
        vec4 eye = viewMatrix * vec4(world, 1.);
        float depth = max(.5, -eye.z);
        float edge = smoothstep(0., .85, min(height, 12. - height)) * (1. - smoothstep(8., 11., length(delta)));
        float alpha = smoothstep(1.8, 3.8, depth) * edge * density;
        float warm = uReveal * (1. - smoothstep(3., 7., length(world.xz)));
        vec3 light = mix(vec3(.68,.84,1.), vec3(1.,.72,.43), warm);
        frost = vec4(light, alpha * (.43 + .49 * size));
        vec2 fall = (mat3(viewMatrix) * vec3(.75 * uWind + .14 * cos(phase), -speed, .1)).xy;
        axis = fall * inversesqrt(max(.001, dot(fall, fall)));
        gl_PointSize = clamp(pixels * projectionMatrix[1][1] * (.017 + .039 * size * size) / depth, 2., 9.);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec4 frost;
      varying vec2 axis;
      void main() {
        vec2 point = vec2(gl_PointCoord.x, 1. - gl_PointCoord.y) * 2. - 1.;
        float side = point.x * axis.y - point.y * axis.x;
        float grain = 1. - smoothstep(.04, 1., dot(point, point) + 1.6 * side * side);
        gl_FragColor = vec4(frost.rgb, frost.a * grain);
      }`,
  });
  const veil = new THREE.Points(field, material);
  veil.name = 'snow/spindrift';
  veil.frustumCulled = veil.visible = false;
  veil.renderOrder = 9;
  return veil;
}

export function weatherLayers(ctx: Ctx, clear: THREE.IUniform<number>) {
  const { scene, uniforms } = ctx;
  const steady = { value: uniforms.uWind.value };
  const restores = new Set<() => void>();
  const curtains = new Map<THREE.ShaderMaterial, boolean>();
  let dawn = false;
  let snowLayers = 0;

  function bind(layer: THREE.Object3D) {
    if (!(layer instanceof THREE.Points || layer instanceof THREE.Mesh)) return;
    const material = layer.material;
    if (!(material instanceof THREE.ShaderMaterial)) return;
    const original = material.uniforms;
    const snow = original.uAtmosphere && original.uViewport && layer.geometry.attributes.aSeed?.itemSize === 4
      && material.vertexShader.includes('vSnow');
    const curtain = (layer.name === 'Lụa cực quang' || layer.name === 'Lụa trên mái làng')
      && original.uWind === uniforms.uWind;
    if (!snow && !curtain) return;
    const adapted = { ...original };
    if (snow) {
      snowLayers++;
      adapted.uAtmosphere = { get value() { return original.uAtmosphere.value * (1 - clear.value); } };
    }
    if (curtain) {
      adapted.uWind = steady;
      curtains.set(material, material.visible);
      if (dawn) material.visible = false;
    }
    material.uniforms = adapted;
    const parent = layer.parent;
    function restore() {
      if (curtain) {
        material.visible = curtains.get(material)!;
        curtains.delete(material);
      }
      if (material.uniforms === adapted) material.uniforms = original;
      if (snow) snowLayers--;
      parent?.removeEventListener('removed', restore);
      layer.removeEventListener('removed', restore);
      restores.delete(restore);
    }
    restores.add(restore);
    parent?.addEventListener('removed', restore);
    layer.addEventListener('removed', restore);
  }

  function watch(root: THREE.Object3D, depth: number) {
    function attach({ child }: { child: THREE.Object3D }) {
      bind(child);
      if (depth > 0 && child instanceof THREE.Group) watch(child, depth - 1);
    }
    root.addEventListener('childadded', attach);
    function stop() {
      root.removeEventListener('childadded', attach);
      root.removeEventListener('removed', stop);
      restores.delete(stop);
    }
    root.addEventListener('removed', stop);
    restores.add(stop);
  }

  function attach({ child }: { child: THREE.Object3D }) {
    if (!(child instanceof THREE.Group)) return;
    child.children.forEach(bind);
    if (child.name === 'santa') watch(child, 1);
  }
  scene.addEventListener('childadded', attach);
  for (const child of scene.children) attach({ child });
  return {
    hasSnow: () => snowLayers > 0,
    setDawn(active: boolean) {
      dawn = active;
      for (const [material, visible] of curtains) material.visible = visible && !dawn;
    },
    dispose() {
      scene.removeEventListener('childadded', attach);
      for (const restore of restores) restore();
    },
  };
}
