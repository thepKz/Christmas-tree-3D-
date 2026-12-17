import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';

export const turn = 2 * Math.PI;
export const white = new Color(0xffffff);
export const gold = new Color(0xebbc68);
export const pale = new Color(0xffe6ac);
export const bronze = new Color(0x905321);
export const point = (right: number, up: number, front: number) => new Vector3(right, up, front);
export const radial = (angle: number, radius: number, height: number) =>
  point(Math.sin(angle) * radius, height, Math.cos(angle) * radius);

type Sample = [Vector3, Color?, number?, number?];
type Profile = [radius: number, height: number, tint?: Color][];

export class Surface {
  private positions: number[] = [];
  private colors: number[] = [];
  private coords: number[] = [];
  private triangles: number[] = [];
  private seams: [number, number][] = [];

  private vertex(position: Vector3, color = white, across = 0, down = 0) {
    this.positions.push(position.x, position.y, position.z);
    this.colors.push(color.r, color.g, color.b);
    this.coords.push(across, down);
    return this.positions.length / 3 - 1;
  }

  facet(first: Vector3, second: Vector3, third: Vector3, color: Color) {
    this.triangles.push(this.vertex(first, color), this.vertex(second, color), this.vertex(third, color));
  }

  grid(columns: number, rows: number, sample: (across: number, down: number, row: number) => Sample, wrap = false) {
    let previous: number[] = [];
    for (let row = 0; row <= rows; row++) {
      const current: number[] = [];
      let last: Vector3 | undefined;
      for (let column = 0; column <= columns; column++) {
        const across = column / columns, down = row / rows;
        const [position, color, horizontal = across, vertical = down] = sample(across, down, row);
        const index = last && last.distanceToSquared(position) < 1e-16
          ? current[column - 1] : this.vertex(position, color, horizontal, vertical);
        current.push(index);
        last = position;
        if (!column || !row) continue;
        const upper = previous[column - 1], lower = current[column - 1], next = previous[column];
        if (upper !== next) this.triangles.push(upper, lower, next);
        if (lower !== index) this.triangles.push(next, lower, index);
      }
      if (wrap && current[0] !== current[columns]) this.seams.push([current[0], current[columns]]);
      previous = current;
    }
  }

  lathe(sides: number, profile: Profile, tint: Color, sculpt?: (position: Vector3, angle: number, row: number) => void) {
    const top = profile[0][1], span = top - profile[profile.length - 1][1];
    this.grid(sides, profile.length - 1, (across, down, row) => {
      const [radius, height, color = tint] = profile[row];
      const angle = (across - 0.5) * turn;
      const position = radial(angle, radius, height);
      sculpt?.(position, angle, row);
      return [position, color, across, span ? (top - height) / span : down];
    }, true);
  }

  wire(path: Vector3[], radius: number, steps: number, sides: number, color: Color, rounded = false) {
    const curve = new CatmullRomCurve3(path);
    curve.arcLengthDivisions = steps * 4;
    const frames = curve.computeFrenetFrames(steps, false);
    const centers = curve.getSpacedPoints(steps);
    this.grid(sides, steps + (rounded ? 4 : 0), (across, down, row) => {
      const section = rounded ? row - 2 : row;
      const index = Math.min(steps, Math.max(0, section));
      const bend = (section - index) * Math.PI / 4;
      const width = radius * Math.cos(bend);
      const position = centers[index].clone()
        .addScaledVector(frames.tangents[index], radius * Math.sin(bend))
        .addScaledVector(frames.normals[index], width * Math.cos(turn * across))
        .addScaledVector(frames.binormals[index], -width * Math.sin(turn * across));
      return [position, color, across, rounded ? (index + 2 + Math.sin(bend)) / (steps + 4) : down];
    }, true);
  }

  finish() {
    const geometry = new BufferGeometry();
    geometry.setIndex(this.triangles);
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.coords, 2));
    geometry.computeVertexNormals();
    const normals = geometry.getAttribute('normal');
    const sum = new Vector3(), other = new Vector3();
    for (const [first, last] of this.seams) {
      sum.fromBufferAttribute(normals, first).add(other.fromBufferAttribute(normals, last)).normalize();
      normals.setXYZ(first, sum.x, sum.y, sum.z);
      normals.setXYZ(last, sum.x, sum.y, sum.z);
    }
    return geometry;
  }
}
