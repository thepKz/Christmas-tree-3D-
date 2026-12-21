import { BufferAttribute, Matrix3, Matrix4, Vector3, type BufferGeometry, type Group, type SkinnedMesh } from 'three';

// Garment detail geometry (lapels, buttons, pocket flaps, ribbed cuffs and hems) authored in Blender by
// tools/blender/garments/build.py on the VRoid model's rest pose. It is appended to the garment mesh as extra
// vertices (no existing vertex is moved), skinned to the same bones and textured from the same atlas, so it adds no
// draw call and deforms with the body.
/** Corrected garment shell vertices, authored offline (tools/blender/garments/sleeves.py): float32 rows of
 * [original xyz, corrected xyz, corrected normal xyz] in glTF scene space. Rows are matched by original position,
 * so vertex order, UV-seam duplicates and quantization do not matter. Returns how many vertices were corrected. */
export function correctGarmentShell(model: Group, table: ArrayBuffer): number {
  const body = model.getObjectByName('Body') as SkinnedMesh | undefined;
  if (!body?.isSkinnedMesh || table.byteLength % 36) return 0;
  const rows = new Float32Array(table);
  model.updateMatrixWorld(true);
  const toScene = new Matrix4().copy(model.matrixWorld).invert().multiply(body.matrixWorld);
  const toMesh = toScene.clone().invert();
  const normalToMesh = new Matrix3().getNormalMatrix(toMesh);
  const cell = .005, grid = new Map<string, number[]>();
  const at = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let row = 0; row < rows.length; row += 9) {
    const key = at(rows[row], rows[row + 1], rows[row + 2]);
    const list = grid.get(key);
    if (list) list.push(row); else grid.set(key, [row]);
  }
  const position = body.geometry.attributes.position, normal = body.geometry.attributes.normal;
  const point = new Vector3(), fixed = new Vector3();
  let corrected = 0;
  for (let index = 0; index < position.count; index++) {
    point.fromBufferAttribute(position, index).applyMatrix4(toScene);
    const cx = Math.floor(point.x / cell), cy = Math.floor(point.y / cell), cz = Math.floor(point.z / cell);
    let best = -1, bestDistance = 1e-6; // within 1 mm
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const row of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
        const distance = (rows[row] - point.x) ** 2 + (rows[row + 1] - point.y) ** 2 + (rows[row + 2] - point.z) ** 2;
        if (distance < bestDistance) { bestDistance = distance; best = row; }
      }
    }
    if (best < 0) continue;
    fixed.set(rows[best + 3], rows[best + 4], rows[best + 5]).applyMatrix4(toMesh);
    position.setXYZ(index, fixed.x, fixed.y, fixed.z);
    if (normal) {
      fixed.set(rows[best + 6], rows[best + 7], rows[best + 8]).applyMatrix3(normalToMesh).normalize();
      normal.setXYZ(index, fixed.x, fixed.y, fixed.z);
    }
    corrected++;
  }
  position.needsUpdate = true;
  if (normal) normal.needsUpdate = true;
  body.geometry.computeBoundingBox();
  body.geometry.computeBoundingSphere();
  return corrected;
}

export function appendGarmentDetail(model: Group, detail: Group): number {
  const body = model.getObjectByName('Body') as SkinnedMesh | undefined;
  let added = 0;
  if (!body?.isSkinnedMesh) return 0;
  detail.updateMatrixWorld(true);
  detail.traverse(node => {
    const part = node as SkinnedMesh;
    if (!part.isSkinnedMesh) return;
    added += merge(body, part);
  });
  return added;
}

function merge(body: SkinnedMesh, part: SkinnedMesh): number {
  const target = body.geometry, source = part.geometry;
  const bones = body.skeleton.bones;
  const remap = part.skeleton.bones.map(bone => bones.findIndex(candidate => candidate.name === bone.name));
  if (remap.some(index => index < 0)) return 0;
  const groups = target.groups;
  const oldIndex = target.index, partIndex = source.index;
  if (!oldIndex || !partIndex) return 0;
  if (groups.length && groups.some(group => group.start !== 0 || group.count !== oldIndex.count)) return 0;
  const toBody = new Matrix4().copy(body.bindMatrixInverse).multiply(part.bindMatrix);
  const normalMatrix = new Matrix3().getNormalMatrix(toBody);
  const count = target.attributes.position.count, extra = source.attributes.position.count;
  const point = new Vector3();
  for (const [name, attribute] of Object.entries(target.attributes)) {
    // read through getComponent so quantized / interleaved attributes come out as plain values
    const size = attribute.itemSize;
    const data = name === 'skinIndex' ? new Uint16Array((count + extra) * size) : new Float32Array((count + extra) * size);
    for (let index = 0; index < count; index++) {
      for (let k = 0; k < size; k++) data[index * size + k] = attribute.getComponent(index, k);
    }
    const from = source.attributes[name];
    for (let index = 0; index < extra; index++) {
      const at = (count + index) * size;
      const write = (values: number[]) => values.forEach((value, k) => { data[at + k] = value; });
      if (name === 'position') write(point.fromBufferAttribute(source.attributes.position, index).applyMatrix4(toBody).toArray());
      else if (name === 'normal' && from) write(point.fromBufferAttribute(from, index).applyMatrix3(normalMatrix).normalize().toArray());
      else if (name === 'skinIndex' && from) write([0, 1, 2, 3].map(k => Math.max(0, remap[from.getComponent(index, k)] ?? 0)));
      else if (from && from.itemSize === size) write([...Array(size)].map((_, k) => from.getComponent(index, k)));
      else if (name === 'skinWeight') write([1, 0, 0, 0]);
      else if (name === 'color') write(Array(size).fill(1));
      else write(Array(size).fill(0));
    }
    target.setAttribute(name, new BufferAttribute(data, size, false));
  }
  for (const name of Object.keys(target.morphAttributes)) {
    const morphs = target.morphAttributes[name as keyof typeof target.morphAttributes] ?? [];
    target.morphAttributes[name as keyof typeof target.morphAttributes] = morphs.map(morph => {
      const data = new Float32Array((count + extra) * morph.itemSize);
      for (let index = 0; index < count; index++) {
        for (let k = 0; k < morph.itemSize; k++) data[index * morph.itemSize + k] = morph.getComponent(index, k);
      }
      return new BufferAttribute(data, morph.itemSize, false);
    });
  }
  const indices = new Uint32Array(oldIndex.count + partIndex.count);
  indices.set(oldIndex.array as ArrayLike<number>);
  for (let index = 0; index < partIndex.count; index++) indices[oldIndex.count + index] = partIndex.getX(index) + count;
  target.setIndex(new BufferAttribute(indices, 1));
  for (const group of groups) group.count = indices.length;
  target.computeBoundingBox();
  target.computeBoundingSphere();
  return extra;
}

export type GarmentGeometry = BufferGeometry;
