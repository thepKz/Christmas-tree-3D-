import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { io, pack, sharp, snapshot } from './codec.mjs';

const meshopt = 'EXT_meshopt_compression';
const webp = 'EXT_texture_webp';

function addExtension(json, name) {
  for (const key of ['extensionsUsed', 'extensionsRequired']) {
    json[key] ??= [];
    if (!json[key].includes(name)) json[key].push(name);
  }
}

async function geometry(bytes) {
  const asset = await io.binaryToJSON(bytes);
  asset.json.extensionsRequired = asset.json.extensionsRequired?.filter(name => !/^VRM/.test(name));
  const root = (await io.readJSON(asset)).getRoot();
  let calls = 0, triangles = 0;
  for (const node of root.listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const count = (primitive.getIndices() ?? primitive.getAttribute('POSITION')).getCount();
      triangles += primitive.getMode() === 4 ? count / 3 : primitive.getMode() >= 5 ? count - 2 : 0;
      calls++;
    }
  }
  return { stats: { bytes: bytes.length, triangles, calls }, accessors: root.listAccessors() };
}

export function mergeMaterials(json) {
  const list = json.materials;
  if (!list?.length || json.extensions.VRM || json.animations?.length ||
      json.extensionsUsed?.some(name => !/^(VRMC_vrm|VRMC_springBone|VRMC_materials_mtoon|VRMC_node_constraint|KHR_materials_unlit|KHR_texture_transform|EXT_texture_webp)$/.test(name))) return;
  const protectedIds = new Set();
  for (const group of Object.values(json.extensions.VRMC_vrm.expressions ?? {})) {
    for (const expression of Object.values(group)) {
      for (const bind of [...(expression.materialColorBinds ?? []), ...(expression.textureTransformBinds ?? [])]) {
        protectedIds.add(bind.material);
      }
    }
  }
  const unique = [], keys = new Map();
  const lastProtected = Math.max(-1, ...protectedIds);
  const mapping = list.map((material, index) => {
    const key = JSON.stringify(material);
    const fixed = index <= lastProtected;
    if (!fixed && keys.has(key)) return keys.get(key);
    if (!fixed) keys.set(key, unique.length);
    return unique.push(material) - 1;
  });
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    if (primitive.material != null) primitive.material = mapping[primitive.material];
  }
  json.materials = unique;
}

function textureGroups(json) {
  const faces = new Set(), lossless = new Set();
  for (const [index, material] of (json.materials ?? []).entries()) {
    const legacy = json.extensions.VRM?.materialProperties?.[index];
    const slots = legacy?.textureProperties;
    const toon = material.extensions?.VRMC_materials_mtoon;
    const name = `${material.name} ${legacy?.name}`;
    if (/face|iris|eye|brow|lip|mouth|顔|瞳/i.test(name)) {
      for (const texture of [material.pbrMetallicRoughness?.baseColorTexture?.index, toon?.shadeMultiplyTexture?.index,
        material.emissiveTexture?.index, slots?._MainTex, slots?._ShadeTexture]) faces.add(texture);
    }
    for (const texture of [material.normalTexture?.index, material.occlusionTexture?.index,
      material.pbrMetallicRoughness?.metallicRoughnessTexture?.index, toon?.shadingShiftTexture?.index,
      toon?.outlineWidthMultiplyTexture?.index, toon?.uvAnimationMaskTexture?.index,
      slots?._BumpMap, slots?._OutlineWidthTexture, slots?._ShadingGradeTexture, slots?._UvAnimMaskTexture]) lossless.add(texture);
  }
  const sources = group => new Set([...group].map(index => {
    const texture = json.textures?.[index];
    return texture?.extensions?.[webp]?.source ?? texture?.source;
  }));
  return { face: sources(faces), lossless: sources(lossless) };
}

async function textures(json, views, faceSize) {
  if (!json.images?.length) return;
  const group = textureGroups(json);
  const written = new Set();
  for (const [index, image] of json.images.entries()) {
    const id = image.bufferView;
    if (id == null || image.uri || !views[id]) throw new Error('Expected embedded texture');
    if (!written.has(id)) {
      const size = group.face.has(index) || /face|iris|eye/i.test(image.name ?? '') ? faceSize : 1024;
      const lossless = group.lossless.has(index) || /normal|mask|bump/i.test(image.name ?? '');
      views[id] = await sharp(views[id]).resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: size > 1024 ? 93 : 88, lossless, alphaQuality: 100 }).toBuffer();
      written.add(id);
    }
    image.mimeType = 'image/webp';
  }
  for (const texture of json.textures ?? []) {
    if (texture.source == null) continue;
    texture.extensions ??= {};
    texture.extensions[webp] ??= { source: texture.source };
    delete texture.source;
  }
  addExtension(json, webp);
}

function encode(json, views) {
  const chunks = [];
  let offset = 0, fallback = 0;
  const sizes = { VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const layouts = new Map();
  for (const accessor of json.accessors) {
    const view = json.bufferViews[accessor.bufferView];
    if (!view || accessor.sparse) continue;
    const width = widths[accessor.componentType];
    const index = accessor.type === 'SCALAR' && [5123, 5125].includes(accessor.componentType);
    const stride = view.byteStride ?? width * (index ? 1 : sizes[accessor.type]);
    if (stride && stride <= 256 && (index || stride % 4 === 0) && view.byteLength % stride === 0) {
      layouts.set(accessor.bufferView, { byteStride: stride, count: view.byteLength / stride, mode: index ? 'INDICES' : 'ATTRIBUTES' });
    }
  }
  for (const [id, view] of json.bufferViews.entries()) {
    let bytes = views[id];
    const layout = layouts.get(id);
    view.byteLength = bytes.length;
    view.byteOffset = offset;
    if (layout && bytes.length >= 64) {
      const compressed = MeshoptEncoder.encodeGltfBuffer(bytes, layout.count, layout.byteStride, layout.mode);
      if (compressed.length < bytes.length) {
        view.extensions ??= {};
        view.extensions[meshopt] = { ...layout, buffer: 0, byteOffset: offset, byteLength: compressed.length };
        view.buffer = 1;
        view.byteOffset = fallback;
        fallback += (bytes.length + 3) & ~3;
        bytes = compressed;
      }
    }
    const padding = (4 - bytes.length % 4) % 4;
    chunks.push(bytes, Buffer.alloc(padding));
    offset += bytes.length + padding;
  }
  json.buffers[0].byteLength = offset;
  if (fallback) {
    json.buffers.push({ byteLength: fallback, extensions: { [meshopt]: { fallback: true } } });
    addExtension(json, meshopt);
  }
  return pack(json, Buffer.concat(chunks));
}

export async function optimize(bytes, faceSize = 1024) {
  if (![1024, 2048].includes(faceSize)) throw new Error('Face size must be 1024 or 2048');
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const { json, resources } = await io.binaryToJSON(bytes);
  if (!(json.extensions?.VRMC_vrm || json.extensions?.VRM)) throw new Error('Not a VRM');
  if (json.buffers.length !== 1 || json.buffers[0].uri || json.images?.some(image => image.uri) ||
      json.extensionsUsed?.some(name => [meshopt, 'KHR_draco_mesh_compression', 'KHR_texture_basisu'].includes(name))) {
    throw new Error('Use the original self-contained VRoid export, not a previously compressed file');
  }
  const originalExtensions = structuredClone(json.extensions);
  const before = await geometry(bytes);
  const vrm = await snapshot(bytes);
  const binary = resources['@glb.bin'];
  const views = json.bufferViews.map(({ byteOffset = 0, byteLength }) => binary.subarray(byteOffset, byteOffset + byteLength));
  mergeMaterials(json);
  await textures(json, views, faceSize);
  const output = encode(json, views);
  const after = await geometry(output);
  assert.equal(before.accessors.length, after.accessors.length);
  for (const [index, accessor] of before.accessors.entries()) {
    assert.deepEqual(accessor.getArray(), after.accessors[index].getArray(), `Accessor ${index} changed`);
  }
  assert.deepEqual((await io.binaryToJSON(output)).json.extensions, originalExtensions);
  const loaded = await snapshot(output);
  assert.ok(!vrm.mtoon || loaded.mtoon > 0, 'MToon materials lost');
  assert.deepEqual(loaded, { ...vrm, mtoon: loaded.mtoon }, 'Humanoid, textures, expressions or springs changed');
  return { output, before: before.stats, after: after.stats, vrm: loaded };
}

if (import.meta.main) {
  const [input, destination, size = '1024'] = process.argv.slice(2);
  if (!input || !destination) throw new Error('node tools/vrm/optimize.mjs in.vrm out.vrm [1024|2048]');
  const { output, before, after, vrm } = await optimize(await readFile(input), Number(size));
  await writeFile(destination, output, { flag: 'wx' });
  console.log('before', before, 'after', after);
  console.log(`Reload OK: VRM ${vrm.version}, ${vrm.humanoid.length} bones, ${vrm.expressions.length} expressions, ${vrm.springs.length} spring joints, ${vrm.mtoon} MToon passes`);
}
