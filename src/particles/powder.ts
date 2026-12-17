import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { BASE_RADIUS, GARLAND_TURNS, TREE_HEIGHT, TRUNK_HEIGHT } from '../tree/profile';

const powderVertex = `
  uniform float uTime, uReveal, uWind;
  uniform vec3 uViewport;
  attribute vec4 aLaunch;
  attribute vec2 aSeed;
  varying vec4 vPowder;
  void main() {
    float elapsed = uTime - aLaunch.w;
    float life = 0.62 + 0.48 * aSeed.x;
    if (elapsed < 0.0 || elapsed >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }
    float drag = 2.6 + 3.7 * aSeed.x;
    float travel = (1.0 - exp(-drag * elapsed)) / drag;
    vec3 world = position + aLaunch.xyz * travel;
    world.y -= (elapsed - travel) * 8.2 / drag;
    world.xz += (elapsed - travel) * (0.13 + 0.28 * uWind)
      * vec2(0.65 + sin(elapsed * 5.0 + aSeed.y * 6.28), aSeed.y - 0.5);
    vec4 center = viewMatrix * vec4(world, 1.0);
    float height = clamp((world.y - ${TRUNK_HEIGHT}) / ${TREE_HEIGHT - TRUNK_HEIGHT}, 0.0, 1.0);
    float turn = (height - 0.03) / 0.94 * ${GARLAND_TURNS.toFixed(1)} - atan(world.z, world.x) / 6.283185;
    float wire = abs(fract(turn + 0.5) - 0.5);
    float canopy = abs(length(world.xz) / ${BASE_RADIUS} - (1.0 - height));
    float warmth = smoothstep(0.0, 0.15, uReveal - 0.85 * height)
      * (1.0 - smoothstep(0.06, 0.44, canopy)) * (1.0 - smoothstep(0.03, 0.61, wire));
    float age = elapsed / life;
    float sparkle = pow(max(0.0, cos(aSeed.y * 12.56 + elapsed * 10.0)), 16.0);
    vec3 ice = mix(vec3(0.64, 0.82, 1.12), vec3(2.35, 1.27, 0.48), warmth);
    float alpha = smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.32, 1.0, age));
    vPowder = vec4(ice * (0.88 + 1.45 * sparkle), alpha * smoothstep(0.0, 0.11, world.y));
    float pixels = 0.5 * uViewport.y * projectionMatrix[1][1] / max(0.1, -center.z);
    gl_PointSize = clamp((0.012 + 0.034 * aSeed.y) * pixels, 2.1 * uViewport.z, 8.0 * uViewport.z);
    gl_Position = projectionMatrix * center;
  }
`;

const powderFragment = `
  varying vec4 vPowder;
  void main() {
    vec2 offset = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(offset, offset);
    float mask = 0.72 * exp2(-7.0 * radius2) + 0.28 * (1.0 - smoothstep(0.0, 1.0, radius2));
    gl_FragColor = vec4(vPowder.rgb, mask * vPowder.a);
  }
`;

export function createPowder(ctx: Ctx, uniforms: Record<string, THREE.IUniform>) {
  const capacity = [56, 84, 120][ctx.quality.tier];
  const count = capacity * 3;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const launch = new THREE.BufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
  for (let index = 0; index < count; index++) launch.setW(index, -2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('aLaunch', launch);
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count * 2 }, Math.random), 2));
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, vertexShader: powderVertex, fragmentShader: powderFragment,
  }));
  points.visible = false;
  let slot = 0, until = -1;
  function shake(event: Event) {
    if (!uniforms.uMotion.value) return;
    const { point, strength } = (event as CustomEvent<BusEvents['tree:touch']>).detail;
    const force = THREE.MathUtils.clamp(strength, 0, 1);
    const grains = Math.round(40 + (capacity - 40) * force);
    const now = ctx.uniforms.uTime.value;
    const radial = Math.atan2(point.z, point.x);
    for (let offset = 0; offset < capacity; offset++) {
      const index = slot + offset;
      if (offset >= grains) {
        launch.setW(index, -2);
        continue;
      }
      const angle = radial + (Math.random() - 0.5) * 3.65;
      const speed = (0.55 + Math.random() * 1.1) * (0.55 + force);
      const directionX = Math.cos(angle);
      const directionZ = Math.sin(angle);
      const slip = 0.025 + 0.095 * Math.random();
      const delay = Math.random() * 0.16;
      positions.setXYZ(index, point.x + slip * directionX, point.y - 0.38 * delay + 0.035 * Math.random(), point.z + slip * directionZ);
      launch.setXYZW(index, directionX * speed, (Math.random() - 0.56) * speed, directionZ * speed, now + delay);
    }
    positions.needsUpdate = launch.needsUpdate = true;
    slot = (slot + capacity) % count;
    until = now + 1.26;
  }
  ctx.bus.addEventListener('tree:touch', shake);
  return {
    points,
    update() {
      if (!uniforms.uMotion.value) until = -1;
      points.visible = ctx.uniforms.uTime.value < until;
    },
    dispose() { ctx.bus.removeEventListener('tree:touch', shake); },
  };
}
