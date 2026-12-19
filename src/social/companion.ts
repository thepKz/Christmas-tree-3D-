import { MathUtils, PlaneGeometry, Ray, Vector3, type InstancedMesh, type Mesh } from 'three';
import type { BoxCollider } from '../core/world';
import type { Ctx } from '../types';
import { jumpArc } from '../character/physics.ts';

const { clamp, damp, smoothstep } = MathUtils;
const { atan2, cos, sin, hypot, PI } = Math;
const spacing = 1.39, personal = .72, radius = .35;
const shoulders = [1.98, -1.98, 2.42, -2.42, 2.81, -2.81, PI, 1.58, -1.58];
const turns = [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.62, -2.62, PI];
const wrap = (angle: number) => atan2(sin(angle), cos(angle));

function footing({ scene, world }: Ctx) {
  const snow = scene?.getObjectByName('snow/streets') as Mesh | undefined;
  const terrain = world.groundHeight;
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
  const first = new Vector3(), second = new Vector3(), third = new Vector3(), hit = new Vector3();
  return (east: number, south: number) => {
    const height = world.groundHeight(east, south);
    const floor = world.floorAt(east, south, height, 0);
    const grid = snow?.geometry;
    if (world.groundHeight !== terrain || floor > height || !snow?.visible || !snow.parent?.visible) return floor;
    if (!(grid instanceof PlaneGeometry) || !grid.index) return floor;
    const { width, height: depth, widthSegments: columns, heightSegments: rows } = grid.parameters;
    const column = Math.floor((east / width + .5) * columns), row = Math.floor((south / depth + .5) * rows);
    if (column < 0 || column >= columns || row < 0 || row >= rows) return floor;
    const start = (row * columns + column) * 6;
    ray.origin.set(east, height + 1, south);
    for (let index = start; index < start + 6; index += 3) {
      first.fromBufferAttribute(grid.attributes.position, grid.index.getX(index));
      second.fromBufferAttribute(grid.attributes.position, grid.index.getX(index + 1));
      third.fromBufferAttribute(grid.attributes.position, grid.index.getX(index + 2));
      if (ray.intersectTriangle(first, second, third, false, hit) && Math.abs(hit.y - height) < .35) return hit.y;
    }
    return floor;
  };
}

function obstacles({ world, scene }: Ctx) {
  const village = scene?.getObjectByName('village');
  const props = scene?.getObjectByName('Đêm Giáng sinh');
  const fixtures = [['Người tuyết', .52], ['Biển thư', .68], ['Hang đá', 1.65]] as const;
  const fixed = fixtures.map(([name, size]) => ({ node: props?.getObjectByName(name), size }));
  const lanterns = props?.getObjectByName('Đường đèn ông sao') as InstancedMesh | undefined;
  const boxes: BoxCollider[] = [];
  const circles: { x: number; z: number; r: number }[] = [];
  let count = 0;
  function mark(east: number, south: number, size: number) {
    const item = circles[count++] ??= { x: 0, z: 0, r: 0 };
    item.x = east;
    item.z = south;
    item.r = size + radius;
  }
  function instances(batch: InstancedMesh | undefined, size: number) {
    if (!batch?.visible) return;
    const matrices = batch.instanceMatrix.array;
    for (let index = 0; index < batch.count; index++) mark(matrices[index * 16 + 12], matrices[index * 16 + 14], size);
  }
  function scan(player: Vector3) {
    count = boxes.length = 0;
    const ground = world.groundHeight(player.x, player.z);
    for (const item of world.colliders) {
      if (item.top <= ground + .05) continue;
      if (item.kind === 'circle') {
        if (Math.abs(item.x - player.x) < 9 + item.r && Math.abs(item.z - player.z) < 9 + item.r) {
          mark(item.x, item.z, item.r + (item.tag === 'santa' ? .31 : 0));
        }
      } else if (item.minX < player.x + 9 && item.maxX > player.x - 9 && item.minZ < player.z + 9 && item.maxZ > player.z - 9) boxes.push(item);
    }
    if (props?.visible) {
      for (const { node, size } of fixed) if (node) mark(node.position.x, node.position.z, size);
      instances(lanterns, .21);
    }
    if (village?.visible) {
      for (const mesh of village.children) {
        if (mesh.name === 'villagers/near' || mesh.name === 'villagers/far') instances(mesh as InstancedMesh, .4);
        if (mesh.name === 'village/snowfriend') mark(mesh.position.x, mesh.position.z, .46);
      }
    }
  }
  function clear(east: number, south: number, margin = 0) {
    if (east ** 2 + south ** 2 > 70 ** 2) return false;
    for (let index = 0; index < count; index++) {
      const item = circles[index];
      if ((east - item.x) ** 2 + (south - item.z) ** 2 < (item.r + margin) ** 2) return false;
    }
    for (const box of boxes) {
      if ((east - clamp(east, box.minX, box.maxX)) ** 2 + (south - clamp(south, box.minZ, box.maxZ)) ** 2 < (radius + margin) ** 2) return false;
    }
    return true;
  }
  return { scan, clear };
}

export function companion(ctx: Ctx, still: boolean) {
  const floor = footing(ctx), { scan, clear } = obstacles(ctx);
  const position = new Vector3(), previous = new Vector3(), look = new Vector3();
  const state = { position, look, yaw: 0, glance: 0, speed: 0, grounded:true, vertical:0, anticipation:0 };

  function land() {
    state.grounded = true;
    state.vertical = state.anticipation = 0;
  }

  function footingStep(dt: number, spawn: boolean) {
    const ground = floor(position.x,position.z);
    if (spawn) land();
    if (!spawn && state.grounded && state.speed > .4 && !still) {
      const distance = state.speed*.24;
      const east = position.x+sin(state.yaw)*distance, south = position.z+cos(state.yaw)*distance;
      const rise = floor(east,south)-ground;
      if (rise > jumpArc.stepHeight && rise <= .62 && clear(east,south) &&
        floor((position.x+east)/2,(position.z+south)/2) < ground+.09) {
        state.anticipation += dt/jumpArc.anticipation;
        if (state.anticipation >= 1) {
          state.grounded = false;
          state.anticipation = 0;
          state.vertical = jumpArc.launch;
        }
      } else state.anticipation = 0;
    } else state.anticipation = 0;
    if (!state.grounded) {
      const gravity = jumpArc.gravity*(state.vertical > 0 ? 1 : 1.6);
      position.y += (state.vertical-.5*gravity*dt)*dt;
      state.vertical -= gravity*dt;
      if (position.y <= ground) land();
    }
    if (state.grounded) position.y = ground;
  }
  let ready = false, heading = 0, resting = 0, steering = 0;

  function slot(player: Vector3, bearing: number, ahead: number) {
    const east = sin(heading) * ahead, south = cos(heading) * ahead;
    let best = Infinity, angle = bearing;
    for (const offset of shoulders) {
      const candidate = heading + offset;
      const side = player.x + sin(candidate) * spacing, back = player.z + cos(candidate) * spacing;
      const cost = Math.abs(wrap(candidate - bearing)) * 1.1 + Math.abs(Math.abs(offset) - 1.98)
        + (Math.abs(sin(offset)) < .5 ? 1.25 : 0)
        + (clear(side, back, .07) ? 0 : 5)
        + (clear(side + east * .5, back + south * .5, .1) ? 0 : 3)
        + (clear(side + east, back + south, .12) ? 0 : 1.6);
      if (cost < best) { best = cost; angle = candidate; }
    }
    return angle;
  }

  function place(player: Vector3, angle: number) {
    for (const distance of [spacing, 1.72, 1.2, 1.96, .93, personal, 2.48, 3.1]) {
      for (let index = 0; index < 32; index++) {
        const direction = angle + (index % 2 ? index + 1 : -index) * PI / 32;
        const east = player.x + sin(direction) * distance, south = player.z + cos(direction) * distance;
        if (clear(east, south)) return position.set(east, 0, south);
      }
    }
    return position.set(player.x + sin(angle) * spacing, 0, player.z + cos(angle) * spacing);
  }

  function move(player: Vector3, east: number, south: number, dt: number, limit: number) {
    const step = Math.min(limit * dt, hypot(east, south));
    const aim = atan2(east, south);
    const ahead = Math.min(.64, step * .19 / Math.max(dt, .001));
    let best = Infinity, chosen = 0;
    for (const turn of turns) {
      const lateral = sin(aim + turn), forward = cos(aim + turn);
      const side = position.x + lateral * step, depth = position.z + forward * step;
      const gap = hypot(side - player.x, depth - player.z);
      if (gap < personal || !clear(side, depth)) continue;
      const drift = Math.max(0, 1.25 - gap, gap - 1.75);
      const cost = Math.abs(turn) + .27 * Math.abs(turn - steering) + 7 * drift
        + (gap < 1.21 || gap > 1.98 ? 4 : 0)
        + (clear(side + lateral * ahead, depth + forward * ahead, .03) ? 0 : 1.9);
      if (cost < best) { best = cost; chosen = turn; }
      if (!turn && cost < .35) break;
    }
    const current = hypot(position.x - player.x, position.z - player.z);
    if (best >= 3 && current >= 1.21 && current < 1.95 && clear(position.x, position.z)) return 0;
    if (best === Infinity) {
      if (current < personal || !clear(position.x, position.z)) {
        place(player, atan2(position.x - player.x, position.z - player.z));
      }
      return 0;
    }
    steering = chosen;
    position.x += sin(aim + chosen) * step;
    position.z += cos(aim + chosen) * step;
    return step / Math.max(dt, .001);
  }

  function update(player: Vector3, yaw: number, dt: number) {
    const east = player.x - previous.x, south = player.z - previous.z;
    const distance = hypot(east, south), pace = distance / Math.max(dt, .001);
    const gap = hypot(position.x - player.x, position.z - player.z);
    const spawn = !ready || distance > 1 || gap > 7;
    const walking = !spawn && pace > .075;
    if (spawn) heading = yaw;
    else if (walking) heading += wrap(atan2(east, south) - heading) * (1 - Math.exp(-16 * dt));
    scan(player);
    state.speed = 0;
    if (spawn) {
      place(player, slot(player, yaw + 1.98, 0));
      state.yaw = atan2(player.x - position.x, player.z - position.z);
      ready = true;
      steering = resting = 0;
    } else if (walking || gap < 1.21 || gap > 1.47 || !clear(position.x, position.z, .08)) {
      const bearing = atan2(position.x - previous.x, position.z - previous.z);
      const angle = slot(player, bearing, walking ? Math.min(2, pace * .58) : 0);
      const offset = bearing + clamp(wrap(angle - bearing), -1.9 * dt, 1.9 * dt);
      const range = damp(hypot(position.x - previous.x, position.z - previous.z), spacing, 6, dt);
      const startEast = position.x, startSouth = position.z;
      const limit = clamp(pace + 1.25 + 3 * Math.max(0, gap - 1.55), 2.35, 7.2);
      state.speed = move(player, player.x + sin(offset) * range - startEast, player.z + cos(offset) * range - startSouth, dt, limit);
      if (state.speed > .065) {
        const direction = atan2(position.x - startEast, position.z - startSouth);
        state.yaw += clamp(wrap(direction - state.yaw) * (1 - Math.exp(-14 * dt)), -8 * dt, 8 * dt);
      }
    }
    previous.copy(player);
    footingStep(dt,spawn);
    resting = walking || state.speed > .065 ? 0 : resting + dt;
    const toward = atan2(player.x - position.x, player.z - position.z);
    if (resting > .24) {
      const open = clamp(wrap(heading - toward), -.55, .55);
      const turn = wrap(toward + open - state.yaw);
      state.yaw += clamp(turn * (1 - Math.exp(-6 * dt)), -2.5 * dt, 2.5 * dt);
    }
    const glance = still ? 1 : smoothstep(resting, .24, .75) * (.5 + .5 * sin(resting * 1.72));
    state.glance = clamp(wrap(toward - state.yaw), -.55, .55) * glance;
    const gaze = state.yaw + state.glance;
    look.set(position.x + sin(gaze), position.y, position.z + cos(gaze));
    return state;
  }
  function hold(player: Vector3, partner: Vector3, yaw: number) {
    land();
    previous.copy(player);
    position.copy(partner);
    state.yaw = heading = yaw;
    steering = resting = 0;
    ready = true;
  }
  return { update, position, hold, state, reset() { ready = false; land(); } };
}
