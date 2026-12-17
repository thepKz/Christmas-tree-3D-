import * as THREE from 'three';

const cube = new THREE.BoxGeometry();
const card = new THREE.PlaneGeometry();
const white = new THREE.Color(0xffffff);
export const finish = { plain: 0, timber: 1, snow: 2, stone: 3, wreath: 4, pane: 5, glow: 6, atlas: 7, glass: 8 } as const;

export class Batch {
  private positions: number[] = [];
  private normals: number[] = [];
  private coords: number[] = [];
  private paints: number[] = [];
  private indices: number[] = [];
  frame = new THREE.Matrix4();

  append(shape: THREE.BufferGeometry, matrix: THREE.Matrix4, colour: THREE.ColorRepresentation, kind = 0,
    repeatEast = 1, repeatUp = 1) {
    const { position, normal, color, uv } = shape.attributes;
    const vertex = new THREE.Vector3(), tint = new THREE.Color(colour), baked = new THREE.Color();
    const basis = new THREE.Matrix3().getNormalMatrix(matrix);
    const offset = this.positions.length / 3;
    for (let index = 0; index < position.count; index++) {
      vertex.fromBufferAttribute(position, index).applyMatrix4(matrix);
      this.positions.push(vertex.x, vertex.y, vertex.z);
      vertex.fromBufferAttribute(normal, index).applyNormalMatrix(basis);
      this.normals.push(vertex.x, vertex.y, vertex.z);
      this.coords.push((uv?.getX(index) ?? 0) * repeatEast, (uv?.getY(index) ?? 0) * repeatUp);
      const shade = color ? baked.fromBufferAttribute(color, index) : white;
      this.paints.push(shade.r * tint.r, shade.g * tint.g, shade.b * tint.b, kind);
    }
    const total = shape.index?.count ?? position.count;
    for (let index = 0; index < total; index++) this.indices.push(offset + (shape.index?.getX(index) ?? index));
  }

  piece(shape: THREE.BufferGeometry, east: number, up: number, south: number, width: number, height: number,
    depth: number, colour: number, kind = 0, tilt = 0, yaw = 0) {
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, tilt, 'YXZ'));
    local.scale(new THREE.Vector3(width, height, depth)).setPosition(east, up, south);
    const tile = kind === finish.timber || kind === finish.snow || kind === finish.stone;
    this.append(shape, local.premultiply(this.frame), colour, kind, tile ? width / 2.8 : 1, tile ? height / 2.8 : 1);
  }

  box(east: number, up: number, south: number, width: number, height: number, depth: number, colour: number,
    kind = 0, tilt = 0, yaw = 0) {
    this.piece(cube, east, up, south, width, height, depth, colour, kind, tilt, yaw);
  }

  panel(east: number, up: number, south: number, width: number, height: number, colour: number, kind: number, yaw = 0) {
    this.piece(card, east, up, south, width, height, 1, colour, kind, 0, yaw);
  }

  beam(start: THREE.Vector3, end: THREE.Vector3, size: number, colour: number) {
    const axis = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
    const local = new THREE.Matrix4().compose(start.clone().lerp(end,.5), rotation, new THREE.Vector3(size,axis.length(),size));
    this.append(cube, local.premultiply(this.frame), colour);
  }

  get indexCount() { return this.indices.length; }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('paint', new THREE.Float32BufferAttribute(this.paints, 4));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.coords, 2));
    return geometry;
  }
}
