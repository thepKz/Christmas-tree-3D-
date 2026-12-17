import * as THREE from 'three';
import type { Ctx } from '../types';

const snowfall = `
  uniform float uTime, uWind, uReveal, uMotion, uAtmosphere;
  uniform vec3 uViewport;
  attribute vec4 aSeed;
  varying vec4 vSnow;

  vec3 drift(vec3 seed, float span, float height, float floorY) {
    float time = uTime * uMotion;
    float phase = aSeed.x * 6.283185;
    float sway = time * (0.62 + aSeed.y) + phase;
    vec2 offset = vec2(time * (0.055 + 0.09 * aSeed.y), 0.0)
      + 0.14 * vec2(sin(sway), cos(sway * 0.7))
      + uWind * vec2(0.73 * sin(time * 0.53 + seed.y), 0.29 * cos(sway * 0.54));
    vec2 delta = mod(seed.xz * span + offset - cameraPosition.xz, span) - 0.5 * span;
    float altitude = fract(seed.y - (time * (0.25 + 0.60 * aSeed.z) + floorY) / height);
    vec3 world = vec3(delta.x, altitude * height + floorY, delta.y);
    world.xz += cameraPosition.xz;
    float distanceXZ = length(delta);
    float edge = smoothstep(0.0, 0.08, min(altitude, 1.0 - altitude))
      * (1.0 - smoothstep(0.39, 0.5, distanceXZ / span));
    float canopy = abs(length(world.xz) - max(0.0, 1.78 - 0.43 * world.y));
    float warmth = uReveal * (1.0 - smoothstep(0.1, 1.65, canopy)) * (1.0 - smoothstep(3.7, 5.0, world.y));
    vec3 moon = mix(vec3(0.79, 0.89, 1.0), vec3(0.28, 0.44, 0.67), smoothstep(5.0, 17.0, distanceXZ));
    vSnow = vec4(mix(moon, vec3(1.0, 0.68, 0.36), warmth), edge * uAtmosphere);
    return (viewMatrix * vec4(world, 1.0)).xyz;
  }
`;

const grainVertex = snowfall + `
  varying float vLens;
  void main() {
    vLens = step(1.0, aSeed.w);
    vec3 center = vLens > 0.5 ? drift(position, 6.0, 3.8, cameraPosition.y - 1.9)
                              : drift(position, 39.0, 13.0, 0.0);
    float depth = max(-center.z, 0.25);
    float pixels = 0.5 * uViewport.y * projectionMatrix[1][1] / depth;
    float size = fract(aSeed.w);
    if (vLens > 0.5) {
      float blur = pixels * (0.034 + 0.048 * size);
      gl_PointSize = clamp(blur, 8.0, 64.0);
      vSnow.a *= 0.18 * smoothstep(0.48, 1.35, depth) * (1.0 - 0.6 * smoothstep(22.0, 64.0, blur));
    } else {
      gl_PointSize = clamp(pixels * (0.014 + 0.033 * size * size), 1.5, 9.0);
      vSnow.a *= (0.41 + 0.57 * size) * smoothstep(1.6, 4.0, depth);
    }
    gl_Position = projectionMatrix * vec4(center, 1.0);
  }
`;

const grainFragment = `
  varying vec4 vSnow;
  varying float vLens;
  void main() {
    vec2 point = abs(gl_PointCoord * 2.0 - 1.0);
    float radius2 = dot(point, point);
    float mask = 1.0 - smoothstep(0.04, 0.94, radius2);
    if (vLens > 0.5) {
      float aperture = max(point.x, dot(point, vec2(0.5, 0.866)));
      float lens = mix(radius2, aperture * aperture, 0.28);
      mask = (0.66 + 0.34 * smoothstep(0.1, 0.51, lens)) * (1.0 - smoothstep(0.4, 0.92, lens));
    }
    gl_FragColor = vec4(vSnow.rgb, mask * vSnow.a);
  }
`;

const crystalVertex = snowfall + `
  attribute vec3 aOrigin;
  varying vec2 vUV;
  void main() {
    vec3 center = drift(aOrigin, 14.0, 7.0, max(0.0, cameraPosition.y - 3.5));
    float time = uTime * uMotion;
    float spin = aSeed.x * 6.283185 + time * (aSeed.z - 0.46);
    float lean = 1.15 * sin(spin * 1.7 + time * 0.48 + aSeed.y);
    mat2 turn = mat2(cos(spin), sin(spin), -sin(spin), cos(spin));
    mat2 tilt = mat2(cos(lean), sin(lean), -sin(lean), cos(lean));
    vec3 face = normal;
    face.yz = tilt * face.yz;
    face.xy = turn * face.xy;
    vec3 local = position;
    local.yz = tilt * local.yz;
    local.xy = turn * local.xy;
    float glint = pow(max(0.0, dot(face, vec3(-0.36, 0.48, 0.8))), 32.0);
    vSnow.rgb *= 0.65 + 0.28 * face.z + 0.65 * glint;
    vSnow.a *= 0.88 * smoothstep(1.35, 2.9, -center.z);
    float cell = floor(aSeed.w * 6.0);
    vUV = (vec2(mod(cell, 3.0), floor(cell / 3.0)) + vec2(position.x, -position.y) + 0.5) / vec2(3.0, 2.0);
    gl_Position = projectionMatrix * vec4(center + local * (0.049 + 0.071 * aSeed.y), 1.0);
  }
`;

const crystalFragment = `
  uniform sampler2D uCrystals;
  varying vec4 vSnow;
  varying vec2 vUV;
  void main() {
    vec4 frost = texture2D(uCrystals, vUV);
    gl_FragColor = vec4(min(vec3(1.0), vSnow.rgb * (0.54 + frost.rgb)), vSnow.a * frost.a);
  }
`;

function crystalPlates(count: number) {
  const geometry = new THREE.InstancedBufferGeometry();
  const positions: number[] = [];
  const tip = (index: number) => {
    const angle = index * Math.PI / 6;
    const radius = index % 2 ? 0.49 : 0.44;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, index % 2 ? 0.026 : -0.026];
  };
  for (let facet = 0; facet < 12; facet++) positions.push(0, 0, 0.055, ...tip(facet), ...tip(facet + 1));
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));
  geometry.instanceCount = count;
  return geometry;
}

export function createSnow(ctx: Ctx, uniforms: Record<string, THREE.IUniform>) {
  const tier = ctx.quality.tier;
  const crystals = [64, 144, 280][tier];
  const grains = [2000, 5000, 12000][tier] - crystals;
  const lens = [52, 94, 148][tier];
  const seeds = Float32Array.from({ length: grains * 4 }, Math.random);
  for (let index = 0; index < lens; index++) seeds[index * 4 + 3] += 1;
  const field = new THREE.BufferGeometry();
  field.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: grains * 3 }, Math.random), 3));
  field.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const flurry = new THREE.Points(field, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, vertexShader: grainVertex, fragmentShader: grainFragment,
  }));
  const atlas = new THREE.TextureLoader().load(`${ctx.base}textures/particles/crystals.webp`);
  atlas.flipY = false;
  atlas.colorSpace = THREE.SRGBColorSpace;
  const ice = new THREE.Mesh(crystalPlates(crystals), new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uCrystals: { value: atlas } },
    transparent: true, depthWrite: false, vertexShader: crystalVertex, fragmentShader: crystalFragment,
  }));
  return { flurry, ice, atlas };
}
