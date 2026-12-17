import * as THREE from 'three';
import type { Ctx } from '../types';
import { MEMORY_CLEAR_RADIUS, surfacePoint, TREE_SCALE, type Slot } from '../tree/profile';
import type { LightUniforms } from './motion';

export function lightPool(ctx: Ctx, motion: LightUniforms, dapple: THREE.Texture | null) {
  const geometry = new THREE.RingGeometry(0.38, 3.35, [32, 48, 64][ctx.quality.tier], 6);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, uRhythm: motion.uRhythm, dapple: { value: dapple } },
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 ground;
      void main() {
        ground = position.xy;
        float lift = 0.005 + 0.22 * smoothstep(1.7, 6.0, length(ground));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(ground, lift, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D dapple;
      uniform float uTime, uReveal;
      uniform vec3 uRhythm;
      varying vec2 ground;
      void main() {
        float radius = length(ground);
        float pool = smoothstep(0.38, 1.64, radius) * (1.0 - smoothstep(1.64, 3.34, radius));
        float gold = texture2D(dapple, ground / 6.7 + 0.5).r;
        float pulse = 1.0 + 0.057 * sin(uTime * 1.07 + 3.0 * ground.x - 1.7 * ground.y) + 0.18 * uRhythm.x;
        vec3 spill = vec3(0.18, 0.048, 0.016) + vec3(0.68, 0.30, 0.071) * gold;
        gl_FragColor = vec4(spill * pool * pulse * smoothstep(0.0, 0.34, uReveal), 1.0);
      }
    `,
  });
  const pool = new THREE.Mesh(geometry, material);
  pool.scale.set(TREE_SCALE, TREE_SCALE, 1);
  pool.rotation.x = -Math.PI / 2;
  pool.name = 'Dappled snow under the tree';
  return pool;
}

export function lightSilk(ctx: Ctx, motion: LightUniforms, frames: Slot[]) {
  const tier = ctx.quality.tier;
  const strands = tier === 2 ? 3 : 2;
  const segments = [144, 240, 360][tier];
  const positions = [], bands = [], indices = [];
  const point = new THREE.Vector3();
  for (let strand = 0; strand < strands; strand++) {
    for (let index = 0; index <= segments; index++) {
      const along = index / segments;
      const phase = along * 15.3 + strand * 2.15;
      const angle = 15.3 * along + 2.4 + [0, 0.29, 3.2][strand] + 0.21 * Math.sin(phase);
      const height = 0.042 + 0.91 * along + 0.027 * Math.sin(phase * 1.25);
      surfacePoint(height, angle, -0.09 - 0.061 * Math.sin(phase * 1.7), point);
      let clearance = 1;
      for (const frame of frames) {
        clearance = Math.min(clearance, THREE.MathUtils.smoothstep(
          point.distanceTo(frame.position), MEMORY_CLEAR_RADIUS + 0.075 * TREE_SCALE, MEMORY_CLEAR_RADIUS + 0.26 * TREE_SCALE,
        ));
      }
      const start = positions.length / 3;
      const width = [0.046, 0.028, 0.034][strand] * TREE_SCALE * (1 - 0.45 * along);
      for (const side of [-1, 1]) {
        positions.push(point.x, point.y + side * width, point.z);
        bands.push(along, side, strand, clearance);
      }
      if (index < segments) indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('band', new THREE.Float32BufferAttribute(bands, 4));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, uRhythm: motion.uRhythm },
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uReveal, uWind;
      attribute vec4 band;
      varying vec4 vBand;
      void main() {
        float phase = 29.0 * band.x + 1.8 * band.z - 0.69 * uTime;
        vec3 bent = position;
        bent.y += (0.015 + 0.026 * uWind) * sin(phase) * ${TREE_SCALE.toFixed(2)};
        bent.xz *= 1.0 + 0.019 * cos(phase * 0.7);
        float start = 0.9 * band.x * (2.0 - band.x);
        vBand = band;
        vBand.w *= smoothstep(start, start + 0.1, uReveal) * smoothstep(0.0, 0.07, min(band.x, 1.0 - band.x));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(bent, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uRhythm;
      varying vec4 vBand;
      void main() {
        float phase = vBand.x * 39.0 + vBand.z * 2.17 - uTime * 1.18;
        float crest = 0.5 + 0.5 * cos(phase);
        float glimmer = pow(crest, 9.0);
        float across = vBand.y - 0.21 * sin(phase * 1.25);
        float pixel = max(0.075, fwidth(across) * 0.6);
        float core = exp2(-2.0 * across * across / (pixel * pixel)) * min(1.0, 0.16 / pixel);
        float fringe = exp2(-55.0 * pow(abs(across + 0.39), 2.0));
        vec3 silk = mix(vec3(1.0, 0.17, 0.13), vec3(1.0, 0.59, 0.16), 0.5 + 0.5 * sin(phase * 0.47));
        vec3 veil = silk * (core * (1.3 + 3.4 * glimmer) + 0.27 * exp2(-5.0 * across * across));
        veil += vec3(0.47, 0.27, 0.65) * fringe * (0.16 + 0.51 * glimmer);
        float energy = (0.44 + 0.53 * crest + 0.18 * uRhythm.x) * (1.0 - 0.22 * vBand.z);
        gl_FragColor = vec4(veil * (vBand.w * energy * (1.0 - smoothstep(0.72, 1.0, abs(vBand.y)))), 1.0);
      }
    `,
  });
  material.forceSinglePass = true;
  const silk = new THREE.Mesh(geometry, material);
  silk.name = 'Streaming gold and rose silk';
  return silk;
}
