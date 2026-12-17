import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Matrix4 } from 'three';
import { MeshoptEncoder as encoder } from 'meshoptimizer';

const work = new URL('../../../assets-src/L-village-blender/', import.meta.url);
const dest = new URL('web/', work);
const instances = JSON.parse(readFileSync(new URL('instances.json', work)));
const compression = 'EXT_meshopt_compression';
const webp = 'EXT_texture_webp';
const resources = new Map();
const common = new Map();
const props = 'heirlooms.bin';
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function blender(file) {
  const bytes = readFileSync(new URL(file, work));
  const length = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  function read(id) {
    const access = doc.accessors[id];
    const view = doc.bufferViews[access.bufferView];
    assert(!view.byteStride && !access.sparse);
    const offset = (view.byteOffset || 0) + (access.byteOffset || 0);
    return new types[access.componentType](bytes.buffer, bytes.byteOffset + length + 28 + offset,
      width[access.type] * access.count);
  }
  for (const mesh of doc.meshes) for (const prim of mesh.primitives) {
    prim.indices = read(prim.indices);
    prim.material = doc.materials[prim.material].name;
    for (const name in prim.attributes) prim.attributes[name] = read(prim.attributes[name]);
  }
  return { ...doc, accessors: [], bufferViews: [], buffers: [] };
}

class Bin {
  length = 0;
  chunks = [];
  append(bytes, align = true) {
    const byteOffset = this.length;
    const padding = align ? (-bytes.length) & 3 : 0;
    this.chunks.push(bytes, Buffer.alloc(padding));
    this.length += bytes.length + padding;
    return { byteOffset, byteLength: bytes.length };
  }
  finish() { return Buffer.concat(this.chunks); }
}

function binary(doc, bin) {
  const json = Buffer.from(JSON.stringify(doc));
  const padded = Buffer.concat([json, Buffer.alloc((-json.length) & 3, 32)]);
  const header = new Uint32Array([0x46546c67, 2, 28 + padded.length + bin.length, padded.length, 0x4e4f534a]);
  const chunk = new Uint32Array([bin.length, 0x004e4942]);
  return Buffer.concat([Buffer.from(header.buffer), padded, Buffer.from(chunk.buffer), bin.finish()]);
}

function textures(doc, bin) {
  const shared = ['alpine','alpine_normal','light','response','textiles'];
  const inlay = doc.images.find(image => ['inlay_06','inlay_08'].includes(image.name));
  if (inlay) {
    const glass = doc.materials.find(material => material.name === 'glass_emissive');
    const size = inlay.name === 'inlay_06' ? 288 : 304;
    for (const mesh of doc.meshes) for (const prim of mesh.primitives) {
      if (prim.material !== glass.name) continue;
      const coords = prim.attributes.TEXCOORD_0;
      for (let index = 0; index < coords.length; index++) {
        coords[index] = (coords[index] * 1024 - (index % 2 ? 1024 - size : 656)) / size;
      }
    }
    doc.images.push({ name: inlay.name });
    inlay.name = 'textiles';
    glass.emissiveTexture.index = doc.textures.push({ sampler: 0, source: doc.images.length - 1 }) - 1;
  }
  doc.images = doc.images.map(({ name }) => {
    const uri = name + '.webp';
    const bytes = readFileSync(new URL(uri, work));
    if (shared.includes(name)) {
      resources.set(uri, bytes);
      return { name, uri, mimeType: 'image/webp' };
    }
    const bufferView = doc.bufferViews.push({ buffer: 0, ...bin.append(bytes) }) - 1;
    return { name, bufferView, mimeType: 'image/webp' };
  });
  doc.textures = doc.textures.map(({ sampler, source }) => ({ sampler, extensions: { [webp]: { source } } }));
}

function split(doc, room) {
  const models = new Map();
  const refs = new Map();
  for (const mesh of doc.meshes) {
    const node = doc.nodes.find(item => item.mesh === doc.meshes.indexOf(mesh));
    const parent = doc.nodes.find(item => item.children?.includes(doc.nodes.indexOf(node)));
    const parts = instances[room || mesh.name] || [];
    const remaining = [];
    for (const prim of mesh.primitives) {
      let cursor = 0;
      const keep = [];
      for (const part of parts) {
        const range = part.ranges[prim.material];
        if (!range) continue;
        const [first, count] = range;
        assert(cursor <= first * 3 && (first + count) * 3 <= prim.indices.length, part.name);
        for (; cursor < first * 3; cursor++) keep.push(prim.indices[cursor]);
        cursor += count * 3;
        if (!refs.has(part)) refs.set(part, { parent, primitives: [] });
        refs.get(part).primitives.push({ ...prim, indices: prim.indices.subarray(first * 3, cursor) });
      }
      for (; cursor < prim.indices.length; cursor++) keep.push(prim.indices[cursor]);
      if (keep.length) remaining.push({ ...prim, indices: keep });
    }
    models.set(mesh.name, { primitives: remaining, transform: new Matrix4() });
  }
  for (const [part, { parent, primitives }] of refs) {
    const transform = new Matrix4().fromArray(part.matrix);
    if (!models.has(part.name)) models.set(part.name, { primitives, transform, shared: !!room && part.name !== 'pew' });
    const mesh = [...models.keys()].indexOf(part.name);
    parent.children.push(doc.nodes.push({ name: part.name, mesh, matrix: transform.toArray() }) - 1);
  }
  return models;
}

function shades(position, tint, indices) {
  const seams = new Map(), colors = new Map();
  for (const vertex of new Set(indices)) {
    const rgb = [0,1,2].map(axis => Math.sqrt(tint[4 * vertex + axis] / 65535));
    const sum = rgb[0] + rgb[1] + rgb[2] || 1;
    const point = position.subarray(3 * vertex, 3 * vertex + 3);
    const key = [...point, ...rgb.map(channel => Math.round(10 * channel / sum))].join();
    if (!seams.has(key)) seams.set(key, [0,0,0,0]);
    const shade = seams.get(key);
    for (let axis = 0; axis < 3; axis++) shade[axis] += rgb[axis];
    shade[3]++;
    colors.set(vertex, shade);
  }
  for (const shade of seams.values()) {
    for (let axis = 0; axis < 3; axis++) {
      const value = Math.round(shade[axis] / shade[3] * 48) / 48;
      shade[axis] = Math.round(255 * value * value);
    }
    shade[3] = 255;
  }
  return colors;
}

function surfaces(prim, room) {
  const { indices, attributes } = prim;
  if (!room || indices.length < 600) return [[indices, true]];
  const normals = attributes.NORMAL;
  const curved = [], flat = [];
  for (let offset = 0; offset < indices.length; offset += 3) {
    const [first, second, third] = indices.slice(offset, offset + 3);
    const smooth = [second, third].some(vertex => [0,1,2].some(axis =>
      Math.abs(normals[3 * first + axis] - normals[3 * vertex + axis]) > .0001));
    (smooth ? curved : flat).push(first, second, third);
  }
  if (flat.length < 1800 && curved.length) return [[indices, true]];
  return curved.length ? [[curved, true], [flat, false]] : [[flat, false]];
}

function quantize(streams, prim, indices, smooth, grid) {
  const { POSITION, NORMAL, COLOR_0, TEXCOORD_0, TEXCOORD_1 } = prim.attributes;
  const colors = COLOR_0 && shades(POSITION, COLOR_0, indices);
  const layout = { POSITION: [], indices: [] };
  if (smooth) layout.NORMAL = [];
  if (COLOR_0) layout.COLOR_0 = [];
  if (TEXCOORD_0) layout.TEXCOORD_0 = [];
  if (TEXCOORD_1) layout.TEXCOORD_1 = [];
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  const cache = new Map();
  for (const vertex of indices) {
    const values = { POSITION: [0,1,2].map(axis => Math.round(POSITION[3 * vertex + axis] * grid)) };
    if (smooth) values.NORMAL = [...NORMAL.subarray(vertex * 3, vertex * 3 + 3), 0];
    if (colors) values.COLOR_0 = colors.get(vertex);
    for (const name of ['TEXCOORD_0','TEXCOORD_1']) {
      if (!layout[name]) continue;
      const multiple = name === 'TEXCOORD_1' ? 4 : 16;
      values[name] = [0,1].map(axis => {
        const coord = prim.attributes[name][2 * vertex + axis];
        if (prim.material === 'paving') return coord;
        assert(coord >= -.00001 && coord <= 1.00001, prim.material + ':' + coord);
        return Math.min(65535, Math.round(coord * 65536 / multiple) * multiple);
      });
    }
    const hash = Object.values(values).join();
    if (!cache.has(hash)) {
      cache.set(hash, cache.size);
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], values.POSITION[axis]);
        max[axis] = Math.max(max[axis], values.POSITION[axis]);
      }
      for (const name in values) layout[name].push(...values[name]);
      layout.POSITION.push(0);
    }
    layout.indices.push(cache.get(hash));
  }
  assert(cache.size < 65535 && Math.max(...max) < 32768 && Math.min(...min) > -32768);
  const result = { material: prim.material, attributes: {} };
  for (const [name, values] of Object.entries(layout)) {
    const key = name === 'TEXCOORD_0' && prim.material === 'paving' ? 'paving' : name;
    const [Type, type, componentType, stride] = formats[key];
    const count = name === 'indices' ? indices.length : cache.size;
    const stream = streams[key] ??= new Bin();
    const data = new Type(values);
    const { byteOffset } = stream.append(new Uint8Array(data.buffer), false);
    assert.equal(data.byteLength, count * stride);
    const offset = key === 'NORMAL' ? byteOffset / 4 : byteOffset;
    const access = { key, byteOffset: offset, componentType, count, type };
    if (name === 'indices') result.indices = access;
    else {
      if (name === 'POSITION') Object.assign(access, { min, max });
      if (key !== 'paving') access.normalized = true;
      result.attributes[name] = access;
    }
  }
  return result;
}

const formats = {
  POSITION: [Int16Array, 'VEC3', 5122, 8], NORMAL: [Float32Array, 'VEC3', 5120, 16],
  COLOR_0: [Uint8Array, 'VEC4', 5121, 4], indices: [Uint16Array, 'SCALAR', 5123, 2],
  TEXCOORD_0: [Uint16Array, 'VEC2', 5123, 4], TEXCOORD_1: [Uint16Array, 'VEC2', 5123, 4],
  paving: [Float32Array, 'VEC2', 5126, 8],
};

function encode(model, room, bin, grid) {
  const streams = {}, views = {};
  const flat = room && !model.shared && model.primitives[0]?.material !== 'trigger_only';
  const primitives = model.primitives.flatMap(prim => surfaces(prim, flat).map(([indices, smooth]) =>
    quantize(streams, prim, indices, smooth, grid)));
  for (const [key, stream] of Object.entries(streams)) {
    let byteStride = formats[key][3];
    const count = stream.length / byteStride;
    const normal = key === 'NORMAL', index = key === 'indices';
    let bytes = stream.finish();
    if (normal) {
      byteStride = 4;
      const vector = new Float32Array(bytes.buffer, bytes.byteOffset, count * 4);
      bytes = encoder.encodeFilterOct(vector, count, byteStride, 8);
    }
    const packed = index ? encoder.encodeIndexBuffer(bytes, count, byteStride)
      : encoder.encodeVertexBufferLevel(bytes, count, byteStride, 3, 0);
    views[key] = { ...bin.append(packed), count, byteStride, mode: index ? 'TRIANGLES' : 'ATTRIBUTES',
      filter: normal ? 'OCTAHEDRAL' : undefined };
  }
  return { primitives, views, transform: model.transform.clone().invert(), grid };
}

function reference(doc, packed, buffer) {
  const views = {};
  const fallback = doc.buffers[1];
  for (const [key, view] of Object.entries(packed.views)) {
    const byteLength = view.byteStride * view.count;
    const index = key === 'indices';
    views[key] = doc.bufferViews.push({ buffer: 1, byteOffset: fallback.byteLength, byteLength,
      byteStride: index ? undefined : view.byteStride, target: index ? 34963 : 34962,
      extensions: { [compression]: { buffer, ...view } } }) - 1;
    fallback.byteLength += (byteLength + 3) & ~3;
  }
  const access = ({ key, ...rest }) => doc.accessors.push({ bufferView: views[key], ...rest }) - 1;
  return packed.primitives.map(prim => {
    const material = doc.materials.findIndex(item => item.name === prim.material);
    assert(material >= 0);
    const attributes = {};
    for (const key in prim.attributes) attributes[key] = access(prim.attributes[key]);
    return { attributes, indices: access(prim.indices), material };
  });
}

function instancePews(doc, bin) {
  const extension = 'EXT_mesh_gpu_instancing';
  const pews = doc.nodes.filter(node => node.name === 'pew');
  if (!pews.length) return;
  assert.equal(pews.length, 8);
  const first = pews[0];
  const shifts = pews.flatMap(node => {
    assert.deepEqual(node.matrix.slice(0, 12), first.matrix.slice(0, 12));
    return node.matrix.slice(12, 15).map(coord => coord / first.matrix[0]);
  });
  doc.extensionsUsed.push(extension);
  doc.extensionsRequired.push(extension);
  const bytes = new Uint8Array(new Float32Array(shifts).buffer);
  const bufferView = doc.bufferViews.push({ buffer: 0, ...bin.append(bytes), target: 34962 }) - 1;
  const TRANSLATION = doc.accessors.push({ bufferView, componentType: 5126, count: pews.length, type: 'VEC3' }) - 1;
  first.extensions = { [extension]: { attributes: { TRANSLATION } } };
  assert.deepEqual(first.matrix.slice(12, 15), [0, 0, 0]);
  const removed = new Set(pews.slice(1).map(node => doc.nodes.indexOf(node)));
  assert.equal(Math.min(...removed), doc.nodes.length - removed.size);
  for (const node of doc.nodes) if (node.children) node.children = node.children.filter(id => !removed.has(id));
  doc.nodes.length -= removed.size;
}

const library = new Bin();
function assemble(file) {
  const room = file.startsWith('interior') ? file.slice(0, -4) : null;
  const doc = blender(file), bin = new Bin();
  doc.extensionsRequired = [compression, 'KHR_mesh_quantization', webp];
  doc.extensionsUsed = [...(doc.extensionsUsed || []), ...doc.extensionsRequired];
  doc.buffers = [{}, { byteLength: 0, extensions: { [compression]: { fallback: true } } }];
  if (room) doc.buffers.push({ uri: props });
  textures(doc, bin);
  const models = split(doc, room);
  doc.meshes = [];
  for (const [name, model] of models) {
    const grid = room ? 1000 : 400;
    const packed = model.shared && common.has(name) ? common.get(name) :
      encode(model, room, model.shared ? library : bin, grid);
    if (model.shared) common.set(name, packed);
    const primitives = reference(doc, packed, model.shared ? 2 : 0);
    const mesh = doc.meshes.push({ name, primitives }) - 1;
    for (const node of doc.nodes.filter(item => item.mesh === mesh)) {
      const scale = 32767 / packed.grid;
      if (node.matrix) {
        const placement = new Matrix4().fromArray(node.matrix).multiply(packed.transform);
        node.matrix = placement.multiply(new Matrix4().makeScale(scale, scale, scale))
          .toArray().map(coord => +coord.toFixed(7));
      } else node.scale = (node.scale || [1,1,1]).map(coord => coord * scale);
    }
  }
  const meshes = doc.meshes;
  doc.meshes = meshes.filter(mesh => mesh.primitives.length);
  for (const node of doc.nodes) {
    if (node.mesh === undefined) continue;
    const mesh = doc.meshes.indexOf(meshes[node.mesh]);
    if (mesh < 0) delete node.mesh;
    else node.mesh = mesh;
  }
  instancePews(doc, bin);
  doc.buffers[0].byteLength = bin.length;
  return { doc, bin };
}

await encoder.ready;
const files = ['houses','church','market','plaza', ...Array.from({length: 8}, (_, index) => 'interior_0' + (index + 1))];
const models = files.map(name => assemble(name + '.glb'));
resources.set(props, library.finish());
mkdirSync(dest, { recursive: true });
let total = 0;
for (const [uri, bytes] of resources) {
  writeFileSync(new URL(uri, dest), bytes);
  console.log(uri, bytes.length);
  total += bytes.length;
}
for (const [index, { doc, bin }] of models.entries()) {
  const file = files[index] + '.glb';
  const room = file.startsWith('interior');
  if (room) doc.buffers[2].byteLength = library.length;
  const bytes = binary(doc, bin);
  const external = [...doc.buffers, ...doc.images].reduce((sum, item) => sum + (item.uri ? resources.get(item.uri).length : 0), 0);
  assert(bytes.length + external <= (room ? 900_000 : 1_500_000), file);
  writeFileSync(new URL(file, dest), bytes);
  console.log(file, bytes.length, 'cold', bytes.length + external, 'header', bytes.length - bin.length);
  total += bytes.length;
}
console.log('TOTAL', total);
assert(total <= 5_000_000);
