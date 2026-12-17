import * as THREE from 'three';
import { surfacePoint, TREE_HEIGHT } from '../tree/profile';
import type { Ctx } from '../types';

const sparkFragment = `
  varying vec4 vLight;
  void main() {
    vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
    float radius2 = dot(offset, offset);
    float core = exp2(-17.0 * radius2) + 0.12 * exp2(-4.0 * radius2);
    float flare = vLight.a * max(0.0, 1.0 - radius2) * exp2(-85.0 * offset.x * offset.y);
    gl_FragColor = vec4(vLight.rgb, min(1.0, core + flare));
  }
`;

export function lightPoints(geometry: THREE.BufferGeometry, uniforms: Record<string, THREE.IUniform>, vertexShader: string) {
  return new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader: sparkFragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
}

const dustVertex = `
  uniform float uTime, uWind, uMotion, uReveal, uAtmosphere;
  uniform vec3 uViewport;
  attribute vec3 aSeed;
  varying vec4 vLight;
  void main() {
    float time = uTime * uMotion;
    float age = fract(aSeed.x + time * (0.095 + 0.12 * aSeed.y));
    float phase = 6.283185 * aSeed.z + time * (0.95 + 1.25 * aSeed.x);
    float wake = smoothstep(0.0, 0.22, age) * (1.0 - smoothstep(0.5, 1.0, age));
    vec3 world = position;
    world.y += age * (0.42 + aSeed.z);
    world.xz += age * (0.16 + uWind * 0.26) * vec2(cos(phase), sin(phase * 0.71));
    vec4 center = viewMatrix * vec4(world, 1.0);
    float glint = pow(max(cos(phase * 1.7), 0.0), 12.0) * smoothstep(0.7, 1.0, aSeed.y);
    float lit = smoothstep(0.0, 0.2, uReveal - position.y * 0.16);
    vec3 hue = mix(vec3(1.0, 0.36, 0.095), vec3(1.0, 0.81, 0.45), aSeed.z);
    vLight = vec4(hue * (1.12 + 2.1 * aSeed.y + 3.0 * glint) * wake * lit * uAtmosphere, glint);
    gl_PointSize = clamp((3.0 + aSeed.y * 3.0 + glint * 8.0) * uViewport.z * 9.0 / max(1.0, -center.z), 1.4, 23.0);
    gl_Position = projectionMatrix * center;
  }
`;

export function createDust(ctx: Ctx, uniforms: Record<string, THREE.IUniform>) {
  const count = [280, 640, 1280][ctx.quality.tier];
  const positions = new Float32Array(count * 3);
  const point = new THREE.Vector3();
  for (let index = 0; index < count; index++) {
    surfacePoint(Math.random() ** 1.32, Math.random() * 2 * Math.PI, -0.04 - Math.random() * 0.54, point);
    point.toArray(positions, 3 * index);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
  return lightPoints(geometry, uniforms, dustVertex);
}

const trailVertex = `
  uniform float uTime;
  uniform vec3 uViewport;
  attribute vec4 aLaunch;
  varying vec4 vLight;
  void main() {
    float seed = aLaunch.w;
    float age = clamp((uTime - aLaunch.z) / (0.38 + 0.56 * seed), 0.0, 1.0);
    vec4 center = viewMatrix * vec4(position, 1.0);
    center.xy += (aLaunch.xy * (1.0 - exp(-3.0 * age)) + vec2(0.0, 0.22 * age * age));
    float glint = smoothstep(0.74, 0.99, seed);
    vLight = vec4(mix(vec3(3.0, 0.98, 0.26), vec3(4.6, 3.4, 1.4), glint) * (1.0 - age) * (1.0 - age), glint);
    gl_PointSize = (5.0 + 12.0 * glint) * uViewport.z * (1.0 - 0.7 * age);
    gl_Position = age < 1.0 ? projectionMatrix * center : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export function createTrail(ctx: Ctx, uniforms: Record<string, THREE.IUniform>) {
  const count = [64, 96, 144][ctx.quality.tier];
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const launch = new THREE.BufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
  for (let index = 0; index < count; index++) launch.setZ(index, -2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('aLaunch', launch);
  const points = lightPoints(geometry, uniforms, trailVertex);
  points.material.depthTest = false;
  points.visible = false;

  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const center = new THREE.Vector3(0, TREE_HEIGHT * 0.5, 0);
  const hit = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const previous = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  const delta = new THREE.Vector2();
  let slot = 0, last = -2, active = false;
  const reset = () => { active = false; };
  function paint(event: PointerEvent) {
    if (!event.isPrimary || !uniforms.uMotion.value || uniforms.uAtmosphere.value < 0.8) return;
    const now = ctx.uniforms.uTime.value;
    if (!active || event.type === 'pointerdown' || now - last > 0.22) {
      previous.set(event.clientX, event.clientY);
      active = false;
    }
    delta.set(event.clientX, event.clientY).sub(previous);
    const distance = delta.length();
    if (active && distance < 7) return;
    const steps = Math.min(count, Math.max(1, Math.floor(distance / 7)));
    const bounds = ctx.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    plane.setFromNormalAndCoplanarPoint(ctx.camera.getWorldDirection(normal), center);
    delta.divideScalar(steps);
    for (let step = 0; step < steps; step++) {
      previous.add(delta);
      pointer.set(2 * (previous.x - bounds.left) / bounds.width - 1, 1 - 2 * (previous.y - bounds.top) / bounds.height);
      ray.setFromCamera(pointer, ctx.camera);
      if (!ray.ray.intersectPlane(plane, hit)) continue;
      positions.setXYZ(slot, hit.x, hit.y, hit.z);
      launch.setXYZW(slot, delta.x * 0.005 + (Math.random() - 0.5) * 0.24,
        -delta.y * 0.005 + (Math.random() - 0.25) * 0.23, now, active ? Math.random() : 1);
      slot = (slot + 1) % count;
    }
    active = true;
    last = now;
    positions.needsUpdate = launch.needsUpdate = true;
  }
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  ctx.canvas.addEventListener('pointerdown', paint, options);
  ctx.canvas.addEventListener('pointermove', paint, options);
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) ctx.canvas.addEventListener(type, reset, options);
  return {
    points,
    update() {
      points.visible = ctx.uniforms.uTime.value - last < 0.94 && uniforms.uAtmosphere.value >= 0.8 && !!uniforms.uMotion.value;
    },
    dispose() { listeners.abort(); },
  };
}
