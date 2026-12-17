import * as THREE from 'three';
import type { Ctx, Tier } from '../types';

const lantern = [
  [0, -3], [5, -2], [7, 2], [7.6, 10], [8.3, 11], [8.1, 13],
  [6.1, 14], [6.6, 18], [10.4, 24], [11, 29], [10, 34], [7.2, 40], [3.7, 44], [0, 46],
];
const miniature = [
  [0, -3], [6, 1], [7.5, 12], [6, 14], [10.5, 22], [11, 32], [7, 42], [0, 45],
];

// Micro-lights are a few pixels on screen and drowned in bloom: 3 segments x 4 facets = 24 triangles.
const speck = [[0, -3], [7, 6], [9, 20], [0, 32]];

export function bulbGeometry(tier: Tier, seed: boolean) {
  const profile = seed ? speck : tier === 0 ? miniature : lantern;
  const facets = seed ? [4, 4, 4] : [6, 8, 8];
  return new THREE.LatheGeometry(profile.map(([radius, height]) => new THREE.Vector2(radius, height)), facets[tier]);
}

const ignition = `
  uniform float uTime, uReveal;
  attribute vec3 aSignal;
  varying vec3 vPower;

  vec3 radiance() {
    float start = aSignal.x * 0.94;
    float phase = aSignal.y + uTime * aSignal.z;
    float breath = 1.0 + 0.08 * sin(phase) + 0.03 * sin(phase * 1.67);
    return instanceColor * breath * smoothstep(start, start + 0.06, uReveal);
  }
`;

export function bulbMaterial(ctx: Ctx, glass: THREE.Texture | null, braid: THREE.Texture | null) {
  return new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, glassMap: { value: glass }, braidMap: { value: braid } },
    vertexShader: ignition + `
      varying vec3 vNormal, vEye, vProfile;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        vec4 view = frame * vec4(position, 1.0);
        mat3 rotation = mat3(frame) / length(frame[0].xyz);
        vec3 across = cross(normalize(-view.xyz), rotation[1]);
        vProfile = vec3(dot(rotation * position, across), position.y, uv.x);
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
        float rolled = 0.65 + 0.35 * cos((height - 10.5) * 3.14);
        vec3 brass = vec3(0.64, 0.35, 0.112) * (0.14 * rolled + reflection * 0.78);
        float cuff = smoothstep(9.2, 9.7, height);
        vec3 socket = mix(boot, brass + vPower * 0.016, cuff);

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
        crystal += vec3(0.15, 0.24, 0.36) * edge + pins * vec3(0.12, 0.06, 0.02);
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

export function haloMaterial(ctx: Ctx, glint: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, glint: { value: glint } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: ignition + `
      varying vec2 vUv;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        vec4 center = frame * vec4(0.0, 28.0, 0.0, 1.0);
        center.xyz += vec3(position.xy, 11.0) * length(frame[0].xyz);
        vUv = uv;
        vPower = radiance();
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      uniform sampler2D glint;
      varying vec2 vUv;
      varying vec3 vPower;
      void main() {
        float halo = texture2D(glint, vUv).r;
        float gain = mix(0.016, 0.115, smoothstep(0.002, 0.012, fwidth(vUv.x)));
        gl_FragColor = vec4(vPower * halo * gain, 1.0);
      }
    `,
  });
}
