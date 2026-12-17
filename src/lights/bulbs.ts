import * as THREE from 'three';
import { TREE_SCALE } from '../tree/profile';
import type { Ctx, Tier } from '../types';
import type { LightUniforms } from './motion';

const lantern = [
  [0, -3], [5, -2], [7, 2], [7.6, 10], [8.3, 11], [8.1, 13],
  [6.1, 14], [6.6, 18], [10.4, 24], [11, 29], [10, 34], [7.2, 40], [3.7, 44], [0, 46],
];
const miniature = [
  [0, -3], [6, 1], [7.5, 12], [6, 14], [10.5, 22], [11, 32], [7, 42], [0, 45],
];

const speck = [[0, -3], [7, 6], [9, 20], [0, 32]];

export function bulbGeometry(tier: Tier, seed: boolean) {
  const profile = seed ? speck : tier === 0 ? miniature : lantern;
  const facets = seed ? 4 : tier === 0 ? 6 : 8;
  const geometry = new THREE.LatheGeometry(profile.map(([radius, height]) => new THREE.Vector2(radius, height)), facets);
  const stride = (profile.length - 1) * 6;
  const indices = Array.from(geometry.index!.array);
  geometry.setIndex(indices.filter((_, index) => index % stride >= 3 && index % stride < stride - 3));
  return geometry;
}

export const bulbReach = 3.4;

const ignition = `
  uniform float uTime, uReveal;
  uniform vec4 uTouch, uWave;
  uniform vec3 uRhythm;
  attribute vec3 aSignal;
  varying vec3 vPower;

  vec3 radiance() {
    float start = aSignal.x * 0.94;
    float phase = aSignal.y + uTime * aSignal.z;
    float breath = 1.0 + 0.065 * sin(phase) + 0.022 * sin(phase * 1.67);
    float chase = 0.17 * (1.0 - smoothstep(0.0, 0.16, abs(aSignal.x - uRhythm.y)));
    float ripple = 0.0;
    if (uWave.y > 0.0) {
      float travel = abs(aSignal.x - uTouch.w) + uWave.z * distance(instanceMatrix[3].xyz, uTouch.xyz);
      ripple = uWave.y * (1.0 - smoothstep(0.0, uWave.w, abs(travel - uWave.x)));
    }
    vec3 gold = dot(instanceColor, vec3(0.331, 1.112, 0.112)) * vec3(1.0, 0.59, 0.12);
    float glimmer = smoothstep(0.12, 0.98, cos(aSignal.y + uRhythm.z));
    vec3 light = instanceColor + gold * (chase + ripple + uRhythm.x * (0.12 + 1.48 * glimmer));
    return light * breath * smoothstep(start, start + 0.06, uReveal);
  }
`;

export function bulbMaterial(ctx: Ctx, motion: LightUniforms, glass: THREE.Texture | null, braid: THREE.Texture | null) {
  return new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, ...motion, glassMap: { value: glass }, braidMap: { value: braid } },
    vertexShader: ignition + `
      varying vec3 vNormal, vEye, vProfile;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        vec4 view = frame * vec4(position, 1.0);
        float size = length(frame[0].xyz);
        mat3 rotation = mat3(frame) / size;
        vec3 across = cross(normalize(-view.xyz), rotation[1]);
        float height = size < ${0.0008 * TREE_SCALE} ? position.y * (46.0 / 32.0) : position.y;
        vProfile = vec3(dot(rotation * position, across), height, uv.x);
        vNormal = rotation * normal;
        vEye = -view.xyz;
        vPower = radiance();
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform sampler2D glassMap, braidMap;
      varying vec3 vPower, vNormal, vEye, vProfile;

      void main() {
        vec3 eye = normalize(vEye);
        vec3 facet = normalize(vNormal);
        float facing = clamp(dot(facet, eye), 0.0, 1.0);
        vec3 right = normalize(vec3(eye.z, 0.0, -eye.x));
        vec3 up = cross(eye, right);
        vec2 capture = vec2(dot(right, facet), dot(up, facet));
        vec3 reflection = texture2D(glassMap, capture * 0.497 + 0.5).rgb;
        float height = vProfile.y;
        float lateral = abs(vProfile.x);
        float pixel = max(0.15, fwidth(height) + 0.4 * fwidth(lateral));
        float detail = 1.0 - smoothstep(0.6, 6.0, pixel);
        vec3 fabric = texture2D(braidMap, vec2(vProfile.z, height / 42.0)).rgb;
        float flute = 0.82 + detail * 0.18 * cos(87.9646 * vProfile.z);
        vec3 boot = (vec3(0.003, 0.014, 0.011) + 0.46 * fabric) * flute;
        float rolled = 0.65 + detail * 0.35 * cos((height - 10.5) * 3.14);
        float knurl = 0.5 + 0.5 * cos(175.9292 * vProfile.z + 2.6 * height);
        vec3 brass = vec3(0.64, 0.35, 0.112) * (0.24 * rolled + reflection * 0.78);
        brass += vec3(0.45, 0.24, 0.068) * detail * pow(rolled, 6.0) * (0.32 + 0.68 * knurl);
        float cuff = smoothstep(9.2, 9.7, height);
        vec3 socket = mix(boot, brass + vPower * 0.008, cuff);

        float crown = smoothstep(13.0, 24.0, height) * (1.0 - smoothstep(32.0, 46.0, height));
        float twist = (height - 20.5) * 2.4;
        float strand = abs(vProfile.x - 2.2 * cos(twist));
        float slope = 5.28 * sin(twist);
        float wire = strand * inversesqrt(1.0 + slope * slope);
        float turns = 1.0 - smoothstep(0.10, 0.10 + pixel * 0.7, wire);
        float coil = turns * smoothstep(20.0, 21.0, height) * (1.0 - smoothstep(36.0, 37.0, height)) * detail;
        float pins = (1.0 - smoothstep(0.14, 0.14 + pixel, abs(lateral - 2.2)))
          * (1.0 - smoothstep(20.0, 21.0, height)) * detail;
        float edge = (1.0 - facing) * (1.0 - facing);
        vec3 crystal = vec3(0.009, 0.018, 0.032) + reflection * (0.64 + 0.30 * edge);
        vec3 opal = mix(vec3(0.09, 0.37, 0.46), vec3(0.46, 0.17, 0.39), smoothstep(0.25, 0.86, edge));
        crystal += opal * edge + (pins + 0.56 * coil) * vec3(0.18, 0.092, 0.031);
        float gleam = smoothstep(0.965, 1.0, dot(facet, vec3(-0.45, 0.62, 0.642)));
        crystal += vec3(0.46, 0.61, 0.73) * gleam * gleam * detail;
        float glow = exp2(-0.074 * lateral * lateral);
        float body = mix(0.46 + 0.48 * crown, 0.009 + (0.026 + 0.12 * glow) * crown, detail);
        float emitter = body * (1.0 - 0.92 * edge) * smoothstep(13.0, 20.0, height);
        float rim = detail * 0.07 * smoothstep(0.35, 0.94, edge);
        crystal += vPower * mix(emitter + rim, 1.0, coil) + coil * vPower.r * vec3(0.0, 0.28, 0.42);
        gl_FragColor = vec4(mix(socket, crystal, smoothstep(13.0, 14.0, height)), 1.0);
      }
    `,
  });
}

export function haloMaterial(ctx: Ctx, motion: LightUniforms, glint: THREE.Texture | null, diameter: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, ...motion, glint: { value: glint } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: ignition + `
      varying vec2 vUv;
      varying vec3 vAxis;
      varying float impostor;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        impostor = smoothstep(2.42, ${bulbReach}, length(frame[3].xyz));
        float size = length(frame[0].xyz);
        bool seed = size < ${0.0008 * TREE_SCALE};
        vec4 center = frame * vec4(0.0, seed ? 20.0 : 28.0, 0.0, 1.0);
        center.xyz += vec3(position.xy, 11.0) * size;
        vAxis = vec3(frame[1].xy / size, seed ? .74 : 1.);
        vUv = uv;
        vPower = radiance() * (seed ? 0.66 : 1.0);
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      uniform sampler2D glint;
      varying float impostor;
      varying vec3 vAxis;
      varying vec2 vUv;
      varying vec3 vPower;
      void main() {
        vec2 lens = 2.0 * vUv - 1.0;
        float radiusSq = dot(lens, lens);
        float halo = 0.061 * exp2(-6.5 * radiusSq) + 0.14 * exp2(-55.0 * radiusSq) + 0.8 * texture2D(glint, vUv).r;
        float gain = mix(0.008, 0.125, smoothstep(0.002, 0.017, fwidth(vUv.x)));
        vec2 offset = lens * ${diameter / 2}.0;
        float along = clamp(dot(offset, vAxis.xy) / max(.001, dot(vAxis.xy, vAxis.xy)), -6., 7.);
        float width = 10. * vAxis.z;
        float filterSize = max(width, .55 * fwidth(offset.x));
        float radius = length(offset - vAxis.xy * along) / filterSize;
        float core = .8 * impostor * pow(width / filterSize, 2.) * (1. - smoothstep(.22, 1.22, radius));
        float closeGain = mix(0.57, 1.0, impostor);
        gl_FragColor = vec4(vPower * (core + halo * gain * closeGain * (1.0 - smoothstep(0.64, 1.0, radiusSq))), 1.0);
      }
    `,
  });
}
