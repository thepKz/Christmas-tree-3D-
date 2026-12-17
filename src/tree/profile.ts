// The tree's analytic shape. Owned by the coordinator, read-only for lanes, so that the tree,
// ornaments, lights and memories lanes agree on where the canopy surface is without
// depending on each other's meshes. Units: metres, tree stands on y = 0.
import * as THREE from 'three';

export const TREE_HEIGHT = 8.4;     // trunk base to tip (star sits above)
export const TRUNK_HEIGHT = 0.8;    // bare trunk below the lowest branches
export const BASE_RADIUS = 3.2;     // canopy radius at the lowest whorl
export const TREE_SCALE = TREE_HEIGHT / 4.2;
export const STAR_Y = TREE_HEIGHT + 0.18 * TREE_SCALE;
export const STAR_TIP = STAR_Y + 0.278 * TREE_SCALE;
export const MEMORY_SCALE = 1.6;

/** Canopy outer radius at height y (0 below trunk / above tip). Slightly concave fir silhouette. */
export function radiusAt(y: number): number {
  if (y < TRUNK_HEIGHT || y > TREE_HEIGHT) return 0;
  const h = (y - TRUNK_HEIGHT) / (TREE_HEIGHT - TRUNK_HEIGHT); // 0 bottom .. 1 tip
  return BASE_RADIUS * Math.pow(1 - h, 1.08) * (1 - 0.06 * Math.sin(h * Math.PI));
}

/** Point on the canopy surface. h: 0..1 along canopy height, angle in radians, inset 0 = surface, 0.2 = 20% inward. */
export function surfacePoint(h: number, angle: number, inset = 0, out = new THREE.Vector3()): THREE.Vector3 {
  const y = TRUNK_HEIGHT + h * (TREE_HEIGHT - TRUNK_HEIGHT);
  const r = radiusAt(y) * (1 - inset);
  return out.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
}

/** Outward normal of the cone surface at (h, angle). */
export function surfaceNormal(_h: number, angle: number, out = new THREE.Vector3()): THREE.Vector3 {
  const slope = BASE_RADIUS / (TREE_HEIGHT - TRUNK_HEIGHT);
  return out.set(Math.cos(angle), slope, Math.sin(angle)).normalize();
}

/** The fairy-light garland: a spiral from bottom to tip. s: 0..1 along its length. */
export const GARLAND_TURNS = 7;
export function garlandPoint(s: number, out = new THREE.Vector3()): THREE.Vector3 {
  const h = 0.03 + s * 0.94;
  const a = s * GARLAND_TURNS * Math.PI * 2;
  return surfacePoint(h, a, -0.02, out);
}

export interface Slot { h: number; angle: number; position: THREE.Vector3; normal: THREE.Vector3; }

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
function makeSlots(n: number, hMin: number, hMax: number, phase: number, inset: number): Slot[] {
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const h = hMin + (hMax - hMin) * ((i + 0.5) / n);
    const angle = i * GOLDEN + phase;
    slots.push({ h, angle, position: surfacePoint(h, angle, inset), normal: surfaceNormal(h, angle) });
  }
  return slots;
}

/**
 * Memory frames (photos/videos). The tree lane must leave a small opening (fewer needles)
 * within MEMORY_CLEAR_RADIUS of each slot so frames sit inside the canopy, not on top of it.
 */
export const MEMORY_CLEAR_RADIUS = 0.32 * TREE_SCALE;
export function memorySlots(n: number): Slot[] {
  return makeSlots(n, 0.12, 0.72, 0.6, 0.06);
}

/** Ornament hang points (baubles etc.). Avoid memory slots: ornaments lane should skip slots closer than MEMORY_CLEAR_RADIUS. */
export function ornamentSlots(n: number): Slot[] {
  return makeSlots(n, 0.04, 0.9, 2.1, 0.02);
}
