import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { fingerprint } from './distance.mjs';

const raw = 'assets-src/MO-model', directory = 'lanes/MO-model/geometry';
const changes = JSON.parse(readFileSync(`${raw}/fit.json`, 'utf8'));
mkdirSync(directory, {recursive:true});
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});

function corrections(positions, joints, rows, precision) {
  const quantize = value => Math.fround(Math.round(value*precision)/precision);
  const lookup = new Map(rows.map(([point,next,weights]) => [point.map(quantize).join(), {next,weights}]));
  assert.equal(lookup.size,rows.length);
  const found = new Set(), patches = [];
  for (let vertex=0; vertex<positions.length/3; vertex++) {
    const start = vertex*3, key = positions.subarray(start,start+3).join();
    const edit = lookup.get(key);
    if (!edit) continue;
    found.add(key);
    const entries = Object.entries(edit.weights);
    const [[first,amount],[second=first]=[]] = entries;
    assert(entries.length<=2 && joints.includes(first) && joints.includes(second));
    assert.equal(positions[start],quantize(edit.next[0]));
    assert.equal(positions[start+1],quantize(edit.next[1]));
    const row = Buffer.alloc(12);
    row.writeUInt16LE(vertex);
    row[2] = joints.indexOf(first);
    row[3] = joints.indexOf(second);
    row.writeFloatLE(amount,4);
    row.writeFloatLE(edit.next[2],8);
    positions[start+2] = edit.next[2];
    patches.push(row);
  }
  assert.equal(found.size,lookup.size,'Source and GLB no longer correspond');
  return Buffer.concat(patches);
}

function removeCollapsedShells(indices,positions) {
  const vertex = MeshoptSimplifier.generatePositionRemap(positions,3);
  const faces = new Map();
  for (let offset=0;offset<indices.length;offset+=3) {
    const triangle = Array.from(indices.subarray(offset,offset+3));
    const key = triangle.map(index=>vertex[index]).sort((left,right)=>left-right).join();
    if (faces.has(key)) faces.delete(key);
    else faces.set(key,triangle);
  }
  return Uint16Array.from([...faces.values()].flat());
}

for (const who of ['her','him']) {
  const chunks = [], manifest = {};
  let length = 0;
  function append(bytes) {
    const start = length;
    chunks.push(bytes);
    length += bytes.length;
    return [start,bytes.length];
  }
  async function collect(key, file, low=false) {
    const root = (await io.read(`public/${file}.glb`)).getRoot();
    const joints = root.listSkins()[0].listJoints().map(joint=>joint.getName());
    for (const mesh of root.listMeshes()) {
      const [part] = mesh.listPrimitives();
      const positions = part.getAttribute('POSITION').getArray();
      const indices = part.getIndices().getArray();
      const name = key.startsWith('lod') ? `${key}:${mesh.getName()}` : key;
      const row = manifest[name] = {hash:fingerprint(positions,indices,joints)};
      if (!file.includes('/face')) {
        const edits = corrections(positions,joints,changes[`${who}-${key}`],file.startsWith('wardrobe')?65536:100000);
        if (edits.length) row.edits = append(edits);
      }
      if (low) {
        const target = {Face:840, eye_over:400, herBody:3720, himBody:3640}[mesh.getName()];
        const [reduced,error] = MeshoptSimplifier.simplify(Uint32Array.from(indices),positions,3,target*3,.009);
        assert(reduced.every(index=>index<65536));
        const far = removeCollapsedShells(reduced,positions);
        row.far = append(Buffer.from(far.buffer));
        console.log(who,name,indices.length/3,'->',far.length/3,'tris, error',error.toFixed(5));
      }
    }
  }
  for (const level of [0,1]) {
    for (const name of [who,'face']) await collect(`lod${level}`,`characters/${who}/${name}${level?'_lod1':''}`,level===1);
  }
  for (const name of Object.keys(changes).filter(key=>key.startsWith(`${who}-`) && !key.includes('-lod'))) {
    await collect(name.slice(4),`wardrobe/${name}`);
  }
  const header = Buffer.from(JSON.stringify(manifest));
  const prefix = Buffer.alloc(4);
  prefix.writeUInt32LE(header.length);
  const file = Buffer.concat([prefix,header,Buffer.alloc((-header.length)&3),...chunks]);
  writeFileSync(`${directory}/${who}.bin`,file);
  console.log(who,file.length,'bytes');
}
