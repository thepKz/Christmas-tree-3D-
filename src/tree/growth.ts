import { MathUtils, Vector3 } from 'three';
import type { Tier } from '../types';
import { lampAt, seeded, Sprigs, Surface } from './foliage';
import * as profile from './profile';

const TAU = 2 * Math.PI;
const up = new Vector3(0, 1, 0);
const TREE_HEIGHT = profile.TREE_HEIGHT / profile.TREE_SCALE;
const TRUNK_HEIGHT = profile.TRUNK_HEIGHT / profile.TREE_SCALE;
const MEMORY_CLEAR_RADIUS = profile.MEMORY_CLEAR_RADIUS / profile.TREE_SCALE;
const radiusAt = (height: number) => profile.radiusAt(height * profile.TREE_SCALE) / profile.TREE_SCALE;

function spine(height: number) {
  const lean = 0.043 * Math.sin(height * Math.PI / TREE_HEIGHT);
  return new Vector3(lean * Math.sin(height * 1.68), height, lean * Math.cos(height * 1.27));
}

function exposure(point: Vector3) {
  const radius = radiusAt(point.y);
  return radius > 0 ? Math.min(1, Math.sqrt(point.x ** 2 + point.z ** 2) / radius) : 1;
}

function sweep(surface: Surface, path: Vector3[], sides: number, thickness: number, kind: 'trunk' | 'limb' | 'snow') {
  const axis = new Vector3(), lateral = new Vector3(), vertical = new Vector3();
  const last = path.length - 1;
  const trunk = kind === 'trunk', snow = kind === 'snow';
  let distance = 0;
  for (let ring = 0; ring <= last; ring++) {
    const point = path[ring], along = ring / last;
    const previous = path[Math.max(0, ring - 1)];
    distance += previous.distanceTo(point);
    axis.subVectors(path[Math.min(ring + 1, last)], previous).normalize();
    lateral.set(1, 0, 0);
    if (!trunk && Math.abs(axis.y) < 0.999) lateral.crossVectors(axis, up).normalize();
    vertical.crossVectors(axis, lateral).normalize();
    const flare = trunk ? Math.exp(-point.y * 9) : 0;
    const shade = trunk ? 0.43 + 0.4 * Math.exp(-point.y * 2) : 0.33 + 0.67 * exposure(point);
    const radius = thickness * (snow ? Math.pow(Math.sin(Math.PI * along) + 0.003, 0.48)
      : trunk ? 1 - 0.985 * point.y / TREE_HEIGHT : 1 - 0.88 * along);
    lampAt(point, surface.lamps);
    const light = surface.lamps.length - 4;
    for (let side = 0; side <= sides; side++) {
      const angle = TAU * side / sides + (trunk ? 0.47 * point.y : 0);
      const furrow = trunk ? Math.cos(angle * 6 + point.y * 1.6 + 0.72 * Math.sin(angle * 3)) : 0;
      const drift = snow ? 0.91 + 0.17 * Math.sin(along * 15 + angle * 2) + 0.12 * Math.cos(angle * 3 - along * 23) : 1;
      const width = radius * (drift + 0.065 * furrow + flare * (0.85 + 0.66 * furrow));
      const across = Math.cos(angle), lift = Math.sin(angle);
      const normalX = lateral.x * across + vertical.x * lift;
      const normalY = lateral.y * across + vertical.y * lift;
      const normalZ = lateral.z * across + vertical.z * lift;
      const index = surface.positions.length / 3;
      surface.positions.push(point.x + width * normalX, point.y + width * normalY * (snow ? 0.43 : 1), point.z + width * normalZ);
      surface.normals.push(normalX, normalY * (snow ? 1.48 : 1) + flare * 0.75, normalZ);
      if (!snow) surface.texcoords.push(side / sides * (trunk ? 1.85 : Math.max(0.1, thickness * 13)), distance * 2.2);
      const tone = snow ? 0.74 + 0.24 * normalY : shade * (1 + 0.12 * furrow);
      surface.colors.push(tone, tone, tone);
      if (side) {
        surface.lamps.push(surface.lamps[light], surface.lamps[light + 1], surface.lamps[light + 2], surface.lamps[light + 3]);
        if (ring) surface.indices.push(index - sides - 2, index - sides - 1, index, index - sides - 2, index, index - 1);
      }
    }
  }
}

function sample(path: Vector3[], along: number) {
  const scaled = (path.length - 1) * along;
  const index = Math.min(path.length - 2, Math.floor(scaled));
  return new Vector3().lerpVectors(path[index], path[index + 1], scaled - index);
}

export function grow(tier: Tier, memories: number) {
  const wood = new Surface(), snow = new Surface();
  const sprays = new Sprigs(), shoots = new Sprigs(), tufts = new Sprigs();
  const mantle = new Sprigs(), winter = seeded(61224);
  const slots = profile.memorySlots(memories);
  for (const slot of slots) slot.position.divideScalar(profile.TREE_SCALE);
  const offset = new Vector3();
  const random = seeded(241224), tint = seeded(1225), frost = seeded(762), fringe = seeded(305);
  const span = TREE_HEIGHT - TRUNK_HEIGHT;

  function fit(point: Vector3, backing = false) {
    point.y = MathUtils.clamp(point.y, TRUNK_HEIGHT + 0.076, TREE_HEIGHT);
    const radial = Math.sqrt(point.x * point.x + point.z * point.z);
    const limit = radiusAt(point.y) * 0.999;
    if (radial > limit) {
      point.x *= limit / radial;
      point.z *= limit / radial;
    }
    for (const slot of slots) {
      if (Math.abs(slot.position.y - point.y) > MEMORY_CLEAR_RADIUS + 0.12) continue;
      offset.subVectors(point, slot.position);
      const depth = offset.dot(slot.normal);
      const clearance = backing ? MathUtils.clamp(-0.26 * offset.y - 0.004, 0.008, 0.062) : 0.19;
      if (depth < -clearance) continue;
      const distance = Math.sqrt(Math.max(0, offset.lengthSq() - depth * depth));
      const inset = 1 - MathUtils.smoothstep(distance, 0.247, MEMORY_CLEAR_RADIUS + 0.098);
      point.addScaledVector(slot.normal, -inset * (depth + clearance));
    }
    return point;
  }

  function sprig(start: Vector3, end: Vector3, roll: number, narrow = false, snowy = false) {
    const length = end.distanceTo(start);
    const width = Math.min(narrow ? 0.117 : 0.336, length * (narrow ? 0.349 : 0.83));
    const skirt = 1.58 * (Math.min(start.y, end.y) - TRUNK_HEIGHT);
    const outer = radiusAt(end.y);
    const margin = outer - Math.sqrt(end.x * end.x + end.z * end.z);
    const maxWidth = (tier ? 0.19 : 0.119) + Math.max(0, margin) * 1.6;
    const nearFrame = slots.some(slot => {
      if (Math.abs(slot.position.y - end.y) > length + MEMORY_CLEAR_RADIUS) return false;
      const depth = Math.max(
        offset.subVectors(start, slot.position).dot(slot.normal),
        offset.subVectors(end, slot.position).dot(slot.normal),
      );
      const distanceSq = Math.min(start.distanceToSquared(slot.position), end.distanceToSquared(slot.position));
      return depth + width * 0.55 > -0.014 && distanceSq < (MEMORY_CLEAR_RADIUS + 0.18) ** 2;
    });
    const variation = snowy ? winter : tint;
    const shade = (0.23 + 0.83 * exposure(end) ** 1.6) * (0.74 + 0.39 * variation());
    const batch = snowy ? mantle : narrow ? shoots : sprays;
    const breadth = Math.min(nearFrame ? 0.082 : maxWidth, 0.044 + outer * 0.74, skirt, width * (0.9 + variation() * 0.22));
    batch.add(start, end, breadth, roll, shade);
  }

  function snowFan(path: Vector3[], angle: number, side: number, reach: number) {
    const start = sample(path, 0.79 + 0.105 * winter());
    const heading = angle + side * (0.68 + 0.51 * winter());
    const length = Math.min(0.48, reach * 0.49) * (0.74 + 0.33 * winter());
    const tip = fit(start.clone().addScaledVector(new Vector3(Math.cos(heading), winter() * 0.38 - 0.19, Math.sin(heading)), length));
    if (start.distanceTo(tip) < 0.105) return;
    const joint = start.clone().lerp(tip, 0.52);
    joint.y -= 0.06 * length;
    const stem = [start, joint, tip];
    sweep(wood, stem, 3, 0.0105, 'limb');
    const count = [3, 4, 5][tier];
    for (let fork = 0; fork < count; fork++) {
      const root = sample(stem, 0.13 + fork * 0.49 / count);
      const sign = fork % 2 ? -side : side;
      const bend = heading + sign * (0.59 + 0.52 * winter());
      const direction = new Vector3(Math.cos(bend), winter() * 0.69 - 0.48, Math.sin(bend));
      const end = fork === count - 1 ? tip : fit(root.clone().addScaledVector(direction, length * (0.54 + 0.31 * winter())));
      sprig(root, end, sign * (0.17 + 0.45 * winter()), false, true);
    }
  }

  function terminal(start: Vector3, end: Vector3, roll: number) {
    const length = end.distanceTo(start);
    if (length < 0.04) return;
    const base = end.clone().lerp(start, Math.min(1, 0.131 / length));
    tufts.add(base, end, 0, roll, 0.36 + 0.61 * exposure(end));
  }

  function drift(path: Vector3[], start: number, end: number, width: number) {
    const steps = [4, 6, 9][tier];
    const cap: Vector3[] = [];
    for (let step = 0; step <= steps; step++) {
      const along = step / steps;
      const point = sample(path, MathUtils.lerp(start, end, along));
      point.y += width * (0.43 + 0.12 * Math.cos(10 * along));
      point.x += width * 0.12 * Math.sin(7 * along);
      cap.push(point);
    }
    sweep(snow, cap, [5, 7, 9][tier], width, 'snow');
  }

  const trunk = [0, 0.038, 0.089, 0.17, 0.29, 0.43].map(spine);
  for (let ring = 1; ring <= 18; ring++) trunk.push(spine(0.43 + (TREE_HEIGHT - 0.46) * ring / 18));
  sweep(wood, trunk, [18, 24, 32][tier], 0.102, 'trunk');

  function growFork(path: Vector3[], angle: number, size: number, fork: number, count: number) {
    const side = fork % 2 === 0 ? 1 : -1;
    const along = 0.185 + (fork + random() * 0.8) * 0.705 / count;
    const start = sample(path, along);
    const heading = angle + side * (1.15 - along * 0.62 + random() * 0.32);
    const reach = size * (1.13 - 0.62 * along) * (0.79 + 0.34 * random());
    const lift = reach * (random() * 0.62 - 0.22 + along * 0.25);
    const end = fit(start.clone().add(new Vector3(Math.cos(heading) * reach, lift, Math.sin(heading) * reach)));
    const twig = [start];
    const joints = tier === 2 ? 1 : 0;
    for (let step = 1; step <= joints; step++) {
      const fraction = step / (joints + 1);
      const joint = start.clone().lerp(end, fraction);
      joint.y -= reach * 0.115 * Math.sin(Math.PI * fraction);
      twig.push(fit(joint));
    }
    twig.push(end);
    if (tier === 2 || reach > .31) sweep(wood, twig, 3, 0.005 + reach * 0.006, 'limb');
    const roll = side * (random() * 1.48 - 0.8);
    sprig(start, end, roll);
    const cross = sample(twig, 0.27 + 0.37 * random());
    const azimuth = heading - side * (0.61 + random() * 0.75);
    const length = Math.min(0.26, reach * (0.38 + random() * 0.38));
    const bud = fit(cross.clone().add(new Vector3(Math.cos(azimuth) * length, length * (random() - 0.31), Math.sin(azimuth) * length)));
    if (fork % [8, 2, 1][tier] === 0) sweep(wood, [cross, bud], 3, 0.0036, 'limb');
    sprig(cross, bud, roll + side * 0.7, fork % 3 === 0);
    if (tier > 0 || along > 0.58) sprig(sample(twig, 0.34), end, roll + 1.38, true);
    if (along > [0.72, 0.52, 0.41][tier]) terminal(twig[twig.length - 2], end, roll);
    if (frost() < 0.018 && reach > 0.34 && along > 0.3) drift(twig, 0.15, 0.78, 0.04 + frost() * 0.027);
  }

  const whorls = 17;
  for (let whorl = 0; whorl < whorls; whorl++) {
    const level = whorl / (whorls - 1);
    const phase = whorl * 2.39996 + 0.42 * random();
    const limbs = Math.round(15 - level * 10);
    const center = TRUNK_HEIGHT + 0.17 + level * (span - 0.39) + 0.05 * (random() - 0.5);
    for (let limb = 0; limb < limbs; limb++) {
      const angle = phase + (limb + 0.34 * (random() - 0.5)) * TAU / limbs;
      const height = center + (random() - 0.5) * 0.17;
      const reach = radiusAt(height) * (limb % 4 === 2 ? 0.78 + 0.1 * random() : 0.915 + 0.085 * random());
      const end = fit(new Vector3(reach * Math.cos(angle), height, reach * Math.sin(angle)));
      const base = spine(center + 0.255 - level * 0.39 + (random() - 0.5) * 0.073);
      const curve = reach * (random() - 0.5) * 0.148;
      const sag = 0.046 + reach * (0.056 + 0.061 * random());
      const steps = [4, 5, 9][tier];
      const path = [base];
      for (let step = 1; step < steps; step++) {
        const along = step / steps;
        const arch = Math.sin(Math.PI * along);
        const joint = base.clone().lerp(end, along);
        joint.x -= curve * arch * Math.sin(angle);
        joint.z += curve * arch * Math.cos(angle);
        joint.y -= sag * arch * (0.5 + along);
        path.push(fit(joint));
      }
      path.push(end);
      sweep(wood, path, [3, 3, 6][tier], 0.007 + reach * 0.012, 'limb');
      const forks = 2 * Math.round(6 - 4 * level);
      for (let fork = 0; fork < forks; fork++) growFork(path, angle, Math.min(0.59, 0.082 + reach * 0.41), fork, forks);
      for (let section = tier < 2 ? 1 : 0; section < 4; section++) {
        sprig(sample(path, 0.12 + section * 0.19), sample(path, 0.43 + section * 0.19), random() * 1.88 - 0.94);
      }
      sprig(sample(path, 0.77), end, 1.36, true);
      terminal(path[steps - 1], end, angle * 0.23);
      if (reach > 0.21) {
        snowFan(path, angle, limb % 2 ? -1 : 1, reach);
        if (tier && reach > 0.44) snowFan(path, angle, limb % 2 ? 1 : -1, reach);
      }
      const fans = (tier === 2 ? 4 : 2) + (level > 0.5 ? 1 : 0);
      for (let fan = 0; fan < fans; fan++) {
        const side = fan % 2 ? -1 : 1;
        const root = sample(path, 0.715 + fan * 0.051 + 0.05 * fringe());
        const crown = fan === fans - 1 && level > 0.5;
        const lift = (0.076 + 0.15 * fringe()) * (fan === 2 && !crown ? -0.52 : 1);
        const heightTip = Math.min(TREE_HEIGHT - 0.04, height + lift);
        const out = radiusAt(heightTip) * (0.955 + 0.044 * fringe());
        const reachSide = Math.min(1.18, (0.2 + 0.19 * fringe()) / Math.max(0.08, out));
        const heading = angle + side * reachSide * (crown ? 0.4 : 1);
        const fanTip = fit(new Vector3(out * Math.cos(heading), heightTip, out * Math.sin(heading)));
        sprig(root, fanTip, side * (0.74 + 0.77 * fringe()));
      }
      if (frost() < 0.16 && reach > 0.39) drift(path, 0.41 + frost() * 0.18, 0.72 + frost() * 0.16, 0.053 + frost() * 0.042);
    }
  }
  for (let leader = 0; leader < 21; leader++) {
    const height = TREE_HEIGHT - 0.52 + leader * 0.024;
    const angle = leader * 2.39996;
    const reach = radiusAt(height) * 0.9;
    const start = spine(height - 0.15);
    const end = fit(new Vector3(Math.cos(angle) * reach, height, Math.sin(angle) * reach));
    sprig(start, end, angle * 0.16, true);
    terminal(start, end, 0.7);
  }
  const tip = spine(TREE_HEIGHT - 0.003);
  for (const roll of [0, 1.57]) sprig(spine(TREE_HEIGHT - 0.16), tip, roll, true);
  terminal(spine(TREE_HEIGHT - 0.12), tip, 0);

  const lining = new Surface();
  const columns = [24, 24, 40][tier], rings = [24, 34, 51][tier];
  for (let ring = 0; ring <= rings; ring++) {
    const level = ring / rings;
    const center = TRUNK_HEIGHT + 0.12 + (span - 0.21) * level;
    const spread = MathUtils.smoothstep(level, 0, 0.1) * (1 - MathUtils.smoothstep(level, 0.9, 1));
    for (let side = 0; side <= columns; side++) {
      const angle = TAU * side / columns + 0.035 * Math.sin(ring * 1.71);
      const ridge = Math.sin(angle * 7 + ring * 2.1) + 0.5 * Math.cos(angle * 5 - ring * 1.23);
      const height = center + 0.018 * ridge;
      const radius = radiusAt(height) * (0.36 + spread * (0.578 + 0.009 * ridge));
      const point = fit(new Vector3(radius * Math.cos(angle), height, radius * Math.sin(angle)), true);
      const shade = (0.58 + 0.104 * ridge) * (0.5 + 0.5 * spread);
      const top = lining.positions.length / 3, bottom = top - columns - 1;
      lining.positions.push(point.x, point.y, point.z);
      lining.normals.push(-Math.cos(angle), -0.32, -Math.sin(angle));
      lining.colors.push(shade, shade, shade);
      lining.texcoords.push(7 * side / columns, level * 4.2);
      lampAt(point, lining.lamps);
      if (side && ring) lining.indices.push(bottom - 1, top, top - 1, bottom - 1, bottom, top);
    }
  }
  return { wood, snow, sprays, shoots, tufts, lining, mantle };
}
