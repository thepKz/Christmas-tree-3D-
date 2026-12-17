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
  gold: [.763, .267, .222, .717],
  engraving: [.004, .254, .742, .742],
  velvet: [.018, .009, .964, .232],
};

class Atelier {
  parts: THREE.BufferGeometry[] = [];

  add(part: THREE.BufferGeometry, tint = '#ffffff', region: keyof typeof regions = 'gold') {
    const [left, bottom, width, height] = regions[region];
    const { uv } = part.attributes;
    const color = new THREE.Color(tint);
    const shades = new THREE.BufferAttribute(new Float32Array(uv.count * 3), 3);
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, left + width * uv.getX(index), bottom + height * uv.getY(index));
      shades.setXYZ(index, color.r, color.g, color.b);
    }
    part.setAttribute('color', shades);
    this.parts.push(part);
    return shades;
  }
}

function mount(work: Atelier, { width, height }: Size, tier: Tier, video: boolean) {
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
    work.add(stud.clone().scale(1, 1, .64).translate(cornerX, cornerY, .011));
    work.add(stud.clone().scale(.6, .6, .32).translate(cornerX * .93, cornerY * .93, -.01), '#b8a58b');
    for (const axis of [0, 1]) {
      const leaf = stud.clone().scale(1.9, .63, .45).rotateZ(axis * Math.PI / 2 + sideX * sideY * .22);
      work.add(leaf.translate(cornerX - sideX * (axis ? -.006 : .019), cornerY - sideY * (axis ? .019 : -.006), .012));
    }
  }

  if (video) {
    const bottom = -height / 2 - .01;
    work.add(new THREE.TorusGeometry(.024, .003, 5 + tier, 20 + tier * 8).translate(0, bottom, .016));
    work.add(new THREE.CircleGeometry(.024, 32).translate(0, bottom, .016), '#d8afb9', 'velvet');
    work.add(new THREE.CircleGeometry(.013, 3).translate(0, bottom, .0175));
  }
}

function ribbon(work: Atelier, steps: number, point: Point) {
  work.add(surface(steps, 6, point), '#ffffff', 'velvet');
  for (const edge of [0, 1]) {
    work.add(surface(steps, 1, (along, across) => {
      const [posX, posY, depth] = point(along, edge + (1 - edge * 2) * (.033 + across * .047));
      return [posX, posY, depth + .00055];
    }));
  }
}

function tie(work: Atelier, top: number, tier: Tier) {
  const knot = top + .016;
  const steps = 10 + tier * 6;
  const cord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.009, top + .009, 0), new THREE.Vector3(-.024, top + .071, -.063),
    new THREE.Vector3(-.009, top + .097, -.115), new THREE.Vector3(.014, top + .093, -.108),
    new THREE.Vector3(.023, top + .066, -.057), new THREE.Vector3(.009, top + .009, 0),
  ]);
  work.add(new THREE.TubeGeometry(cord, steps + 6, .0024, 4 + tier, false));
  work.add(new THREE.TorusGeometry(.012, .0034, 5 + tier, steps + 4).translate(0, top + .005, 0));
  for (const side of [-1, 1]) {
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
  work.add(new THREE.SphereGeometry(.005, steps, 5).translate(0, knot, .038));
}

export function metalwork(size: Size, tier: Tier, video: boolean) {
  const work = new Atelier();
  if (!size.paper) mount(work, size, tier, video);
  tie(work, size.outerHeight / 2, tier);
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
