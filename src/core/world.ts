// Shared physical world for walking (round 3). Coordinator-owned.
// Lanes register static colliders (houses, tree, props) and the terrain lane provides ground height.
// The character lane queries it. Kept 2.5D on purpose: XZ circles/boxes + a height field are enough
// for a village and cost almost nothing per frame.

export interface BoxCollider { kind: 'box'; minX: number; minZ: number; maxX: number; maxZ: number; top: number; tag?: string }
export interface CircleCollider { kind: 'circle'; x: number; z: number; r: number; top: number; tag?: string }
export type Collider = BoxCollider | CircleCollider;

export class World {
  readonly colliders: Collider[] = [];
  /** Terrain height at (x, z) in metres. Environment/village lane replaces this; default flat ground. */
  groundHeight: (x: number, z: number) => number = () => 0;

  addBox(minX: number, minZ: number, maxX: number, maxZ: number, top = 3, tag?: string) {
    this.colliders.push({ kind: 'box', minX, minZ, maxX, maxZ, top, tag });
  }
  addCircle(x: number, z: number, r: number, top = 3, tag?: string) {
    this.colliders.push({ kind: 'circle', x, z, r, top, tag });
  }

  /**
   * Push a body of radius `radius` standing at (x, z) with feet at height `y` out of every collider taller than its feet.
   * Returns the corrected position; mutates nothing.
   */
  resolve(x: number, z: number, y: number, radius: number): { x: number; z: number } {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.colliders) {
        if (y >= c.top - 0.05) continue; // standing on top of it
        if (c.kind === 'circle') {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
          if (d < min && d > 1e-6) { x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; }
        } else {
          const cx = Math.max(c.minX, Math.min(x, c.maxX)), cz = Math.max(c.minZ, Math.min(z, c.maxZ));
          const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
          if (d < radius) {
            if (d > 1e-6) { x = cx + (dx / d) * radius; z = cz + (dz / d) * radius; }
            else { // centre inside the box: push out along the shallowest axis
              const pens = [x - c.minX, c.maxX - x, z - c.minZ, c.maxZ - z];
              const i = pens.indexOf(Math.min(...pens));
              if (i === 0) x = c.minX - radius; else if (i === 1) x = c.maxX + radius;
              else if (i === 2) z = c.minZ - radius; else z = c.maxZ + radius;
            }
          }
        }
      }
    }
    return { x, z };
  }

  /** Highest walkable surface under (x, z): terrain or the top of a collider the body is above. */
  floorAt(x: number, z: number, feetY: number, radius: number): number {
    let h = this.groundHeight(x, z);
    for (const c of this.colliders) {
      if (c.top > feetY + 0.35) continue; // too high to step onto
      const inside = c.kind === 'circle'
        ? Math.hypot(x - c.x, z - c.z) < c.r + radius * 0.5
        : x > c.minX - radius * 0.5 && x < c.maxX + radius * 0.5 && z > c.minZ - radius * 0.5 && z < c.maxZ + radius * 0.5;
      if (inside) h = Math.max(h, c.top);
    }
    return h;
  }
}
