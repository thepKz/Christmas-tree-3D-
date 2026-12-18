import { walkOverview } from '../render/mobileTier.ts';
import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import type { makePrints } from './prints';

function starlight(tier: Tier) {
  const size = 32 << tier;
  const pixels = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) for (let column = 0; column < size; column++) {
    const horizontal = (column + .5) * 2 / size - 1;
    const vertical = (row + .5) * 2 / size - 1;
    const radius = Math.hypot(horizontal, vertical);
    const cross = Math.exp(-60 * Math.min(Math.abs(horizontal), Math.abs(vertical)));
    const halo = Math.exp(-4 * radius);
    const star = .2 * halo + .8 * cross * Math.max(0, 1 - radius) ** 2 + Math.exp(-100 * radius * radius);
    pixels.set([255, 184 + 71 * halo, 86 + 155 * halo, Math.min(255, Math.round(255 * star))], (row * size + column) * 4);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  material.color.setScalar(4.5);
  const sprite = new THREE.Sprite(material);
  sprite.name = 'memory-glint';
  return sprite;
}

export function createSparkle(ctx: Ctx, prints: Awaited<ReturnType<typeof makePrints>>) {
  const { camera, quality, uniforms } = ctx;
  const { frames, motion, sweep } = prints;
  const sprite = starlight(quality.tier);
  const eye = new THREE.Vector3();
  const lastEye = camera.getWorldPosition(new THREE.Vector3());
  const center = new THREE.Vector3();
  const toward = new THREE.Vector3();
  const normal = new THREE.Vector3();
  let selected = -1;
  function update(dt: number, enabled: boolean, reduced: boolean, hover: number) {
    camera.getWorldPosition(eye);
    const speed = eye.distanceTo(lastEye) / Math.max(.001, dt);
    lastEye.copy(eye);
    motion.value = reduced || !quality.tier ? 0 : 1;
    sweep.value = reduced ? 0 : THREE.MathUtils.damp(sweep.value, Math.min(1, speed * 1.8) * (.52 + .24 * quality.tier), 9, dt);
    sprite.visible = false;
    if (!enabled || reduced || uniforms.uReveal.value < .8) return;
    if (walkOverview(ctx) && hover < 0 && eye.lengthSq() > 8**2) return;
    let best = Infinity;
    let index = -1;
    for (let candidate = 0; candidate < frames.length; candidate++) {
      const { frame } = frames[candidate];
      if (!frame.visible) continue;
      frame.getWorldPosition(center);
      const facing = frame.getWorldDirection(normal).dot(toward.subVectors(eye, center).normalize());
      if (facing < .15) continue;
      center.project(camera);
      if (Math.max(Math.abs(center.x), Math.abs(center.y), Math.abs(center.z)) > 1) continue;
      const rank = center.x ** 2 + center.y ** 2 - facing * .32 - (candidate === selected ? .07 : 0);
      if (rank < best || candidate === hover) {
        best = rank;
        index = candidate;
        if (candidate === hover) break;
      }
    }
    selected = index;
    if (index < 0) return;
    const { size, frame } = frames[index];
    const time = uniforms.uTime.value;
    const angle = time * .74;
    const across = Math.cos(angle);
    const up = Math.sin(angle);
    const radius = (across ** 12 + up ** 12) ** (-1 / 12);
    sprite.position.set(across * radius * size.outerWidth / 2, up * radius * size.outerHeight / 2, .027)
      .multiply(frame.scale).applyQuaternion(frame.quaternion).add(frame.position);
    const pulse = .5 + .5 * Math.sin(3.2 * time);
    sprite.scale.setScalar((.083 + .035 * pulse) * frame.scale.x);
    sprite.material.rotation = .12 * time;
    sprite.material.opacity = (.58 + .34 * pulse) * uniforms.uReveal.value;
    sprite.visible = true;
  }
  return { sprite, update };
}
