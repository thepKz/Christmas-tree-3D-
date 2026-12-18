import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
const padded = length => Math.ceil(length / 4) * 4;
const word = value => Buffer.from(new Uint32Array([value]).buffer);
const raw = data => new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
const load = file => JSON.parse(readFileSync(file, 'utf8'));
const scale = (value, multiplier) => Math.round(value * multiplier);
const limits = (rows, func) => rows[0].map((_, index) => func(...rows.map(row => Math.fround(row[index]))));

function encode(who, low) {
  const name = who + (low ? '_lod1' : '');
  const source = 'assets-src/characters/' + who + '/';
  const destination = 'public/characters/' + who + '/';
  const mesh = load(source + name + '.json');
  const { bones } = load(destination + 'skeleton.json');
  const joints = Object.keys(bones);
  const chunks = [], bufferViews = [], accessors = [];
  const compression = 'EXT_meshopt_compression';
  let offset = 0, fallback = 0;
  function store(bytes) {
    const block = { buffer: 0, byteOffset: offset, byteLength: bytes.length };
    chunks.push(bytes, Buffer.alloc(padded(bytes.length)-bytes.length));
    offset += padded(bytes.length);
    return block;
  }
  function accessor(rows, format = 'float', range = false) {
    const width = rows[0]?.length ?? 1;
    const type = {1:'SCALAR', 2:'VEC2', 3:'VEC3', 4:'VEC4', 16:'MAT4'}[width];
    const values = width === 1 ? rows : rows.flat();
    const [componentType, array, normalized] = {
      index: [5123, Uint16Array], joint: [5121, Uint8Array], quat: [5122, Int16Array, 32767],
      uv: [5123, Uint16Array, 65535], float: [5126, Float32Array],
    }[format];
    const data = normalized ? array.from(values, value => scale(value,normalized)) : new array(values);
    const count = rows.length, byteStride = data.byteLength / count;
    const mode = format === 'index' ? 'TRIANGLES' : 'ATTRIBUTES';
    const encoded = MeshoptEncoder.encodeGltfBuffer(raw(data),count,byteStride,mode);
    const bufferView = bufferViews.length;
    if (encoded.length < data.byteLength) {
      const extension = { ...store(encoded), count, byteStride, mode };
      bufferViews.push({buffer:1, byteOffset:fallback, byteLength:data.byteLength, extensions:{[compression]:extension}});
      fallback += padded(data.byteLength);
    } else bufferViews.push(store(raw(data)));
    const entry = { bufferView, componentType, type, count };
    if (normalized) entry.normalized = true;
    if (range) {
      entry.min = width === 1 ? [Math.fround(rows[0])] : limits(rows,Math.min);
      entry.max = width === 1 ? [Math.fround(rows.at(-1))] : limits(rows,Math.max);
    }
    return accessors.push(entry)-1;
  }
  const nodes = joints.map(name => ({name,translation:bones[name].matrixLocal.slice(12,15)}));
  for (const [index, name] of joints.entries()) {
    const parent = joints.indexOf(bones[name].parent);
    if (parent >= 0) (nodes[parent].children ??= []).push(index);
  }
  const body = nodes.push({name:who+'Body',mesh:0,skin:0})-1;
  const binds = joints.map(name => bones[name].matrixWorld.map((value,index) => index>=12 && index<15 ? -value : value));
  const inverseBindMatrices = accessor(binds);
  const attributes = {};
  for (const [key, values] of Object.entries(mesh.attributes)) {
    const format = {JOINTS_0:'joint', TEXCOORD_0:'uv', TEXCOORD_1:'uv'}[key] ?? 'float';
    const precision = {POSITION:100000, COLOR_0:1024, _AO:1024, NORMAL:32768, _OUTLINE:32768}[key];
    const rounded = precision ? values.map((row,index) => {
      if (key==='COLOR_0' && mesh.attributes._SURFACE[index][0]===4) return row;
      return Array.isArray(row) ? row.map(val => scale(val,precision)/precision) : scale(row,precision)/precision;
    }) : values;
    attributes[key] = accessor(rounded,format,key==='POSITION');
  }
  if (mesh.attributes.POSITION.length > 65535) throw Error('Index overflow');
  const targets = Object.values(mesh.targets).map(rows => ({POSITION:accessor(rows,'float',true)}));
  const primitive = { attributes, indices:accessor(mesh.indices,'index'), material:0, targets };
  const animations = Object.entries(mesh.animations).map(([name, clip]) => {
    const {duration, root, rotations, weights} = clip;
    const samplers = [], channels = [];
    const input = accessor(root.map((_,index) => duration*index/(root.length-1)),'float',true);
    function track(node, path, output) {
      const sampler = samplers.push({input,output})-1;
      channels.push({sampler,target:{node,path}});
    }
    track(0,'translation',accessor(root));
    track(body,'weights',accessor(weights.flat()));
    for (const [joint, values] of Object.entries(rotations)) {
      if (values.some(row => Math.abs(row[3]-1)>1e-9)) track(joints.indexOf(joint),'rotation',accessor(values,'quat'));
    }
    return {name,samplers,channels};
  });
  const image = bufferViews.push(store(readFileSync(source+'paint.webp')))-1;
  const extensions = [compression,'EXT_texture_webp'];
  const document = {
    asset:{version:'2.0',generator:'Solstice | Blender + meshoptimizer'}, scene:0,
    scenes:[{nodes:[0,body]}], nodes, animations, skins:[{skeleton:0,joints:joints.map((_,index)=>index),inverseBindMatrices}],
    meshes:[{name:who+'Body',primitives:[primitive],weights:targets.map(()=>0),extras:{targetNames:Object.keys(mesh.targets)}}],
    materials:[{name:'Winter',alphaMode:'MASK',alphaCutoff:.44,pbrMetallicRoughness:{baseColorTexture:{index:0},roughnessFactor:.8,metallicFactor:0}}],
    textures:[{extensions:{EXT_texture_webp:{source:0}}}],images:[{mimeType:'image/webp',bufferView:image}],
    extensionsUsed:extensions, extensionsRequired:extensions, accessors, bufferViews,
    buffers:[{byteLength:offset},{byteLength:fallback,extensions:{[compression]:{fallback:true}}}],
  };
  const json = Buffer.from(JSON.stringify(document));
  const length = padded(json.length);
  const bytes = Buffer.concat([Buffer.from('glTF'),word(2),word(28+length+offset),word(length),Buffer.from('JSON'),
    json,Buffer.alloc(length-json.length,32),word(offset),word(0x004e4942),...chunks]);
  writeFileSync(destination+name+'.glb',bytes);
  if (!low) for (const file of ['mask.webp','ramp.webp']) copyFileSync(source+file,destination+file);
  console.log(name, mesh.indices.length/3, 'triangles,', bytes.length, 'bytes,', offset, 'buffer,', animations.length,'clips');
}
for (const who of ['her','him']) for (const low of [false,true]) encode(who,low);
