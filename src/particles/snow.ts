import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import { BASE_RADIUS, TREE_HEIGHT, TRUNK_HEIGHT } from '../tree/profile';
import type { Ctx } from '../types';

const snowfall = `
  uniform float uTime, uWind, uReveal, uMotion, uAtmosphere;
  uniform vec3 uViewport;
  attribute vec4 aSeed;
  varying vec4 vSnow;

  vec3 drift(vec3 seed, float span, float height, float floorY, float speed) {
    float time = uTime * uMotion * speed;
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
    float heightFraction = clamp((world.y - ${TRUNK_HEIGHT}) / ${TREE_HEIGHT - TRUNK_HEIGHT}, 0.0, 1.0);
    float canopy = abs(length(world.xz) / ${BASE_RADIUS} - (1.0 - heightFraction));
    float warmth = uReveal * (1.0 - smoothstep(0.06, 1.0, canopy)) * (1.0 - smoothstep(0.88, 1.19, world.y / ${TREE_HEIGHT}));
    vec3 moon = mix(vec3(0.79, 0.89, 1.0), vec3(0.28, 0.44, 0.67), smoothstep(5.0, 17.0, distanceXZ));
    vSnow = vec4(mix(moon, vec3(1.0, 0.68, 0.36), warmth), edge * uAtmosphere);
    return (viewMatrix * vec4(world, 1.0)).xyz;
  }
`;

const grainVertex = snowfall + `
  varying float vLens;
  void main() {
    vLens = step(1.0, aSeed.w);
    vec3 center = vLens > 0.5 ? drift(position, 6.0, 3.8, cameraPosition.y - 1.9, 0.28)
                              : drift(position, 39.0, 13.0, 0.0, 0.83);
    float depth = max(-center.z, 0.25);
    float pixels = 0.5 * uViewport.y * projectionMatrix[1][1] / depth;
    float size = fract(aSeed.w);
    if (vLens > 0.5) {
      float blur = pixels * (0.034 + 0.048 * size);
      gl_PointSize = clamp(blur, 9.0 * uViewport.z, 45.0 * uViewport.z);
      vSnow.a *= 0.16 * smoothstep(0.48, 1.35, depth) * (1.0 - 0.6 * smoothstep(22.0, 64.0, blur / uViewport.z));
    } else {
      gl_PointSize = clamp(pixels * (0.014 + 0.033 * size * size), max(1.5, 1.35 * uViewport.z), 7.0 * uViewport.z);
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
  varying vec3 vUV;
  varying vec2 vPlate;

  vec3 foreground(float time) {
    float depth = 1.4 + 2.1 * aOrigin.z;
    float breeze = time * (0.42 + 0.37 * aSeed.x) + 6.283185 * aSeed.z;
    vec2 parallax = vec2(viewMatrix[2][0], viewMatrix[1][2]) / depth;
    vec2 offset = vec2(0.012 * time + 0.06 * sin(breeze) + 0.09 * uWind * sin(0.51 * breeze),
      -time * (0.04 + 0.043 * aSeed.z) + 0.015 * cos(breeze) - 0.12 * cameraPosition.y);
    vec2 frame = 2.0 * fract(aOrigin.xy + offset + parallax) - 1.0;
    float fade = 1.0 - smoothstep(0.85, 1.0, max(abs(frame.x), abs(frame.y)));
    float veil = smoothstep(0.24, 0.76, length(frame));
    vSnow = vec4(0.81, 0.97, 1.24, fade * (0.39 + 0.45 * veil) * uAtmosphere);
    return vec3(frame * depth / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -depth);
  }

  void main() {
    float time = uTime * uMotion;
    bool nearLens = aSeed.w >= 1.0;
    vec3 center = nearLens ? foreground(time) : drift(aOrigin, 14.0, 7.0, max(0.0, cameraPosition.y - 3.5), 0.52);
    float scale = 0.049 + 0.071 * aSeed.y;
    if (nearLens) {
      float diameter = mix(16.0, 38.0, 1.0 - aOrigin.z) * (0.9 + 0.28 * aSeed.y);
      scale = diameter * uViewport.z * (-2.0 * center.z) / (uViewport.y * projectionMatrix[1][1]);
    } else {
      vSnow.a *= 0.86 * smoothstep(1.7, 3.4, -center.z);
    }
    float spin = aSeed.x * 6.283185 + time * (aSeed.z - 0.46);
    float lean = (nearLens ? 0.78 : 1.15) * sin(spin * 1.7 + time * 0.48 + aSeed.y);
    mat2 turn = mat2(cos(spin), sin(spin), -sin(spin), cos(spin));
    mat2 tilt = mat2(cos(lean), sin(lean), -sin(lean), cos(lean));
    vec3 face = normal;
    face.yz = tilt * face.yz;
    face.xy = turn * face.xy;
    vec3 local = position;
    local.yz = tilt * local.yz;
    local.xy = turn * local.xy;
    float glint = pow(max(0.0, dot(face, vec3(-0.36, 0.48, 0.8))), 32.0);
    vSnow.rgb *= 0.69 + 0.32 * face.z + 1.8 * glint;
    vSnow.rgb += vec3(0.64, 0.40, 0.18) * glint * uReveal;
    float columns = nearLens ? 2.0 : 3.0;
    float cell = floor(fract(aSeed.w) * 2.0 * columns);
    vPlate = vec2(position.x, -position.y);
    vUV.xy = (vec2(mod(cell, columns), floor(cell / columns)) + vPlate + 0.5) / vec2(columns, 2.0);
    vUV.z = nearLens ? 1.0 : 0.0;
    gl_Position = projectionMatrix * vec4(center + local * scale, 1.0);
  }
`;

const crystalFragment = `
  uniform sampler2D uCrystals, uStellar;
  varying vec4 vSnow;
  varying vec3 vUV;
  varying vec2 vPlate;
  void main() {
    vec4 frost = vUV.z > 0.5 ? texture2D(uStellar, vUV.xy) : texture2D(uCrystals, vUV.xy);
    float halo = 0.12 * (1.0 - smoothstep(0.0, 0.18, dot(vPlate, vPlate)));
    float opacity = min(1.0, 1.36 * frost.a + halo);
    gl_FragColor = vec4(vSnow.rgb * (0.78 + 0.78 * frost.rgb), vSnow.a * opacity);
  }
`;

function crystalPlates(count: number, foreground: number) {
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
  const origins = Float32Array.from({ length: count * 3 }, Math.random);
  const seeds = Float32Array.from({ length: count * 4 }, Math.random);
  for (let index = 0; index < foreground; index++) {
    origins[3 * index] = (index + Math.random()) / foreground;
    origins[3 * index + 1] = (index * 0.618 + Math.random() / foreground) % 1;
    seeds[4 * index + 3] = 1 + (index % 4 + 0.5) / 4;
  }
  geometry.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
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
  const loader = plazaTextures(ctx);
  const atlas = loader.load(`${ctx.base}textures/particles/crystals.webp`);
  const stellar = loader.load(`${ctx.base}textures/particles/stellar.webp`);
  for (const texture of [atlas, stellar]) {
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  const ice = new THREE.Mesh(crystalPlates(crystals, [10, 13, 16][tier]), new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uCrystals: { value: atlas }, uStellar: { value: stellar } },
    transparent: true, depthWrite: false, vertexShader: crystalVertex, fragmentShader: crystalFragment,
  }));
  return { flurry, ice, atlas, stellar };
}
