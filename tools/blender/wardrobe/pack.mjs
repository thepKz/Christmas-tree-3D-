import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const padded = size => (size + 3) & ~3;
const word = value => Buffer.from(Uint32Array.of(value).buffer);
const extension = 'EXT_meshopt_compression';
const types = { 1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4' };

function pack(name) {
  const { attributes, indices, targets, texture, cuts, bareCuts, triangles, scarfRange, wingDepth } = read('assets-src/X-wardrobe/'+name+'.json');
  const chunks = [], accessors = [], bufferViews = [];
  let length = 0, decoded = 0;
  function encode(rows, format = 'float', bounds = false) {
    const width = rows[0].length ?? 1;
    const [componentType, ArrayType, normalized] = {
      float: [5126,Float32Array], index: [5123,Uint16Array], byte: [5121,Uint8Array],
      color: [5121,Uint8Array,true],
    }[format];
    const array = ArrayType.from(rows.flat(), value => normalized ? Math.round(255*value) : value);
    const byteStride = array.byteLength/rows.length;
    const mode = format === 'index' ? 'TRIANGLES' : 'ATTRIBUTES';
    const data = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(array.buffer),rows.length,byteStride,mode);
    const block = { buffer:0, byteOffset:length, byteLength:data.length, count:rows.length, mode, byteStride };
    chunks.push(data,Buffer.alloc(padded(data.length)-data.length));
    length += padded(data.length);
    const bufferView = bufferViews.push({ buffer:1, byteOffset:decoded, byteLength:array.byteLength,
      extensions:{ [extension]:block } })-1;
    decoded += padded(array.byteLength);
    const entry = { bufferView, componentType, type:types[width], normalized, count:rows.length };
    if (bounds) {
      const limits = reduce => rows[0].map((_,column) => reduce(...rows.map(row => Math.fround(row[column]))));
      entry.min = limits(Math.min);
      entry.max = limits(Math.max);
    }
    return accessors.push(entry)-1;
  }
  const round = rows => rows.map(row => row.map(value => Math.round(value*65536)/65536));
  const primitive = { indices:encode(indices,'index'), attributes:{
    POSITION:encode(round(attributes.POSITION),'float',true), NORMAL:encode(round(attributes.NORMAL)),
    TEXCOORD_0:encode(round(attributes.TEXCOORD_0)),
    COLOR_0:encode(attributes.COLOR_0.map(row => [...row,1]),'color'),
    _FINISH:encode(attributes._SURFACE.map(([kind]) => [kind === 0 || kind === 7 ? 1 : 0, + (kind === 2), + (kind === 6), 0]),'color'),
  }};
  const nodes = [{ name, mesh:0, extras:{texture,cuts,bareCuts,triangles,scarfRange,wingDepth} }], roots = [0], skins = [];
  const mesh = { primitives:[primitive] };
  if (cuts) {
    const who = name.split('-')[0];
    for (const suffix of ['', '_lod1']) {
      const file = readFileSync('public/characters/'+who+'/'+who+suffix+'.glb');
      const body = JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
      const count = body.accessors[body.meshes[0].primitives[0].indices].count;
      if (!cuts[count] || (who==='her' && !bareCuts?.[count])) throw Error('Rebake '+name+' for '+count+' indices');
    }
    const { bones } = read('public/characters/'+who+'/skeleton.json');
    const entries = Object.entries(bones);
    for (const [joint,bone] of entries) {
      const parent = entries.findIndex(([key]) => key === bone.parent)+1;
      if (parent) (nodes[parent].children ??= []).push(nodes.length);
      else roots.push(nodes.length);
      nodes.push({name:joint,translation:bone.matrixLocal.slice(12,15)});
    }
    const inverse = entries.map(([,bone]) => bone.matrixWorld.map((value,index) => index>=12 && index<15 ? -value : value));
    skins.push({joints:entries.map((_,index)=>index+1),inverseBindMatrices:encode(inverse)});
    nodes[0].skin = 0;
    primitive.attributes.JOINTS_0 = encode(attributes.JOINTS_0,'byte');
    primitive.attributes.WEIGHTS_0 = encode(attributes.WEIGHTS_0,'color');
    const keys = Object.keys(targets).filter(key => key.startsWith('Shoulder'));
    primitive.targets = keys.map(key => ({POSITION:encode(round(targets[key]),'float',true)}));
    mesh.extras = {targetNames:keys};
  }
  const document = { asset:{version:'2.0'}, extensionsUsed:[extension], extensionsRequired:[extension],
    scene:0, scenes:[{nodes:roots}], nodes, skins:skins.length ? skins : undefined, meshes:[mesh], accessors, bufferViews,
    buffers:[{byteLength:length},{byteLength:decoded,extensions:{[extension]:{fallback:true}}}] };
  const json = Buffer.from(JSON.stringify(document));
  const glb = Buffer.concat([Buffer.from('glTF'),word(2),word(28+padded(json.length)+length),word(padded(json.length)),
    Buffer.from('JSON'),json,Buffer.alloc(padded(json.length)-json.length,32),word(length),word(0x004e4942),...chunks]);
  writeFileSync('public/wardrobe/'+name+'.glb',glb);
  console.log(name,triangles,'tris',glb.length,'bytes');
}
for (const who of ['her','him']) for (const style of ['winter','snow','star','lantern','wool']) pack(who+'-'+style);
if (!process.argv.includes('--outfits')) {
  for (const name of ['ice','gold','silk','halo','crown','berry','mist','muffs','rose','glasses']) pack(name);
}
