import { CatmullRomCurve3, Color } from 'three';
import type { Tier } from '../types';
import { bronze, gold, pale, point, radial, Surface, turn, white } from './surface';

export function hanger(tier: Tier) {
  const metal = new Surface();
  const crimps = tier === 2 ? 8 : 7;
  metal.lathe(crimps * 2, [
    [0, -4.8], [1.35, -4.8, pale], [1.58, -5.1], [1.49, -5.4, bronze], [1.82, -6.55, pale],
  ], gold, (position, angle, row) => {
    if (row < 3) return;
    const flute = Math.cos(crimps * angle);
    position.x *= 1 + 0.087 * flute;
    position.z *= 1 + 0.087 * flute;
    if (row === 4) position.y -= 0.32 * flute;
  });
  const sides = tier === 2 ? 4 : 3;
  metal.wire([point(0, 0, -18), point(0, 0, -1.5)], 0.126, 1, sides, gold);
  metal.wire([point(0, 0, -1.5), point(0, 0.8, -0.6), point(0, 0.65, 0.65),
    point(0, -0.45, 0.68), point(0, -0.63, -0.29), point(0, -0.1, -0.56)], 0.126, tier === 2 ? 9 : 8, sides, gold);
  metal.wire([point(0, -0.55, 0), point(0, -3.83, 0)], 0.068, 1, 3, pale);
  metal.wire([point(-0.8, -4.9, 0), point(-0.67, -4, 0), point(0, -3.68, 0),
    point(0.67, -4, 0), point(0.8, -4.9, 0)], 0.12, 6, sides, pale);
  return metal.finish();
}

export type Glass = 'round' | 'drop' | 'onion' | 'fluted';

export function bauble(shape: Glass, tier: Tier) {
  const blown = new Surface();
  const sides = [16, 18, 22][tier];
  if (shape === 'drop') {
    blown.lathe(sides, [
      [0, 0], [1.34, -0.1], [1.55, -2], [2.6, -4.45], [4.75, -8], [5.82, -10.6],
      [6, -12], [5.69, -13.95], [4.58, -15.86], [2.6, -17.34], [0, -17.93],
    ], white);
  } else if (shape === 'onion') {
    blown.lathe(sides, [
      [0, 0], [1.33, -0.1], [1.55, -1.55], [2.65, -2.85], [5.7, -4.6], [6.98, -6.15],
      [7.2, -7.55], [6.79, -9.1], [5.45, -10.65], [2.6, -12.45], [1.42, -13.75],
      [1.13, -14.9], [2, -15.95], [1.9, -17], [0.75, -18.3], [0, -20.25],
    ], white);
  } else {
    const fluted = shape === 'fluted';
    const ribs = [6, 7, 9][tier];
    const rings = [10, 11, 13][tier];
    blown.grid(fluted ? ribs * 4 : sides, rings, (across, down) => {
      const arc = down * Math.PI, angle = (across - 0.5) * turn;
      const flute = fluted ? Math.cos((angle - 0.82 * down) * ribs) * Math.sin(arc) : 0;
      const radius = (fluted ? 6.82 : 7.85) * Math.sin(arc) * (1 + 0.105 * flute);
      const tint = white.clone().multiplyScalar((0.96 + 0.04 * flute) * (down < 0.1 ? 0.58 : 1));
      return [radial(angle, radius, (Math.cos(arc) - 1) * (fluted ? 9 : 7.8)), tint];
    }, true);
  }
  return blown.finish();
}

export function icicle(tier: Tier) {
  const crystal = new Surface();
  crystal.lathe(10 + tier * 2, [
    [0, 0], [1.35, -0.2], [2.66, -1.85], [3.01, -3.45], [2.44, -6.3], [2.04, -9.7],
    [1.58, -12.55], [1.27, -15.7], [0.97, -18.2], [0.57, -20.6], [0, -23.6],
  ], new Color(0xcce7ff), (position, angle) => {
    const ridge = 1 + 0.19 * Math.cos((5 + tier) * angle);
    position.copy(radial(angle - position.y * 0.17, Math.hypot(position.x, position.z) * ridge, position.y));
  });
  return crystal.finish();
}

export function bell(tier: Tier) {
  const shell = new Surface();
  const shadow = new Color(0x4f2b19);
  shell.lathe([14, 16, 20][tier], [
    [0, 0], [2, -0.2], [3.88, -1.18], [4.66, -2.86], [4.95, -5.55], [5.58, -7.72],
    [6.3, -8.58, pale], [6.46, -8.92, bronze], [7.12, -9.41], [7.5, -9.7, pale],
    [7.5, -10.24], [6.9, -10.35, pale], [6.2, -9.88, bronze], [4, -6.4, shadow], [0, -4.2, shadow],
  ], gold);
  shell.lathe(8 + tier * 2, [[0, -4.1], [0.4, -5], [0.4, -9.28], [1.45, -10.25],
    [1.45, -11.52], [0, -12.4]], pale);
  return shell.finish();
}

export function candy(tier: Tier) {
  const mint = new Surface();
  const path = [point(-3.8, -8.2, 0)];
  for (let step = 0; step <= 8; step++) {
    const angle = Math.PI * step / 8;
    path.push(point(-3.8 * Math.cos(angle), 3.8 * Math.sin(angle) - 5, 0));
  }
  path.push(point(3.8, -10, 0), point(3.8, -20, 0));
  mint.wire(path, 1.48, 18 + tier * 3, 8 + tier, white, true);
  return mint.finish();
}

export function pinecone(tier: Tier) {
  const cone = new Surface();
  const umber = new Color(0x46251c), chestnut = new Color(0x915331);
  cone.lathe(9, [[0, 0], [2.5, -0.9], [4.58, -5.25], [4.15, -9.8], [2.8, -13], [0, -15]], umber);
  const rows = tier + 6, count = tier + 7;
  for (let row = 0; row < rows; row++) {
    const progress = row / (rows - 1), height = -13.9 + 13 * progress;
    const width = 1.5 + 3.38 * Math.sin(Math.PI * progress * 0.88);
    for (let index = 0; index < count; index++) {
      const angle = turn * (index + row * 0.44) / count;
      const growth = Math.sin(angle * 15.3 + row * 1.17);
      const root = radial(angle, width * 0.57, height + 0.45);
      const left = radial(angle - 3.38 / count, width + 0.42, height - 1.42);
      const right = radial(angle + 3.38 / count, width + 0.42, height - 1.42);
      const spine = radial(angle, width + 1.49 + growth * 0.23, height - 1.86);
      const tip = radial(angle + growth * 0.04, width + 1.33, height - 3.04 + growth * 0.29);
      const toast = chestnut.clone().lerp(gold, 0.26 + growth * 0.13);
      const layers = tier === 2 ? 3 : 2;
      cone.grid(2, layers, (across, down) => {
        const outer = across ? right : left;
        const control = across === 0.5 ? spine : outer;
        const scale = root.clone().lerp(tip, down).lerp(control, Math.sin(Math.PI * down));
        const hue = umber.clone().lerp(toast, down).multiplyScalar(across === 0.5 ? 1.32 : 0.86);
        return [scale, hue];
      });
      cone.facet(left, root, tip, umber);
      cone.facet(root, right, tip, umber);
    }
  }
  return cone.finish();
}

export function heart(tier: Tier) {
  const felt = new Surface();
  const red = new Color(0xd7153a), seam = new Color(0x48081e);
  const outline = new CatmullRomCurve3([
    point(0, -0.1, 0), point(-3.95, 2.45, 0), point(-7.5, 0.2, 0), point(-7.75, -3.8, 0),
    point(-5.4, -7.8, 0), point(0, -12.7, 0), point(5.4, -7.8, 0), point(7.75, -3.8, 0),
    point(7.5, 0.2, 0), point(3.95, 2.45, 0),
  ], true);
  const cushion = (along: number, size: number, depth: number) => {
    const edge = outline.getPointAt(along);
    const fullness = Math.abs(edge.x) / 8;
    return point(edge.x * size, (edge.y + 4.6) * size - 4.6,
      depth * (1 + 0.22 * size * fullness - 0.045 * size * Math.max(0, edge.y + 1)));
  };
  const half = [[0, 4.54], [0.49, 3.99], [0.8, 2.63], [0.93, 1.35], [1, 0.45], [0.984, 0]];
  const stitches = [14, 16, 20][tier];
  felt.grid(2 * stitches, 10, (across, down, row) => {
    const [size, depth] = half[Math.min(row, 10 - row)];
    const pos = cushion(across, size, down < 0.5 ? depth : -depth);
    const shade = red.clone().lerp(seam, row === 5 ? 1 : size ** 2.5 * 0.85);
    return [pos, shade, 0.5 + pos.x / 33, 0.5 + (pos.y + 5) / 33];
  }, true);
  for (let index = 0; index < stitches; index++) {
    const along = index / stitches;
    const wrap = (offset: number, size: number, depth: number) => cushion(along + offset / stitches, size, depth);
    felt.wire([wrap(0, 0.74, 2.59), wrap(0.01, 0.81, 2.74), wrap(0.07, 0.936, 1.53),
      wrap(0.14, 1.015, 0.38), wrap(0.19, 1.01, -0.57), wrap(0.21, 0.92, -1.67), wrap(0.24, 0.85, -1.91)],
      0.192, 5 + tier, 3, pale);
  }
  return felt.finish();
}

export function bow(tier: Tier) {
  const silk = new Surface();
  const red = new Color(0x972138);
  for (const side of [-1, 1]) {
    const loop = new CatmullRomCurve3([
      point(0, -2, 1), point(4.6, -1.3, 2.3), point(9.8, 0.35, 2.9), point(11.9, 0.8, -0.35),
      point(9.6, -0.2, -3.45), point(4.9, -1.55, -2), point(0, -2, -1),
    ]);
    silk.grid(4 + tier, 12 + 2 * tier, (across, down) => {
      const position = loop.getPoint(down);
      const fullness = Math.sin(Math.PI * down);
      const pleat = 0.79 * Math.cos(across * turn * 1.75 + side * down) * (1 - 0.64 * fullness);
      const width = (across - 0.5) * (2.3 + 6.6 * fullness);
      position.x = side * (position.x + width * 0.17 - 2.43 * fullness * (2 * across - 1) ** 2);
      position.y += width + 0.52 * side * fullness + 0.47 * Math.sin(down * turn * 1.76);
      position.z += pleat + width * Math.cos(Math.PI * down) * (0.28 + side * 0.16);
      return [position, red.clone().multiplyScalar(0.54 + 0.46 * fullness), across, down * 3];
    });
    silk.grid(4, 8 + 2 * tier, (across, down) => {
      const width = (across - 0.5) * (3.6 + 2.35 * down);
      const twist = 0.95 * Math.sin(7 * down + side);
      const notch = (1 - Math.abs(2 * across - 1)) * 2.67 * Math.pow(down, 8);
      return [point(side * (1 + 5.4 * down + Math.sin(6 * down) + width * Math.cos(twist)),
        -2 - down * (12 + side) + notch, -1 + Math.sin(8 * down) * 1.25 + width * Math.sin(twist)), red];
    });
  }
  silk.lathe(10, [[0, 0.4], [1.93, 0.18], [2.1, -1], [1.89, -2.62], [2, -3.95], [0, -4.64]],
    new Color(0xc12c42), position => { position.z *= 1.44; });
  return silk.finish();
}
