// Pure maths for the snowball fight, kept free of DOM so node --test can check it.
import { Vector3 } from 'three';

export const MATCH = {
  win: 10, hearts: 5, ammo: 3, foes: 5,
  reload: 0.8, cooldown: 0.28, windup: 0.8, foeEvery: 4.5,
  throwSpeed: 14, foeSpeed: 6.5, assistDeg: 25, playerRadius: 0.5,
} as const;

/** Nearest target inside a cone of `deg` degrees (horizontal) around `dir`, or null. */
export function aimAssist(from: Vector3, dir: Vector3, targets: Vector3[], deg: number): Vector3 | null {
  const fx = dir.x, fz = dir.z, fl = Math.hypot(fx, fz) || 1;
  const cos = Math.cos((deg * Math.PI) / 180);
  let best: Vector3 | null = null, bestD = Infinity;
  for (const t of targets) {
    const dx = t.x - from.x, dz = t.z - from.z, d = Math.hypot(dx, dz);
    if (d < 0.5 || d > 18) continue;
    if ((dx * fx + dz * fz) / (d * fl) < cos) continue;
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

/** Launch velocity that reaches `to` from `from` with horizontal speed derived from `speed` under gravity `g`. */
export function ballistic(from: Vector3, to: Vector3, speed: number, g: number): Vector3 {
  const dx = to.x - from.x, dz = to.z - from.z, dy = to.y - from.y;
  const flat = Math.hypot(dx, dz);
  const t = Math.max(0.25, flat / speed);
  return new Vector3(dx / t, dy / t + 0.5 * g * t, dz / t);
}

type Collider = { kind: 'box'; minX: number; minZ: number; maxX: number; maxZ: number; top: number }
  | { kind: 'circle'; x: number; z: number; r: number; top: number };

/** True when the XZ segment a->b (stopping 0.6 m short of b) passes through a collider taller than 0.5 m. */
export function segmentBlocked(ax: number, az: number, bx: number, bz: number, colliders: readonly Collider[]) {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 0.7) return false;
  const steps = Math.ceil((len - 0.6) / 0.25);
  for (let i = 1; i <= steps; i++) {
    const t = (i * 0.25) / len, x = ax + dx * t, z = az + dz * t;
    for (const c of colliders) {
      if (c.top < 0.5) continue;
      if (c.kind === 'circle' ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
    }
  }
  return false;
}
