import { Vector3 } from 'three';
import type { Ctx } from '../types';
import { layout } from '../village/layout';
import type { Moment } from './visit';
import { snowPath, type Spot } from './path';

export function footprints(ctx: Ctx, root: HTMLElement, signal: AbortSignal) {
  const { camera, world, quality } = ctx;
  const attic = layout(quality.tier).find(site => site.kind === 'house_06' && site.center.lengthSq() < 24 ** 2);
  const doorstep = attic && new Vector3(0, 0, attic.depth / 2 + 1.1).applyMatrix4(attic.matrix);
  const layer = document.createElement('div');
  layer.className = 'gs-tracks';
  layer.setAttribute('aria-hidden', 'true');
  root.prepend(layer);
  const steps = Array.from({ length: [5, 7, 9][quality.tier] }, () => {
    const decal = document.createElement('i');
    layer.append(decal);
    return { decal, center: new Vector3(), right: new Vector3(), heel: new Vector3() };
  });
  const origin = new Vector3(Infinity, 0, 0);
  const lastView = camera.matrixWorld.clone();
  const lastProjection = camera.projectionMatrix.clone();
  let width = 0, height = 0;
  window.addEventListener('resize', () => { width = 0; }, { signal });
  const center = new Vector3(), across = new Vector3(), heel = new Vector3();
  let count = 0, colliders = -1;
  let previous: Moment | null = null;
  let path: ReturnType<typeof snowPath> | undefined;
  let goal: Spot | undefined;
  let stop = 0;

  function aim(next: Moment | null) {
    previous = next;
    colliders = world.colliders.length;
    origin.x = Infinity;
    goal = undefined;
    if (next === 'attic') {
      goal = doorstep;
      stop = .4;
    } else if (next === 'santa') {
      const host = world.colliders.find(item => item.tag === 'santa' && item.kind === 'circle' && item.r === .48);
      if (host?.kind === 'circle') goal = { x: host.x + 1.35, z: host.z };
      stop = 1;
    } else if (next === 'letter' || next === 'dance') {
      goal = { x: 0, z: 0 };
      stop = next === 'dance' ? 5.3 : 3.9;
    }
    path = goal && stop < 2 ? snowPath(world, goal) : undefined;
  }

  function plant(position: Vector3, target: Spot) {
    origin.copy(position);
    count = 0;
    let east = origin.x, south = origin.z;
    const cameraRight = camera.matrixWorld.elements;
    let shift = 0;
    while (count < steps.length) {
      const remaining = Math.hypot(target.x - east, target.z - south);
      if (remaining < stop + .35) break;
      const via = path && remaining > 1.3 ? path({ x: east, z: south }) : target;
      if (!via) break;
      const yaw = Math.atan2(via.x - east, via.z - south);
      const forward = Math.sin(yaw), depth = Math.cos(yaw);
      if (!count) shift = Math.max(0, 1 - Math.abs(cameraRight[0] * forward + cameraRight[2] * depth) * 2.2) * .73;
      const stride = count ? .63 : .9;
      east += stride * forward;
      south += stride * depth;
      const side = count % 2 ? .115 : -.115;
      const step = steps[count];
      const ground = (out: Vector3, offset: number, along: number) => {
        const across = east - depth * (side + offset) + forward * along + shift * cameraRight[0];
        const down = south + forward * (side + offset) + depth * along + shift * cameraRight[2];
        out.set(across, world.groundHeight(across, down) + .025, down);
      };
      ground(step.center, 0, 0);
      ground(step.right, .135, 0);
      ground(step.heel, 0, -.225);
      count++;
    }
  }

  return (next: Moment | null) => {
    const player = ctx.player;
    if (previous !== next || colliders !== world.colliders.length) aim(next);
    if (!goal || !player?.active) {
      if (!layer.hidden) layer.hidden = true;
      return;
    }
    const feet = player.position;
    if (origin.distanceToSquared(feet) > .58 ** 2) plant(feet, goal);
    else if (width && lastView.equals(camera.matrixWorld) && lastProjection.equals(camera.projectionMatrix)) return;
    lastView.copy(camera.matrixWorld);
    lastProjection.copy(camera.projectionMatrix);
    if (!width) {
      width = innerWidth;
      height = innerHeight;
    }
    if (layer.hidden !== !count) layer.hidden = !count;
    if (!count) return;
    const halfWidth = width / 2, halfHeight = height / 2;
    for (const [index, step] of steps.entries()) {
      const { decal } = step;
      center.copy(step.center).project(camera);
      const hide = index >= count || center.z > 1 || center.z < -1 || Math.abs(center.x) > 1 || Math.abs(center.y) > 1;
      const visibility = hide ? 'hidden' : '';
      if (decal.style.visibility !== visibility) decal.style.visibility = visibility;
      if (hide) continue;
      across.copy(step.right).project(camera).sub(center);
      heel.copy(step.heel).project(camera).sub(center);
      const screenX = (1 + center.x) * halfWidth, screenY = (1 - center.y) * halfHeight;
      const matrix = [across.x * halfWidth / 16, -across.y * halfHeight / 16, heel.x * halfWidth / 25,
        -heel.y * halfHeight / 25, screenX - 16, screenY - 25];
      decal.style.transform = 'matrix(' + matrix.map(value => value.toFixed(4)).join(',') + ')';
    }
  };
}
