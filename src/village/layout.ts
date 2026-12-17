import * as THREE from 'three';
import type { World } from '../core/world';
import type { Tier } from '../types';

export const pond = new THREE.Vector4(30, -11, 8.3, 6.5);
const { smoothstep } = THREE.MathUtils;
const footprints = [[6.2,5.8,8.93],[7.8,6.7,8.43],[5.6,6.5,11.82],[8.2,5.3,8.69],
  [6.9,6.2,9.18],[7.9,5.9,9.07],[5.3,7.3,11.3],[8.4,6.8,8.92]];
const clearance = [[6.82,6.92,-.17],[8.42,8.32,.08],[6.22,8.14,.09],[8.82,6.42,-.18],
  [7.53,7.32,-.18],[8.52,7.54,.09],[5.92,8.92,.08],[9.02,7.92,-.17]];

export function groundHeight(east: number, south: number) {
  const radius = Math.hypot(east, south);
  if (radius <= 14) return 0;
  const shore = Math.hypot((east - pond.x) / pond.z, (south - pond.y) / pond.w);
  const road = Math.min(Math.abs(east), Math.abs(south));
  const ridge = Math.min(radius - 15.5, road - 1.5);
  const waves = Math.sin(east * .16 + south * .06) * Math.cos(south * .13) + .46 * Math.sin(south * .23 - east * .12);
  const bank = .25 * Math.exp(-2.6 * (ridge - 2.1) ** 2) * (1 + .25 * waves);
  const hill = (.34 + .22 * waves) * smoothstep(radius, 17, 47) * smoothstep(road, 3, 15);
  const market = smoothstep(-east, 9, 14) * smoothstep(south, 9, 14) * (1 - smoothstep(radius, 34, 39));
  const sledRun = 2.48 * smoothstep(south,21,38) * (1-smoothstep(south,39,48)) * (1-smoothstep(Math.abs(east-26),3,10));
  const snow = (bank + hill) * smoothstep(shore, 1.04, 1.34) * (1-market) + .23 * Math.exp(-64 * (shore - 1.26) ** 2);
  const apron = smoothstep(Math.hypot(east-pond.x,south-pond.y+7.15),2.32,3.37);
  return sledRun + snow*apron + .041*(1-apron);
}

export const hearth = new THREE.Vector3(pond.x,groundHeight(pond.x,pond.y-7.15),pond.y-7.15);

export interface Site {
  kind: string;
  matrix: THREE.Matrix4;
  center: THREE.Vector3;
  width: number;
  depth: number;
  height: number;
  yaw: number;
}

export function layout(tier: Tier) {
  const sites: Site[] = [];
  function place(kind: string, east: number, south: number, yaw: number, width: number, depth: number, height: number) {
    const center = new THREE.Vector3(east, groundHeight(east, south), south);
    const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(center);
    sites.push({ kind, center, matrix, width, depth, height, yaw });
  }
  function house(index: number, east: number, south: number, yaw: number) {
    const variant = index % 8;
    const [width, depth, height] = footprints[variant];
    place(`house_0${variant + 1}`, east, south, yaw, width, depth, height);
  }
  const turn = Math.PI / 2;
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    const angle = quadrant * turn;
    for (const offset of [19, 45, 71]) {
      const bearing = angle + THREE.MathUtils.degToRad(offset);
      const east = Math.sin(bearing), south = Math.cos(bearing);
      if (quadrant !== 3 || offset !== 45) {
        const radius = offset === 45 ? 22.6 : 23.2;
        house(quadrant * 3 + (offset - 19) / 26, east * radius, south * radius, bearing + Math.PI);
      }
      if (offset === 45) {
        place('bench', east * 11.6, south * 11.6, bearing + Math.PI, 2, .71, .54);
      } else {
        const lantern = offset === 19 && quadrant < 3 ? bearing + THREE.MathUtils.degToRad(12) : bearing;
        place('lamp_post', Math.sin(lantern)*12.4, Math.cos(lantern)*12.4, lantern, .44, .44, 3.7);
      }
    }
    const along = Math.sin(angle), across = Math.cos(angle);
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        if (quadrant === 1 && side === 1 && row === 0) continue;
        const distance = 34 + row * 10.6;
        const lateral = (quadrant === 2 ? 10.8 : 8.3) * side;
        house(13 + quadrant * 5 + row * 3 + side, along * distance + across * lateral,
          across * distance - along * lateral, angle - side * turn);
      }
    }
    for (let step = 0; step < (tier === 0 ? 2 : quadrant === 2 ? 3 : 4); step++) {
      const distance = 18 + step * 5.8, lateral = step % 2 ? -3.25 : 3.25;
      place('lamp_post', along * distance + across * lateral, across * distance - along * lateral, angle, .44, .44, 3.7);
    }
  }
  place('church', 0, -38, 0, 8.6, 12, 17.65);
  place('cabin', -58, 0, turn, 7.53, 7.37, 6.18);
  place('well', -24.5, 24.5, -turn / 2, 2.7, 2.4, 3.2);
  place('signpost', -10.5, 14.2, -turn / 2, 1.2, .28, 2.5);
  for (let index = 0; index < 4; index++) {
    const distance = (index < 2 ? 22 : 28) * Math.SQRT1_2;
    const side = index % 2 ? 1 : -1;
    place(`stall_0${index + 1}`, -distance + side * 2.55, distance + side * 2.55, -side * turn - turn / 2,
      3.64, 2.32, 3.15);
  }
  for (const side of [-1, 1]) {
    place('lamp_post', pond.x + side * 5.6, pond.y - 5.9, 0, .44, .44, 3.7);
    place('bench', pond.x + side * 4.7, pond.y - 7.6, -.32 * side, 2, .71, .54);
    for (let index = 0; index < 3; index++) {
      place('fence', pond.x + side * (1.35 + index * 2.6), pond.y - 9, 0, 2.6, .5, 1.25);
    }
  }
  return sites;
}

export function walls(anchors: THREE.Vector3[]) {
  if (anchors.length) return anchors;
  const points: THREE.Vector3[] = [];
  for (let wall = 0; wall < 8; wall++) {
    for (let segment = -4; segment <= 4; segment++) {
      const angle = (wall + .5) * Math.PI / 4 + segment * .057;
      points.push(new THREE.Vector3(13.272 * Math.sin(angle), .778, 13.272 * Math.cos(angle)));
    }
  }
  return points;
}

export const marketFir = new THREE.Vector3(-13.3,groundHeight(-13.3,13.3),13.3);

export function register(world: World, sites: Site[], parapets: THREE.Vector3[], models: Map<string,THREE.Object3D>) {
  const start = world.colliders.length;
  const previous = world.groundHeight;
  world.groundHeight = groundHeight;
  world.addCircle(marketFir.x,marketFir.z,.69,marketFir.y+2.45,'market-fir');
  if (!world.colliders.some(item => item.kind === 'circle' && item.x === 0 && item.z === 0)) {
    world.addCircle(0, 0, .9, 8.4, 'tree');
  }
  for (const point of parapets) world.addCircle(point.x, point.z, .45, point.y, 'wall');
  for (const site of sites) {
    const { kind, height, yaw } = site;
    let {center, width, depth} = site;
    if (models.has(kind)) {
      if (kind.startsWith('house')) {
        const [span,length,offset] = clearance[Number(kind.at(-1))-1];
        center = new THREE.Vector3(0,0,offset).applyMatrix4(site.matrix);
        width = span;
        depth = length;
      } else if (kind === 'church') {
        center = new THREE.Vector3(-.08,0,.07).applyMatrix4(site.matrix);
        width = 11.41;
        depth = 12.68;
      } else if (kind.startsWith('stall')) {
        width = 3.24;
        depth = 2.19;
      }
    }
    const top = center.y + height;
    if (kind === 'lamp_post' || kind === 'well' || kind === 'signpost') {
      world.addCircle(center.x, center.z, kind === 'well' ? 1.1 : .27, top, kind);
      continue;
    }
    const cosine = Math.cos(yaw), sine = Math.sin(yaw);
    if (Math.abs(cosine * sine) < .001) {
      const halfEast = (Math.abs(cosine) * width + Math.abs(sine) * depth) / 2;
      const halfSouth = (Math.abs(sine) * width + Math.abs(cosine) * depth) / 2;
      world.addBox(center.x - halfEast, center.z - halfSouth, center.x + halfEast, center.z + halfSouth, top, kind);
    } else {
      const halfEast = (Math.abs(cosine) * width + Math.abs(sine) * depth) / 2;
      const count = Math.ceil(halfEast * 2 / (depth < 1 ? .35 : .77));
      const span = halfEast * 2 / count;
      for (let index = 0; index < count; index++) {
        const offset = (index + .5) * span - halfEast;
        const along = offset * cosine / sine, across = -offset * sine / cosine;
        const high = Math.min(along + width / Math.abs(2 * sine), across + depth / Math.abs(2 * cosine));
        const low = Math.max(along - width / Math.abs(2 * sine), across - depth / Math.abs(2 * cosine));
        world.addBox(center.x + offset - span / 2, center.z + low, center.x + offset + span / 2, center.z + high, top, kind);
      }
    }
  }
  const owned = new Set(world.colliders.slice(start));
  return () => {
    if (world.groundHeight === groundHeight) world.groundHeight = previous;
    for (let index = world.colliders.length - 1; index >= 0; index--) {
      if (owned.has(world.colliders[index])) world.colliders.splice(index, 1);
    }
  };
}
