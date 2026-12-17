import type { World } from '../core/world';

export type Spot = { x: number; z: number };
const cell = .75;
const edge = 96;
const size = 2 * edge + 1;
const grid = (metres: number) => Math.round(metres / cell) + edge;
const address = (spot: Spot) => grid(spot.x) + size * grid(spot.z);
const offsets = [-size, 1, size, -1, -size + 1, size + 1, size - 1, -size - 1];

export function snowPath(world: World, target: Spot) {
  const distance = new Int16Array(size * size);
  for (const item of world.colliders) {
    const radius = item.kind === 'circle' ? (item.tag === 'tree' ? 3.4 : item.r) + .4 : .4;
    const left = (item.kind === 'circle' ? item.x : item.minX) - radius;
    const right = (item.kind === 'circle' ? item.x : item.maxX) + radius;
    const top = (item.kind === 'circle' ? item.z : item.minZ) - radius;
    const bottom = (item.kind === 'circle' ? item.z : item.maxZ) + radius;
    for (let row = Math.max(0, grid(top)); row <= Math.min(size - 1, grid(bottom)); row++) {
      for (let col = Math.max(0, grid(left)); col <= Math.min(size - 1, grid(right)); col++) {
        const east = (col - edge) * cell, south = (row - edge) * cell;
        if (item.kind === 'circle' ? (east - item.x) ** 2 + (south - item.z) ** 2 <= radius ** 2 :
          east >= left && east <= right && south >= top && south <= bottom) distance[row * size + col] = -1;
      }
    }
  }
  const queue = new Uint16Array(size * size);
  queue[0] = address(target);
  distance[queue[0]] = 1;
  let count = 1;
  for (let head = 0; head < count; head++) {
    const here = queue[head];
    if (here < size || here >= distance.length - size || here % size === 0 || here % size === size - 1) continue;
    for (const offset of offsets) {
      const next = here + offset;
      if (distance[next]) continue;
      distance[next] = distance[here] + 1;
      queue[count++] = next;
    }
  }
  return (from: Spot) => {
    const start = address(from);
    let best = Infinity;
    let waypoint: Spot | undefined;
    for (const offset of offsets) {
      const cost = distance[start + offset];
      if (!(cost > 0)) continue;
      const east = ((start + offset) % size - edge) * cell;
      const south = (Math.floor((start + offset) / size) - edge) * cell;
      const score = cost + .04 * Math.hypot(target.x - east, target.z - south) + .02 * Math.hypot(east - from.x, south - from.z);
      if (score < best) {
        best = score;
        waypoint = { x: east, z: south };
      }
    }
    return waypoint;
  };
}
