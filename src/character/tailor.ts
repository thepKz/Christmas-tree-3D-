import * as THREE from 'three';
import type { Tier } from '../types';
import type { Bone, Point } from './rig';

export const cloth = 0, leather = 1, gold = 2, skin = 3, hair = 4, face = 5, gem = 6, knit = 7;
export type Ring = [height: number, width: number, depth: number, centre?: number, offset?: number];
type Dye = [colour: string, material: number, ink?: number];
type Shape = (vertex: THREE.Vector3, angle: number, row: number) => void;
const tau = 2 * Math.PI;

export function atelier(tier: Tier, bones: Record<Bone, THREE.Bone>, female: boolean) {
  const positions: number[] = [], colours: number[] = [], data: number[] = [], coords: number[] = [];
  const indices: number[] = [], joints: number[] = [], weights: number[] = [];
  const names = Object.keys(bones) as Bone[];
  const vertex = new THREE.Vector3();
  const tone = new THREE.Color();

  function stitch(bone: Bone, dye: Dye, horizontal: number, vertical: number, pen: number) {
    const [colour, material, ink = 1] = dye;
    let neighbor = bone, blend = 0;
    if (bone === 'spine') {
      neighbor = 'hips';
      blend = 1 - THREE.MathUtils.smoothstep(vertex.y, .915, 1.12);
    } else if (bone === 'scarf' || bone === 'locks') {
      neighbor = bone === 'scarf' ? 'fringe' : 'tips';
      blend = 1 - THREE.MathUtils.smoothstep(vertex.y, bone === 'scarf' ? .96 : 1.19, bone === 'scarf' ? 1.07 : 1.33);
    } else if (bone === 'hem') {
      neighbor = vertex.z > 0 ? 'front' : 'back';
      blend = (1 - THREE.MathUtils.smoothstep(vertex.y, .72, .914)) * THREE.MathUtils.smoothstep(Math.abs(vertex.z),.0,.119);
    } else if (bone.endsWith('UpperArm') || bone.endsWith('UpperLeg')) {
      neighbor = bone.replace('Upper', 'Lower') as Bone;
      const pivot = bone.endsWith('Arm') ? .933 : .448;
      blend = 1 - THREE.MathUtils.smoothstep(vertex.y, pivot - .052, pivot + .052);
    }
    positions.push(...vertex.toArray());
    colours.push(...tone.set(colour).toArray());
    data.push(material, ink * pen);
    coords.push(horizontal, vertical);
    joints.push(names.indexOf(bone), names.indexOf(neighbor), 0, 0);
    weights.push(1 - blend, blend, 0, 0);
  }

  function connect(index: number, columns: number) {
    const previous = index - columns;
    indices.push(previous - 1, previous, index, previous - 1, index, index - 1);
  }

  function lathe(bone: Bone, dye: Dye, rings: Ring[], segments = 14, sculpt?: Shape) {
    const steps = Math.max(5, Math.round(segments * [.58, .82, 1][tier]));
    const start = positions.length / 3;
    const material = dye[1];
    const circumference = Math.max(...rings.map(ring => ring[1])) * tau;
    for (const [row, [height, width, depth, centre = 0, offset = 0]] of rings.entries()) {
      for (let column = 0; column <= steps; column++) {
        const angle = (column / steps - .5) * tau;
        vertex.set(centre + Math.sin(angle) * width, height, offset + Math.cos(angle) * depth);
        sculpt?.(vertex, angle, row);
        let horizontal = column / steps * circumference * 3.4, vertical = vertex.y * 3.4;
        if (material === face) {
          horizontal = .5 + angle / (female ? 2.03 : 1.82);
          vertical = (female ? .552 : .59) + (vertex.y - 1.458) / (female ? .208 : .19);
        } else if (material === hair) {
          horizontal = column / steps;
          vertical = row / (rings.length - 1);
        }
        stitch(bone, dye, horizontal, vertical, Math.min(1, width * 106));
        if (row && column) connect(positions.length / 3 - 1, steps + 1);
      }
    }
    const end = positions.length / 3 - 1 - steps;
    for (let column = 1; column < steps - 1; column++) {
      indices.push(start, start + column + 1, start + column, end, end + column, end + column + 1);
    }
  }

  function piping(bone: Bone, dye: Dye, path: Point[], radius: number, steps = 5) {
    const points = path.map(point => new THREE.Vector3(...point));
    const tangent = new THREE.Vector3(), across = new THREE.Vector3(), out = new THREE.Vector3(0, 0, 1);
    for (const [row, point] of points.entries()) {
      tangent.subVectors(points[Math.min(points.length - 1, row + 1)], points[Math.max(0, row - 1)]).normalize();
      if (Math.abs(tangent.dot(out)) > .99) out.set(1, 0, 0);
      across.crossVectors(tangent, out).normalize();
      out.crossVectors(across, tangent).normalize();
      for (let column = 0; column <= steps; column++) {
        const angle = column * tau / steps;
        vertex.copy(point).addScaledVector(across, Math.sin(angle) * radius).addScaledVector(out, Math.cos(angle) * radius);
        stitch(bone, dye, column / steps, row / points.length, .24);
        if (row && column) connect(positions.length / 3 - 1, steps + 1);
      }
    }
  }

  function jewel(bone: Bone, dye: Dye, [centre, height, offset]: Point, size: number, stretch = 1) {
    lathe(bone, dye, [[height - size * stretch, .0004, .0004, centre, offset],
      [height, size, size * .78, centre, offset], [height + size * stretch, .0004, .0004, centre, offset]], 7);
  }

  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geometry.setAttribute('surface', new THREE.Float32BufferAttribute(data, 2));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return { lathe, piping, jewel, finish };
}
