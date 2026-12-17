import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Tier } from '../types';

export function frameSize(aspect: number, paper: boolean) {
  const width = Math.min(.365, .327 * aspect);
  const height = width / aspect;
  const border = paper ? .018 : .026;
  const outerWidth = width + border * 2;
  const outerHeight = height + border * 2 + (paper ? .047 : 0);
  return { width, height, outerWidth, outerHeight, paper, photoY: paper ? .0235 : 0 };
}

type Size = ReturnType<typeof frameSize>;
type Point = (along: number, across: number) => [number, number, number];

function surface(columns: number, rows: number, point: Point) {
  const grid = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position } = grid.attributes;
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      position.setXYZ(row * (columns + 1) + col, ...point(col / columns, row / rows));
    }
  }
  grid.computeVertexNormals();
  return grid;
}

const regions = {
  gold: [.763, .64, .222, .344],
  engraving: [.004, .254, .742, .742],
  velvet: [.012, .009, .476, .232],
  maple: [.765, .265, .22, .344],
};

export function plateRegion(row: number, rows: number) {
  const stride = .25 / rows;
  return [.512, .25 - (row + .92) * stride, .476, stride * .84];
}

export class Atelier {
  parts: THREE.BufferGeometry[] = [];

  add(part: THREE.BufferGeometry, tint = '#ffffff', region: keyof typeof regions | number[] = 'gold', glow = 0) {
    const [left, bottom, width, height] = typeof region === 'string' ? regions[region] : region;
    const { uv } = part.attributes;
    const color = new THREE.Color(tint);
    const shades = new THREE.BufferAttribute(new Float32Array(uv.count * 3), 3);
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, left + width * uv.getX(index), bottom + height * uv.getY(index));
      shades.setXYZ(index, color.r, color.g, color.b);
    }
    part.setAttribute('color', shades);
    part.setAttribute('gilt', new THREE.BufferAttribute(new Float32Array(uv.count).fill(glow), 1));
    this.parts.push(part);
    return shades;
  }
}

function mount(work: Atelier, { width, height }: Size, tier: Tier, video: boolean, label: number[]) {
  const profile = [
    [0, -.009, .32], [0, .004, .56], [.002, .007, 1.2], [.004, .007, 1],
    [.006, .003, .4], [.008, .003, .34], [.009, .006, .88], [.014, .011, 1.08],
    [.018, .012, 1.22], [.021, .009, .78], [.022, .007, .35], [.024, .009, 1],
    [.026, .007, .86], [.026, -.008, .66], [.023, -.012, .92], [.018, -.012, .68],
    [.016, -.009, .38], [0, -.009, .32],
  ];
  const steps = 3 + tier * 2;
  const columns = 4 * (steps + 1);
  const rim = surface(columns, profile.length - 1, (along, across) => {
    const sample = Math.round(along * columns) % columns;
    const corner = Math.floor(sample / (steps + 1));
    const angle = (corner + sample % (steps + 1) / steps) * Math.PI / 2;
    const [offset, depth] = profile[Math.round(across * (profile.length - 1))];
    const radius = .008 + offset;
    const centerX = (corner === 0 || corner === 3 ? 1 : -1) * (width / 2 - .008);
    const centerY = (corner < 2 ? 1 : -1) * (height / 2 - .008);
    return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle), depth];
  });
  const gilding = work.add(rim);
  profile.forEach(([, , tone], row) => {
    for (let col = 0; col <= columns; col++) {
      gilding.setXYZ(row * (columns + 1) + col, tone, tone, tone);
      rim.attributes.gilt.setX(row * (columns + 1) + col, row === 11 ? 1 : row === 2 ? .52 : 0);
    }
  });

  const edge = Math.min(width, height) * .47;
  const xs = [-width / 2 - .012, -edge, edge, width / 2 + .012];
  const ys = [height / 2 + .012, edge, -edge, -height / 2 - .012];
  const back = surface(3, 3, (along, across) => [xs[Math.round(along * 3)], ys[Math.round(across * 3)], -.01]);
  const coords = [0, .06, .94, 1];
  coords.forEach((vCoord, row) => coords.forEach((uCoord, col) => {
    back.attributes.uv.setXY(row * 4 + col, 1 - uCoord, 1 - vCoord);
  }));
  work.add(back, '#eddbbe', 'engraving');
  work.add(new THREE.PlaneGeometry(width, height).translate(0, 0, -.007), '#111523');

  for (const sideX of [-1, 1]) for (const sideY of [-1, 1]) {
    const cornerX = sideX * (width / 2 + .009);
    const cornerY = sideY * (height / 2 + .009);
    const stud = new THREE.SphereGeometry(.006, 6 + 2 * tier, 4 + tier);
    work.add(stud.clone().scale(1, 1, .64).translate(cornerX, cornerY, .011), '#fff5d8', 'gold', .54);
    work.add(stud.clone().scale(.6, .6, .32).translate(cornerX * .93, cornerY * .93, -.01), '#b8a58b');
    for (const axis of [0, 1]) {
      const leaf = stud.clone().scale(1.9, .63, .45).rotateZ(axis * Math.PI / 2 + sideX * sideY * .22);
      work.add(leaf.translate(cornerX - sideX * (axis ? -.006 : .019), cornerY - sideY * (axis ? .019 : -.006), .012));
    }
  }

  const bottom = -height / 2 - .014;
  const plateWidth = Math.min(.162, width * (video ? .56 : .78));
  const plateX = video ? -.026 : 0;
  const casing = surface(8, 3, (along, across) => {
    const corner = Math.round(along * 8) % 8;
    const [overhang, depth] = [[.002, .010], [.004, .014], [.003, .0165], [0, .0177]][Math.round(across * 3)];
    const wide = corner % 4 === 0 || corner % 4 === 3;
    const posX = (plateWidth / 2 + overhang - (wide ? 0 : .002)) * (corner < 2 || corner > 5 ? 1 : -1);
    const posY = (.011 + .75 * overhang - (wide ? .002 : 0)) * (corner < 4 ? 1 : -1);
    return [plateX + posX, bottom + posY, depth];
  });
  const lip = work.add(casing, '#fff2dc');
  for (let index = 0; index < lip.count; index++) {
    const value = [.22, .48, 1.27, .28][Math.floor(index / 9)];
    lip.setXYZ(index, value, value, value);
  }
  work.add(new THREE.PlaneGeometry(plateWidth, .022).translate(plateX, bottom, .0177), '#ffffff', label);
  for (const side of [-1, 1]) {
    const nail = new THREE.SphereGeometry(.0023, 6 + tier, 4).scale(1, 1, .63);
    work.add(nail.translate(plateX + side * (plateWidth / 2 - .006), bottom, .0179), '#ffe2a4', 'gold', .32);
  }
  if (video) {
    const badge = plateX + plateWidth / 2 + .034;
    work.add(new THREE.TorusGeometry(.022, .003, 5 + tier, 20 + tier * 8).translate(badge, bottom, .016), '#ffffff', 'gold', .34);
    work.add(new THREE.CircleGeometry(.022, 32).translate(badge, bottom, .016), '#d8afb9', 'velvet');
    work.add(new THREE.CircleGeometry(.013, 3).translate(badge, bottom, .0175), '#ffffff', 'gold', .72);
  }
}

function ribbon(work: Atelier, steps: number, point: Point) {
  work.add(surface(steps, 6, point), '#ffffff', 'velvet');
  for (const edge of [0, 1]) {
    work.add(surface(steps, 1, (along, across) => {
      const [posX, posY, depth] = point(along, edge);
      const [innerX, innerY, innerZ] = point(along, edge + (1 - edge * 2) / 6);
      const inset = .16 + across * .29;
      return [posX + (innerX - posX) * inset, posY + (innerY - posY) * inset, depth + (innerZ - depth) * inset + .00036];
    }));
  }
}

function clothespin(work: Atelier, top: number, tier: Tier) {
  const profile = [[-.015, .001], [-.011, .001], [-.006, .004], [.001, .004], [.006, .001],
    [.016, .002], [.021, .006], [.028, .004], [.044, .008], [.05, .009]];
  for (const side of [-1, 1]) {
    const jaw = surface(8, profile.length - 1, (along, across) => {
      const [height, gap] = profile[Math.round(across * (profile.length - 1))];
      const angle = Math.PI * (2 * along + .125);
      const bevel = Math.abs(height - .017) > .031 ? .8 : 1;
      return [.012 * bevel * Math.cos(angle), top + height,
        -.0015 + side * (gap + .005 + .0054 * Math.sin(angle))];
    });
    work.add(jaw, '#fff1db', 'maple');
    for (const end of [-1, 1]) {
      const cap = new THREE.CircleGeometry(1, 8, Math.PI / 8).scale(.0096, .0054, 1).rotateX(Math.PI / 2);
      work.add(cap.translate(0, top + (end > 0 ? .05 : -.015), -.0015 + side * (end > 0 ? .014 : .006)), '#deb68e', 'maple');
    }
    const wire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.012 * side, top + .02, 0), new THREE.Vector3(-.013 * side, top + .01, .012 * side),
      new THREE.Vector3(-.01 * side, top + .004, .013 * side), new THREE.Vector3(.007 * side, top + .004, .013 * side),
      new THREE.Vector3(.009 * side, top + .005, .007 * side),
    ]);
    work.add(new THREE.TubeGeometry(wire, 6 + tier * 2, .0013, 4 + tier), '#ffedbb');
  }
  const coil = surface(26 + 10 * tier, 4 + tier, (along, across) => {
    const radius = .0052 + .0015 * Math.cos(2 * Math.PI * across);
    const angle = 12 * Math.PI * along;
    return [(along - .5) * .022 + .0015 * Math.sin(2 * Math.PI * across),
      top + .021 + radius * Math.sin(angle), -.0015 + radius * Math.cos(angle)];
  });
  work.add(coil, '#f2ddbb');
}

function tie(work: Atelier, top: number, tier: Tier, paper: boolean) {
  const knot = top + .016;
  const steps = 10 + tier * 6;
  const tieIn = (side: number) => paper ? new THREE.Vector3(side * .012, top + .021, -.002)
    : new THREE.Vector3(side * .009, top + .009, 0);
  const cord = new THREE.CatmullRomCurve3([
    tieIn(-1), new THREE.Vector3(-.024, top + .071, -.063),
    new THREE.Vector3(-.009, top + .097, -.115), new THREE.Vector3(.014, top + .093, -.108),
    new THREE.Vector3(.023, top + .066, -.057), tieIn(1),
  ]);
  work.add(new THREE.TubeGeometry(cord, steps + 6, .0024, 4 + tier, false));
  if (paper) clothespin(work, top, tier);
  else work.add(new THREE.TorusGeometry(.012, .0034, 5 + tier, steps + 4).translate(0, top + .005, 0));
  const bowStart = work.parts.length;
  for (const side of [-1, 1]) {
    const seam = new THREE.CircleGeometry(.018, steps).rotateY(side * Math.PI / 2);
    work.add(seam.translate(side * .0145, knot, .021), '#c97378', 'velvet');
    ribbon(work, steps, (along, across) => {
      const arch = Math.sin(Math.PI * along);
      const fold = Math.sin(Math.PI * 2 * along);
      const pleat = Math.cos(Math.PI * 3 * across);
      return [side * (.005 + .071 * arch),
        knot + (.024 + side * .004) * arch + .009 * fold + (across - .5) * (.012 + .03 * arch),
        .018 + .015 * fold + .008 * arch + .004 * pleat + .009 * (across - .5) * fold];
    });
    ribbon(work, steps / 2, (along, across) => {
      const fringe = across * 2 - 1;
      const length = along * (.06 + .012 * Math.abs(fringe) + side * .006);
      return [side * (.005 + .79 * length + .011 * fringe),
        knot - length * .76 + .011 * fringe,
        .019 + .009 * Math.sin(5 * along) + .005 * Math.cos(5 * across) + .018 * along];
    });
  }
  work.add(surface(steps, 6, (along, across) => {
    const radius = .016 + .002 * Math.cos(4 * Math.PI * across);
    return [(.5 - across) * .029, knot + radius * Math.sin(2 * Math.PI * along), .021 + radius * Math.cos(2 * Math.PI * along)];
  }), '#ffedef', 'velvet');
  const star = new THREE.CircleGeometry(.012, 16);
  const points = star.attributes.position;
  points.setZ(0, .005);
  for (let index = 2; index < points.count; index += 2) {
    points.setXY(index, points.getX(index) * .39, points.getY(index) * .39);
  }
  star.computeVertexNormals();
  work.add(star.translate(0, knot, .039), '#ffffff', 'gold', .64);
  work.add(new THREE.SphereGeometry(.0035, 8 + tier * 2, 5).translate(0, knot, .044), '#ff9fb4', 'velvet');
  if (paper) {
    for (const part of work.parts.slice(bowStart)) {
      part.translate(0, -knot, 0).scale(.63, .63, .63).rotateZ(.09).translate(0, top + .042, .013);
    }
  }
}

export function metalwork(size: Size, tier: Tier, video: boolean, label = plateRegion(0, 1)) {
  const work = new Atelier();
  if (!size.paper) mount(work, size, tier, video, label);
  tie(work, size.outerHeight / 2, tier, size.paper);
  return mergeGeometries(work.parts);
}

function curl(posX: number, posY: number, size: Size) {
  const across = 2 * posX / size.outerWidth;
  const down = .5 - posY / size.outerHeight;
  return .007 * across ** 2 + .013 * down ** 3 * (1 + .52 * across) - .004 * down;
}

export function ivoryCard(size: Size, tier: Tier) {
  const segments = 6 + tier * 4;
  const point = (along: number, across: number, depth: number): [number, number, number] => {
    const posX = (along - .5) * size.outerWidth;
    const posY = (.5 - across) * size.outerHeight;
    return [posX, posY, curl(posX, posY, size) + depth];
  };
  const front = surface(segments, segments, (along, across) => point(along, across, 0));
  const back = surface(segments, segments, (along, across) => point(1 - along, across, -.003));
  const edges = [back];
  for (const side of [0, 1]) {
    edges.push(surface(segments, 1, (along, across) => point(along, side, -.003 * across)));
    edges.push(surface(segments, 1, (along, across) => point(side, along, -.003 * across)));
  }
  for (const part of edges) {
    const { uv } = part.attributes;
    for (let index = 0; index < uv.count; index++) uv.setY(index, .5 + .5 * uv.getY(index));
  }
  return mergeGeometries([front, ...edges]);
}

export function printSurface(size: Size, tier: Tier) {
  const segments = size.paper ? 6 + tier * 4 : 1;
  return surface(segments, segments, (along, across) => {
    const posX = (along - .5) * size.width;
    const posY = (.5 - across) * size.height + size.photoY;
    return [posX, posY, .0014 + (size.paper ? curl(posX, posY, size) : 0)];
  });
}
