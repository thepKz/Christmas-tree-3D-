import { Color, Vector3 } from 'three';
import { surfacePoint } from '../tree/profile';
import type { Tier } from '../types';
import { bronze, gold, pale, point, radial, Surface, turn } from './surface';

export function star(tier: Tier) {
  const frame = new Surface(), jewel = new Surface();
  const honey = new Color(0xf4a439);
  const rim = (index: number, scale: number, depth: number) => {
    const angle = index * turn / 10;
    const radius = (index % 2 ? 11.85 : 27.8) * scale;
    return point(Math.sin(angle) * radius, Math.cos(angle) * radius, depth);
  };
  for (const face of [-1, 1]) {
    for (let index = 0; index < 10; index++) {
      const next = index + face;
      const ridge = (corner: number) => rim(corner, 0.855, face * (corner % 2 ? 1.5 : 2.32));
      const peak = point(0, 0, face * 7.15);
      const tip = ridge(index), edge = ridge(next);
      frame.facet(peak, edge, tip, index % 2 ? honey : gold);
      const bevel = rim(index, 0.951, face * 2.05), adjacent = rim(next, 0.951, face * 2.05);
      const outer = rim(index, 1, 0.94 * face), neighbor = rim(next, 1, 0.94 * face);
      frame.facet(tip, edge, bevel, bronze);
      frame.facet(bevel, edge, adjacent, gold);
      frame.facet(bevel, adjacent, outer, pale);
      frame.facet(outer, adjacent, neighbor, pale);
      if (face === 1) {
        const back = rim(index, 1, -0.94), far = rim(next, 1, -0.94);
        frame.facet(outer, neighbor, back, gold);
        frame.facet(back, neighbor, far, honey);
      }
      const gem = (corner: number) => rim(corner, 0.37, face * (corner % 2 ? 6.2 : 5.68));
      const peakGem = point(0, 0, face * 8.6);
      jewel.facet(peakGem, gem(next), gem(index), index % 2 ? honey : pale);
      const inset = gem(index), insetNext = gem(next);
      const lower = inset.clone().multiplyScalar(0.76), lowerNext = insetNext.clone().multiplyScalar(0.76);
      frame.facet(inset, insetNext, lower, pale);
      frame.facet(lower, insetNext, lowerNext, gold);
      const high = index % 2 ? edge : tip, low = index % 2 ? tip : edge;
      const scroll = (along: number, across: number) => peak.clone().multiplyScalar(1 - along - across)
        .addScaledVector(high, along).addScaledVector(low, across).add(point(0, 0, face * 0.16));
      frame.wire([scroll(0.81, 0.02), scroll(0.41, 0.075), scroll(0.16, 0.18), scroll(0.13, 0.47),
        scroll(0.28, 0.54), scroll(0.34, 0.32), scroll(0.24, 0.27), scroll(0.22, 0.38)],
      0.194, [11, 15, 18][tier], tier === 2 ? 4 : 3, pale);
      if (index % 2 === 0) {
        const stud = tip.clone().lerp(peak, 0.33);
        const center = stud.clone().add(point(0, 0, face * 0.97));
        const cut = (corner: number) => stud.clone().add(point(Math.sin(corner * Math.PI / 3) * 0.77,
          Math.cos(corner * Math.PI / 3) * 0.77, 0));
        for (let corner = 0; corner < 6; corner++) frame.facet(center, cut(corner + face), cut(corner), pale);
      }
    }
  }
  frame.lathe(16, [[0, -7], [1.86, -9.45], [1.48, -12.2], [2.74, -14, pale], [1.77, -15.08],
    [2.52, -17.75], [2.96, -18.35, pale], [2.92, -19.3], [2.25, -19.46]], gold);
  return { frame: frame.finish(), jewel: jewel.finish() };
}

export function cascades(tier: Tier) {
  const satin = new Surface();
  const centers: Vector3[] = [];
  const colors = [new Color(0xe8bb79), new Color(0x982137), new Color(0xb13841)];
  const sections = [54, 72, 90][tier];
  const tracks = tier === 0 ? [1.015, 2.2] : [1.015, 2.2, 4.72];
  tracks.forEach((start, track) => {
    satin.grid(4 + tier, sections, (across, down) => {
      const height = 0.966 - (0.86 - 0.045 * track) * down;
      const angle = start + 0.215 * Math.sin(turn * 1.92 * height + track * 0.71);
      const phase = down * turn * (4.4 + 0.45 * track) + track * 2.1;
      const roll = 1.14 * Math.sin(phase * 0.71) + 0.43 * Math.cos(phase);
      const center = surfacePoint(height, angle).add(radial(Math.PI / 2 - angle, 0.052 - 0.082 * Math.cos(phase), 0));
      if (!across) centers.push(center.clone());
      const width = (across - 0.5) * (0.077 + 0.046 * down);
      const hem = 0.052 * Math.abs(2 * across - 1) * Math.pow(down, 50);
      const curl = 0.009 * Math.cos(across * turn) + Math.sin(roll) * width;
      center.add(radial(-angle, Math.cos(roll) * width, -hem));
      center.add(radial(Math.PI / 2 - angle, curl, 0));
      return [center, colors[track], across, down * 21];
    });
  });
  return { geometry: satin.finish(), centers };
}
