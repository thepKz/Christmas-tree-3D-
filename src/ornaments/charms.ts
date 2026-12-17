import { Color, ShapeUtils, Vector2, type Vector3 } from 'three';
import type { Tier } from '../types';
import { bronze, gold, pale, point, radial, Surface, turn } from './surface';

const ruby = new Color(0xcb1235), spruce = new Color(0x106353), ink = new Color(0x201329);
const cream = new Color(0xffefcf), ice = new Color(0xa6f4ff), teal = new Color(0x289ba0);

function bead(surface: Surface, center: Vector3, radius: number, color: Color, sides = 6) {
  surface.lathe(sides, sides > 8 ? [[0, 1], [0.67, 0.74], [1, 0], [0.67, -0.74], [0, -1]]
    : [[0, 1], [0.91, 0.5], [0.91, -0.5], [0, -1]], color,
    pos => pos.multiplyScalar(radius).add(center));
}

function lozenge(surface: Surface, start: Vector3, end: Vector3, width: number, color: Color, edge: Color) {
  const mid = start.clone().lerp(end, 0.52);
  const axis = end.clone().sub(start).normalize();
  const offset = point(-axis.y, axis.x, 0).multiplyScalar(width);
  const left = mid.clone().add(offset), right = mid.clone().sub(offset);
  for (const side of [-1, 1]) {
    const peak = mid.clone().add(point(0, 0, side * width * 0.76));
    const first = side > 0 ? start : end, last = side > 0 ? end : start;
    surface.facet(peak, left, first, color);
    surface.facet(peak, first, right, edge);
    surface.facet(peak, right, last, color);
    surface.facet(peak, last, left, pale);
  }
}

export function bird(tier: Tier) {
  const glass = new Surface();
  const sides = 10 + 2 * tier;
  glass.lathe(sides, [[0, 0], [2.34, -1.1], [4.03, -3.4], [4.52, -5.8, ice],
    [3.82, -8, cream], [2.45, -9.75, pale], [0, -10.4]], teal, pos => {
    pos.x *= 1.32;
    pos.y += 0.12 * pos.x;
  });
  glass.lathe(sides, [[0, 0.86, ice], [2.15, 0.12], [3.17, -1.48], [3.4, -3.23],
    [2.9, -4.78, pale], [1.36, -6.08, ruby], [0, -6.55]], teal, pos => { pos.x -= 3.06; });
  glass.lathe(6, [[0, 2.78], [1.09, 0], [0, -0.44]], gold, pos => pos.set(-5.92 - pos.y, pos.x - 3.18, pos.z));
  for (const side of [-1, 1]) {
    bead(glass, point(-4.74, -2.25, side * 2.84), 0.6, ink);
    bead(glass, point(-4.9, -2.04, side * 3.28), 0.19, cream, 4);
    glass.grid(4, 5 + tier, (across, down) => {
      const span = Math.sin(Math.PI * down) ** 0.65;
      const offset = (across - 0.5) * 2 * span;
      return [point(-2.95 + down * 9.94, -6.12 + 2.65 * offset + 1.43 * down,
        side * (3.52 + span * 1.9 - offset * offset - 1.84 * down * down)),
      across === 0 || across === 1 ? gold : across === 0.5 ? ice : teal];
    });
  }
  for (const feather of [-1, 0, 1]) {
    const length = 8.8 - Math.abs(feather) * 1.64;
    const plume = (down: number, vane: number) => {
      const width = Math.sin(Math.PI * down) ** 0.68;
      return point(3.15 + down * length, -6.05 + down * (3.76 * feather - 0.29) + 1.46 * width * vane + 1.32 * width,
        feather * 0.95 + 0.63 * width * (1 - Math.abs(vane)));
    };
    glass.grid(4, 6 + tier, (across, down) => {
      const vane = (across - 0.5) * 2;
      return [plume(down, vane), across === 0.5 ? pale : Math.abs(vane) === 1 ? spruce : teal];
    });
    glass.wire([plume(0.16, 0), plume(0.53, 0), plume(0.97, 0)], 0.095, 4, 3, pale);
    for (let index = 0; index <= tier; index++) {
      const base = 0.33 + index * 0.164;
      for (const side of [-1, 1]) glass.wire([plume(base, 0), plume(base + 0.18, side * 0.86)], 0.067, 1, 3, gold);
    }
  }
  return glass.finish();
}

export function nutcracker(tier: Tier) {
  const toy = new Surface();
  const peach = new Color(0xffbb83);
  toy.lathe(8 + tier * 2, [[0, 0], [3.42, -0.05], [3.64, -0.49], [3.34, -3.47], [3.48, -3.55, gold],
    [3.48, -4.12, gold], [3.87, -4.29], [3.91, -4.68], [3.13, -4.76, peach], [3.07, -7.43, peach],
    [2.81, -8.57, cream], [3.13, -8.92, gold], [3.09, -9.29, ruby], [2.63, -12.7, ruby],
    [2.75, -12.8], [2.75, -13.69], [3.04, -14.66, ruby], [0, -14.7, ruby]], ink);
  lozenge(toy, point(0, -0.29, 3.56), point(0, -3.93, 3.55), 1.25, gold, bronze);
  lozenge(toy, point(0, -4.97, 3.03), point(0, -7.03, 3.75), 0.61, peach, bronze);
  lozenge(toy, point(0, -12.54, 2.81), point(0, -13.97, 2.81), 1.0, gold, pale);
  for (const height of [-9.74, -11.46, -12.26]) bead(toy, point(0, height, 3.01), 0.23, gold, 5);
  for (const side of [-1, 1]) {
    toy.wire([point(0, -1.91, 3.65), point(side * 1.62, -2.76, 3.17), point(side * 3.28, -1.49, 1.52)], 0.105, 6, 3, gold);
    bead(toy, point(1.08 * side, -5.63, 3.25), 0.095, cream, 4);
    bead(toy, point(2.02 * side, -6.21, 2.39), 0.35, new Color(0xee7955), 6);
    for (const offset of [-0.68, 0, 0.68]) {
      const right = side * 3.85 + offset;
      toy.wire([point(right, -9.22, 1.31), point(right, -10.16, 1.14)], 0.094, 1, 3, pale);
    }
    bead(toy, point(1.19 * side, -5.74, 2.89), 0.39, ink, 5);
    toy.wire([point(0, -6.88, 3.31), point(0.81 * side, -6.66, 3.22), point(1.82 * side, -6.99, 2.78),
      point(2.6 * side, -6.46, 2.19)], 0.34, 5, 4, ink);
    lozenge(toy, point(0, -7.52, 3.16), point(0.74 * side, -10.85, 3.04), 1.13, cream, pale);
    toy.wire([point(2.13 * side, -9.19, 2.18), point(0, -10.91, 3.02), point(-1.86 * side, -12.62, 2.14)],
      0.176, 4, 3, gold);
    toy.lathe(6 + tier, [[0, -8.24], [1.56, -8.77], [1.53, -9.56], [1.11, -9.79, ruby], [1.08, -12.62, ruby],
      [1.21, -12.82], [1.19, -13.49], [1.22, -14.32, ink], [0, -15.21, ink]], gold,
    pos => { pos.x += side * 3.85; });
    toy.lathe(6 + tier, [[0, -13.93], [1.24, -14.25, cream], [1.3, -17.18, cream], [1.44, -17.38, gold],
      [1.31, -17.71], [1.31, -19.94], [1.46, -20.4], [1.54, -21.4], [0, -21.4]], ink,
    (pos, _, row) => { pos.x += side * 1.42; if (row >= 6) pos.z = pos.z * 1.42 + 0.61; });
  }
  return toy.finish();
}

export function gingerbread(tier: Tier) {
  const dough = new Surface();
  const biscuit = new Color(0xc77132), toast = new Color(0x81401d);
  const half = [[1.92, -0.44], [3.24, -1.82], [3.51, -3.7], [2.42, -5.87], [5.95, -5.86],
    [7.24, -6.62], [7.73, -8.11], [6.86, -9.56], [3.14, -10.25], [3.36, -11.79], [5.79, -15.43],
    [5.82, -16.9], [4.65, -18.12], [2.81, -18.25], [1.45, -17.16]];
  const outline = [[0, 0], ...half, [0, -14.63], ...half.slice().reverse().map(([right, up]) => [-right, up])]
    .reverse().map(([right, up]) => new Vector2(right, up));
  const count = outline.length;
  const corner = (index: number) => outline[(index + count) % count];
  const inset = (index: number, width: number, front: number) => {
    const tangent = corner(index + 1).clone().sub(corner(index - 1)).normalize();
    return point(corner(index).x - width * tangent.y, corner(index).y + width * tangent.x, front);
  };
  dough.grid(count, 3, (across, down, row) => {
    const index = Math.round(across * count);
    const face = row === 0 || row === 3;
    return [inset(index, face ? 0.34 : 0, (face ? 1.2 : 0.86) * Math.sign(0.5 - down)), face ? biscuit : toast];
  }, true);
  const top = outline.map((_, index) => inset(index, 0.34, 1.2));
  const bottom = top.map(pos => point(pos.x, pos.y, -1.2));
  for (const [first, second, third] of ShapeUtils.triangulateShape(outline, [])) {
    dough.facet(top[first], top[second], top[third], biscuit);
    dough.facet(bottom[third], bottom[second], bottom[first], biscuit);
  }
  const icing = Array.from({ length: count + 1 }, (_, index) => inset(index, 0.74, 1.25));
  dough.wire(icing, 0.158, 44 + 8 * tier, 4, cream);
  for (const side of [-1, 1]) {
    bead(dough, point(side * 1.27, -2.83, 1.3), 0.43, ink, 9);
    bead(dough, point(side * 1.27 - 0.095, -2.68, 1.69), 0.112, cream, 4);
    bead(dough, point(side * 1.86, -3.68, 1.19), 0.34, new Color(0xef7654));
    dough.wire([point(side * 1.78, -15.54, 1.3), point(side * 2.62, -14.66, 1.32),
      point(side * 3.17, -15.13, 1.32), point(side * 4.08, -14.47, 1.3)], 0.17, 6, 3, cream);
    dough.wire([point(side * 5.35, -6.43, 1.29), point(side * 4.91, -7.58, 1.32),
      point(side * 5.38, -8, 1.32), point(side * 4.87, -9.17, 1.29)], 0.196, 5, 3, cream);
  }
  dough.wire([point(-1.46, -4.01, 1.31), point(0, -4.83, 1.33), point(1.46, -4.01, 1.31)], 0.195, 6, 4, cream);
  for (let index = 0; index < 3; index++) {
    const height = -7.63 - index * 2.25;
    bead(dough, point(0, height, 1.36), 0.74, [ruby, gold, spruce][index], 10);
    bead(dough, point(-0.21, height + 0.25, 1.97), 0.123, pale, 4);
  }
  return dough.finish();
}

export function lantern(tier: Tier) {
  const paper = new Surface();
  const vermilion = new Color(0xff391e);
  const corner = (index: number, depth: number) => {
    const angle = index * turn / 10, size = index % 2 ? 3.84 : 9.22;
    return point(Math.sin(angle) * size, Math.cos(angle) * size - 9.13, depth);
  };
  for (const face of [-1, 1]) {
    const peak = point(0, -9.13, face * 2.88);
    for (let index = 0; index < 10; index++) {
      const tip = corner(index, 0), next = corner(index + face, 0);
      paper.facet(peak, next, tip, index % 2 ? vermilion : ruby);
      paper.wire([tip, peak], index % 2 ? 0.075 : 0.157, 1, 3, gold);
      if (face === 1) paper.wire([tip, next], 0.185, 1, 4, pale);
      if (index % 2 === 0) {
        const stud = tip.clone().lerp(peak, 0.5);
        stud.z += 0.12 * face;
        bead(paper, stud, 0.49, pale, 4);
      }
    }
    bead(paper, peak, 1.22, gold);
  }
  for (const side of [-1, 0, 1]) {
    const anchor = corner(5 - side, 0);
    const length = side ? 1.2 : 6.25;
    paper.wire([anchor, anchor.clone().add(point(0, -length, 0))], 0.112, 1, 3, gold);
    paper.lathe(6 + tier, [[0, 0.3], [0.53, 0], [0.43, -0.57], [0.36, -0.75, ruby], [0.92, -3.71, vermilion]],
      gold, (pos, angle, row) => {
        if (row === 4) pos.y += 0.37 * Math.cos(angle * 3);
        pos.x += side * Math.max(-pos.y, 0) * 0.18;
        pos.add(anchor).y -= length;
      });
  }
  return paper.finish();
}

export function snowflake(tier: Tier) {
  const snow = new Surface();
  const center = point(0, -9.41, 0);
  const polar = (angle: number, length: number) => point(Math.sin(angle) * length, Math.cos(angle) * length - 9.41, 0);
  for (let spoke = 0; spoke < 6; spoke++) {
    const angle = turn * spoke / 6;
    lozenge(snow, center, polar(angle, 9.63), 0.9, ice, teal);
    lozenge(snow, polar(angle, 2.53), polar(angle + turn / 6, 2.53), 0.46, pale, ice);
    for (const side of [-1, 1]) {
      lozenge(snow, polar(angle, 4.06), polar(angle + 0.38 * side, 7.22), 0.62, ice, teal);
      lozenge(snow, polar(angle, 6.07), polar(angle + 0.19 * side, 7.96), 0.42, pale, ice);
    }
    bead(snow, polar(angle, 8.47), 0.61, pale, 4 + tier);
    if (tier) bead(snow, polar(angle + turn / 12, 2.15), 0.48, gold, 4);
  }
  bead(snow, center, 1.94, ice, 8);
  return snow.finish();
}

export function parcel(tier: Tier, wrapping = spruce, lid = teal, ribbon = ruby) {
  const gift = new Surface();
  const sidePoint = (side: number, span: number, height: number, depth: number) => {
    const angle = side * turn / 4;
    return radial(angle, depth, height).add(radial(angle + turn / 4, span, 0));
  };
  for (let side = 0; side < 4; side++) {
    const profile = [[0, -4.5], [5.69, -4.5], [6.04, -4.82], [6.04, -6.88], [5.75, -7.06],
      [5.75, -14.39], [5.43, -14.69], [0, -14.69]];
    gift.grid(1, profile.length - 1, (across, _, row) => {
      const [width, height] = profile[row];
      return [sidePoint(side, width * (2 * across - 1), height, width), row === 4 ? ink : row < 4 ? lid : wrapping];
    });
    gift.grid(3, profile.length - 1, (across, _, row) => {
      const [width, height] = profile[row];
      return [sidePoint(side, 1.97 * across - 0.985, height + (row < 2 ? 0.08 : -0.08), width + 0.08),
        across === 0 || across === 1 ? pale : gold];
    });
    for (const sign of [-1, 1]) {
      const pos = (offset: number, height: number) => sidePoint(side, sign * 3.26 + offset, height, 5.81);
      const peak = sidePoint(side, sign * 3.26, -10.76, 6.21);
      const rays = [[0, -8.17], [0.32, -10.39], [1.46, -10.76], [0.32, -11.1],
        [0, -13.36], [-0.32, -11.1], [-1.46, -10.76], [-0.32, -10.39]];
      const tips = rays.map(([span, height]) => pos(span, height));
      tips.forEach((tip, index) => gift.facet(peak, tips[(index + 1) % tips.length], tip, index % 2 ? gold : pale));
    }
    gift.grid(3, 8 + tier * 2, (across, down) => {
      const angle = turn * down;
      const arc = 1 - Math.cos(angle);
      return [sidePoint(side, (across - 0.5) * (1.59 + 0.65 * arc),
        -3.47 + 0.79 * arc + Math.sin(angle) * 1.54, 2.45 * arc), across === 0 || across === 1 ? gold : ribbon];
    });
  }
  bead(gift, point(0, -2.08, 0), 1.64, ribbon, 8);
  return gift.finish();
}

export function parcelsUnderTree(tier: Tier) {
  const papers = [[spruce, teal, ruby], [new Color(0x82192b), ruby, cream], [new Color(0x172448), new Color(0x32436d), gold]];
  return [
    [-1.44, -0.11, 0.38, 0.30, -0.22, 2], [-1.06, -0.57, 0.62, 0.57, 0.22, 1],
    [-0.52, -1.12, 0.44, 0.31, 0.18, 0], [0.08, -0.9, 0.57, 0.51, -0.12, 2],
    [0.72, -1.08, 0.39, 0.25, 0.46, 1], [1.07, -0.4, 0.58, 0.54, 0.24, 0],
    [1.39, 0.42, 0.54, 0.43, -0.24, 1], [1.23, 1.01, 0.34, 0.24, 0.12, 2],
  ].map(([east, south, width, height, yaw, paper]) => {
    const box = parcel(tier, ...papers[paper]);
    box.translate(0, 14.69, 0);
    box.scale(width / 12.08, height / 10.19, width / 12.08);
    return box.rotateY(yaw).translate(east, 0.015, south);
  });
}
