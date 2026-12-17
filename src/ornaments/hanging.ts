import { Raycaster, Vector2, Vector3, type Object3D } from 'three';
import type { BusEvents, Ctx } from '../types';
import { MEMORY_CLEAR_RADIUS, memorySlots, ornamentSlots, surfaceNormal, surfacePoint, TREE_HEIGHT, TREE_SCALE, TRUNK_HEIGHT } from '../tree/profile';
import { radial } from './surface';

export function layout(count: number, ribbons: Vector3[], memories: number) {
  const frames = memorySlots(memories);
  const vignette = ['gingerbread', 'round', 'nutcracker', 'bow'] as const;
  const featured = [1.79, 2.01, 2.25, 1.56].flatMap((level, street) => vignette.map((kind, index) => {
    const angle = (street + 1) * Math.PI / 2 + [0.221, -0.01, -0.22, 0.32][index];
    const height = level + [-0.04, 0.18, -0.065, 0.82][index];
    const fraction = (height + 0.266 - TRUNK_HEIGHT) / (TREE_HEIGHT - TRUNK_HEIGHT);
    return { position: surfacePoint(fraction, angle, 0.02), angle, h: fraction, normal: surfaceNormal(fraction, angle), kind };
  }));
  const scatter = ornamentSlots(count * 5).map(slot => ({ ...slot, kind: null }));
  const candidates = [...featured, ...scatter].map(({ position, angle, normal, h: height, kind }) => {
    const scale = kind ? 1.91 : 1.6 * (1.08 - 0.27 * height + 0.13 * Math.sin(angle * 4.19));
    const yaw = Math.PI / 2 - angle;
    const pivot = position.clone().add(radial(yaw, 0.158 * scale, 0));
    const center = pivot.clone();
    center.y -= 0.145 * scale;
    return { position, pivot, normal, center, scale, yaw, kind, distance: Infinity };
  }).filter(({ position, center }) => frames.every(frame =>
    position.distanceTo(frame.position) >= MEMORY_CLEAR_RADIUS &&
    center.distanceTo(frame.position) >= MEMORY_CLEAR_RADIUS + 0.075 * TREE_SCALE) &&
    ribbons.every(sample => center.distanceToSquared(sample) > (0.145 * TREE_SCALE) ** 2));

  const selected = [];
  for (let index = 0; index < count; index++) {
    const slot = candidates[index]?.kind ? candidates[index] :
      candidates.reduce((best, current) => best.distance >= current.distance ? best : current);
    selected.push(slot);
    for (const candidate of candidates) {
      const spacing = candidate.center.distanceToSquared(slot.center) / (candidate.scale + slot.scale) ** 2;
      candidate.distance = Math.min(candidate.distance, spacing);
    }
  }
  return selected;
}

export interface Chime {
  target: Object3D;
  normal: Vector3;
  pitch: number;
  strike: number;
  amplitude: number;
}

export function listen(ctx: Ctx, chimes: Chime[]) {
  const { canvas, interactive, camera } = ctx;
  const ray = new Raycaster();
  const center = new Vector3();
  const reach = 0.6 * TREE_SCALE;
  function ripple(event: Event) {
    const { point, strength } = (event as CustomEvent<BusEvents['tree:touch']>).detail;
    if (!(strength > 0)) return;
    for (const chime of chimes) {
      const distance = chime.target.getWorldPosition(center).distanceTo(point);
      if (distance >= reach) continue;
      chime.strike = ctx.uniforms.uTime.value;
      chime.amplitude = 0.43 * Math.min(1, strength) * (1 - distance / reach);
    }
  }
  const byTarget = new Map(chimes.map(chime => [chime.target, chime]));
  interactive.push(...byTarget.keys());
  const start = new Vector2(), pointer = new Vector2();
  let tracking = -1;

  function press(event: PointerEvent) {
    tracking = event.isPrimary && event.button === 0 ? event.pointerId : -1;
    start.set(event.clientX, event.clientY);
  }

  function move(event: PointerEvent) {
    pointer.set(event.clientX, event.clientY);
    if (pointer.distanceToSquared(start) > 64) tracking = -1;
  }

  function cancel() { tracking = -1; }

  function release(event: PointerEvent) {
    move(event);
    if (tracking !== event.pointerId) return;
    cancel();
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(interactive, false)[0];
    const chime = hit && byTarget.get(hit.object);
    if (!chime || ray.ray.direction.dot(chime.normal) > 0.04) return;
    ctx.emit('tree:touch', { point: chime.target.getWorldPosition(new Vector3()), strength: 1 });
    chime.amplitude = 0.43 + 0.026 * Math.abs(event.clientX - start.x);
    ctx.emit('ornament:tap', { object: chime.target, pitch: chime.pitch });
  }

  ctx.bus.addEventListener('tree:touch', ripple);
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('pointerup', release);
  return () => {
    ctx.bus.removeEventListener('tree:touch', ripple);
    canvas.removeEventListener('pointerdown', press);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointercancel', cancel);
    canvas.removeEventListener('pointerup', release);
    for (let index = interactive.length - 1; index >= 0; index--) {
      if (byTarget.has(interactive[index])) interactive.splice(index, 1);
    }
  };
}
