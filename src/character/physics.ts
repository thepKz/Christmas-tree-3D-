import { MathUtils, Vector3 } from 'three';
import type { World } from '../core/world';

const radius = .276, boundary = 70, stepHeight = .35;
const margin = .001;
const coyote = .12, buffer = .15;

export function locomotion(world: World, position: Vector3) {
  const safe = new Vector3(0,0,7), velocity = new Vector3();
  let overlap = 0, stopped = 0, grace = 0, queued = 0, grounded = true;

  function clear(east: number, north: number, height: number, padding = radius-margin) {
    if (!Number.isFinite(east+north+height) || east*east+north*north > boundary**2) return false;
    for (const collider of world.colliders) {
      if (height >= collider.top - .05) continue;
      if (collider.kind === 'circle') {
        if ((east-collider.x)**2+(north-collider.z)**2 < (padding+collider.r)**2) return false;
      } else {
        if (east < collider.minX-padding || east > collider.maxX+padding) continue;
        const width = east - MathUtils.clamp(east,collider.minX,collider.maxX);
        const depth = north - MathUtils.clamp(north,collider.minZ,collider.maxZ);
        if (width**2 + depth**2 < padding**2) return false;
      }
    }
    return true;
  }

  function reset(east: number, north: number) {
    const ground = world.groundHeight(east,north);
    const level = world.floorAt(east,north,ground,radius);
    if (!clear(east,north,level)) return false;
    position.set(east,level,north);
    safe.copy(position);
    velocity.setScalar(0);
    overlap = stopped = queued = 0;
    grace = coyote;
    grounded = true;
    return true;
  }

  function spawn(east = 0, north = 7, occupied?: Pick<Vector3,'x' | 'z'>) {
    const place = (left: number, front: number) =>
      (!occupied || (left-occupied.x)**2+(front-occupied.z)**2 >= .49) && reset(left,front);
    if (place(east,north)) return;
    if (occupied && (place(east+.88,north) || place(east-.88,north))) return;
    for (let distance = .5; distance <= 60; distance += .5) {
      for (let index = 0; index < 12; index++) {
        const heading = index * Math.PI / 6;
        if (place(east + Math.cos(heading)*distance,north + Math.sin(heading)*distance)) return;
      }
    }
    position.copy(safe);
    velocity.setScalar(0);
  }

  function escape() {
    const resolved = world.resolve(position.x,position.z,position.y,radius+.09);
    if (Math.hypot(resolved.x-position.x,resolved.z-position.z) > .002 && reset(resolved.x,resolved.z)) return;
    if (!clear(position.x,position.z,position.y)) {
      for (const collider of world.colliders) {
        if (collider.kind === 'circle' && Math.hypot(position.x-collider.x,position.z-collider.z)<margin
          && reset(collider.x+collider.r+radius+.01,collider.z)) return;
      }
    }
    if (!reset(safe.x,safe.z)) spawn();
  }

  function propAt(east: number, north: number) {
    for (const obstacle of world.colliders) {
      if (obstacle.top <= position.y + stepHeight) continue;
      if (obstacle.kind === 'circle') {
        if (obstacle.r <= 1.1 && (east-obstacle.x)**2+(north-obstacle.z)**2 < (obstacle.r+radius)**2) return true;
      } else if (obstacle.maxX-obstacle.minX <= 2 && obstacle.maxZ-obstacle.minZ <= 2 &&
        (east-MathUtils.clamp(east,obstacle.minX,obstacle.maxX))**2 +
        (north-MathUtils.clamp(north,obstacle.minZ,obstacle.maxZ))**2 < radius**2) return true;
    }
    return false;
  }

  function stepBody(dt: number, targetX: number, targetZ: number, jump: boolean) {
    const terrain = world.groundHeight(position.x, position.z);
    if (!Number.isFinite(position.lengthSq()) || position.y < terrain - .38) {
      spawn();
      return { speed:0, grounded, jumped:false };
    }
    const originalX = position.x, originalZ = position.z;
    if (jump) queued = buffer;
    const jumped = queued > 0 && (grounded || grace > 0);
    if (jumped) {
      grace = queued = 0;
      velocity.y = 5.45;
      grounded = false;
    }
    grace = grounded ? coyote : Math.max(0,grace-dt);
    queued = Math.max(0,queued-dt);
    const acceleration = !grounded ? 5 : targetX || targetZ ? 18 : 24;
    velocity.x = MathUtils.damp(velocity.x,targetX,acceleration,dt);
    velocity.z = MathUtils.damp(velocity.z,targetZ,acceleration,dt);
    const distance = Math.hypot(position.x,position.z);
    const push = MathUtils.smoothstep(distance, boundary-3,boundary)*5.3 / Math.max(distance,1);
    let east = position.x + (velocity.x - position.x*push)*dt;
    let north = position.z + (velocity.z - position.z*push)*dt;
    const limit = Math.max(1,Math.hypot(east,north)/Math.max(boundary,distance - dt*3));
    east /= limit;
    north /= limit;
    const step = grounded ? stepHeight : 0;
    const stationary = grounded && east === originalX && north === originalZ && clear(east,north,position.y,radius);
    if (!stationary) {
      let corrected = world.resolve(east,north,position.y+step-.05,radius);
      const pushX = corrected.x-east, pushZ = corrected.z-north;
      const depth = Math.hypot(pushX,pushZ);
      if (grounded && depth > 1e-6 && depth <= radius) {
        const normalX = pushX/depth, normalZ = pushZ/depth;
        const inward = Math.min(0,velocity.x*normalX + velocity.z*normalZ);
        velocity.x -= inward*normalX;
        velocity.z -= inward*normalZ;
        const tangent = velocity.z*normalX - velocity.x*normalZ;
        const assist = Math.hypot(targetX,targetZ)*.48;
        if (Math.abs(tangent) < assist && propAt(east,north)) {
          const slide = (tangent < -1e-6 ? -assist : assist) - tangent;
          corrected = world.resolve(corrected.x-normalZ*slide*dt,corrected.z+normalX*slide*dt,position.y+step-.05,radius);
          velocity.x -= normalZ*slide;
          velocity.z += normalX*slide;
        }
        const feet = position.y+step-.05;
        if (!clear(corrected.x,corrected.z,feet) && clear(originalX,originalZ,feet)) {
          const bearing = Math.atan2(normalZ,normalX);
          const side = tangent < 0 ? -1 : 1;
          corrected.x = originalX;
          corrected.z = originalZ;
          for (let probe = 0; probe < 5; probe++) {
            const angle = bearing + side*(probe%2 ? -1 : 1)*(2-Math.floor(probe/2))*Math.PI/4;
            const deltaX = Math.cos(angle)*assist, deltaZ = Math.sin(angle)*assist;
            if (!clear(originalX+deltaX*dt,originalZ+deltaZ*dt,feet)) continue;
            corrected.x += deltaX*dt;
            corrected.z += deltaZ*dt;
            velocity.x = deltaX;
            velocity.z = deltaZ;
            break;
          }
        }
      }
      const level = world.groundHeight(corrected.x,corrected.z);
      const displacement = (corrected.x-originalX)**2 + (corrected.z-originalZ)**2;
      if (level - position.y <= stepHeight && displacement <= .36**2) {
        position.x = corrected.x;
        position.z = corrected.z;
      }
    }
    const previousHeight = position.y;
    const floor = world.floorAt(position.x,position.z,position.y+step-stepHeight,grounded ? radius*2 : radius);
    velocity.y -= 17.8*dt;
    position.y += velocity.y*dt;
    const snap = stationary ? .085 : stepHeight+1e-6;
    grounded = position.y <= floor || (grounded && previousHeight-floor <= snap);
    if (grounded) { position.y = floor; velocity.y = 0; }
    let speed = Math.hypot(position.x-originalX,position.z-originalZ) / Math.max(.00001,dt);
    const free = (stationary && position.y >= previousHeight) || clear(position.x,position.z,position.y);
    overlap = free || distance > boundary ? 0 : overlap+dt;
    stopped = speed < .02 && distance < boundary-1 && Math.hypot(targetX,targetZ) > .1 ? stopped+dt : 0;
    if (free && grounded && stopped === 0 && position.distanceToSquared(safe) > .49) safe.copy(position);
    if (overlap >= .5-margin || stopped >= 1.5-margin) { escape(); speed = 0; }
    return { speed, grounded, jumped };
  }
  function advance(dt: number, targetX: number, targetZ: number, jump: boolean) {
    if (dt <= .04) return stepBody(dt,targetX,targetZ,jump);
    const first = stepBody(dt/2,targetX,targetZ,jump);
    const second = stepBody(dt/2,targetX,targetZ,false);
    return { speed:(first.speed+second.speed)/2, grounded, jumped:first.jumped || second.jumped };
  }
  return { velocity, spawn, advance };
}

export function boomLimit(world: World, pivot: Vector3, ray: Vector3, distance: number, subject?: Vector3, pad = .16) {
  let nearest = distance;
  for (const collider of world.colliders) {
    if (subject && collider.kind === 'circle' && collider.tag === 'santa' &&
        (collider.x-subject.x)**2 + (collider.z-subject.z)**2 < .01) continue;
    const top = collider.top + pad;
    if (pivot.y > top && pivot.y + ray.y*nearest > top) continue;
    let entry: number, exit: number;
    if (collider.kind === 'circle') {
      const east = pivot.x-collider.x, north = pivot.z-collider.z;
      const projected = ray.x*east + ray.z*north, norm = ray.x**2+ray.z**2;
      const determinant = projected**2 - norm*(east**2+north**2-(collider.r+pad)**2);
      if (determinant < 0 || norm < 1e-8) continue;
      entry = (-projected-Math.sqrt(determinant))/norm;
      exit = (-projected+Math.sqrt(determinant))/norm;
    } else {
      const across = ray.x || 1e-9, along = ray.z || 1e-9;
      const left = (collider.minX-pad-pivot.x)/across, right = (collider.maxX+pad-pivot.x)/across;
      const front = (collider.minZ-pad-pivot.z)/along, back = (collider.maxZ+pad-pivot.z)/along;
      entry = Math.max(Math.min(left,right),Math.min(front,back));
      exit = Math.min(Math.max(left,right),Math.max(front,back));
    }
    if (pivot.y > top && ray.y < 0) entry = Math.max(entry,(top-pivot.y)/ray.y);
    if (exit >= Math.max(0,entry) && pivot.y+Math.max(0,entry)*ray.y <= top+margin) nearest = Math.min(nearest,entry-.025);
  }
  return Math.max(.08,nearest);
}
