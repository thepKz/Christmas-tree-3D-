import { readFileSync, readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { World } from '../../../src/core/world.ts';

const folder = new URL('../../../public/models/village/', import.meta.url);
const size = file => statSync(new URL(file, folder)).size;
const manifest = bytes => JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const props = readFileSync(new URL('heirlooms.bin', folder));
loader.manager.setURLModifier(url => url === 'heirlooms.bin' ? 'data:application/octet-stream;base64,' + props.toString('base64') : url);
globalThis.ProgressEvent = class {};

test('Village: whole directory, cold transfer, shared buffers and quantization', () => {
  const files = readdirSync(folder);
  assert.ok(files.reduce((sum, file) => sum + size(file), 0) <= 5_000_000);
  const models = files.filter(file => file.endsWith('.glb'));
  assert.equal(models.length, 12);
  const fir = new Set();
  for (const file of models) {
    const doc = manifest(readFileSync(new URL(file, folder)));
    for (const key of ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp']) {
      assert.ok(doc.extensionsRequired.includes(key));
    }
    const linked = [...doc.images, ...doc.buffers].filter(item => item.uri);
    for (const item of linked) assert.ok(files.includes(item.uri));
    for (const mesh of doc.meshes) {
      assert.ok(mesh.primitives.length);
      for (const prim of mesh.primitives) {
        const position = doc.accessors[prim.attributes.POSITION];
        assert.equal(position.componentType, 5122);
        const view = doc.bufferViews[position.bufferView].extensions.EXT_meshopt_compression;
        assert.ok(view.byteOffset + view.byteLength <= doc.buffers[view.buffer].byteLength);
        if (mesh.name === 'fir') fir.add(view.byteOffset);
      }
    }
    if (!file.startsWith('interior')) continue;
    assert.ok(size(file) + linked.reduce((sum,item) => sum + size(item.uri), 0) <= 900_000);
    assert.equal(doc.buffers[2].uri, 'heirlooms.bin');
    assert.equal(doc.buffers[2].byteLength, props.length);
    assert.ok(doc.meshes.some(mesh => mesh.name === 'fir'));
    for (const mesh of doc.meshes.filter(mesh => ['fir','books','cocoa_mugs','mantel_stockings_garland'].includes(mesh.name))) {
      for (const prim of mesh.primitives) {
        const position = doc.accessors[prim.attributes.POSITION];
        assert.equal(doc.bufferViews[position.bufferView].extensions.EXT_meshopt_compression.buffer, 2);
      }
    }
  }
  assert.equal(fir.size, 1);
});
loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: async () => new Texture() }));

const boxes = { '01': 13, '02': 17, '03': 11, '04': 14, '05': 10, '06': 11, '07': 13, '08': 22 };
for (const [label, expectedBoxes] of Object.entries(boxes)) {
  test('Packed interior ' + label + ': lighting, mounts and walkable doorway', async () => {
    const url = new URL('../../../public/models/village/interior_' + label + '.glb', import.meta.url);
    const bytes = readFileSync(url);
    const doc = manifest(bytes);
    assert.ok(doc.images.length >= 2 && doc.images.every(image => image.mimeType === 'image/webp'));
    const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    scene.updateMatrixWorld(true);
    const world = new World();
    const origin = new Vector3();
    const root = scene.getObjectByName('interior_' + label);
    const spawn = root.getObjectByName('spawn_in').getWorldPosition(new Vector3());
    const exit = root.getObjectByName('exit_door').getWorldPosition(new Vector3());
    assert.ok(spawn.z < exit.z - 1.5 && Math.abs(exit.x) < .001 && Math.abs(spawn.y) < .001);
    assert.ok(root.getObjectByName('fire_hearth').position.y > 0);
    const photos = root.children.filter(node => node.name.startsWith('photo_'));
    assert.equal(photos.length, label === '06' ? 5 : 2);
    if (label === '06') assert.equal(photos.filter(frame => frame.name.startsWith('photo_ribbon_')).length, 4);
    for (const frame of photos) {
      assert.ok(frame.userData.width > .5 && frame.userData.height > .4);
      const inward = origin.clone().sub(frame.getWorldPosition(new Vector3()));
      assert.ok(frame.getWorldDirection(new Vector3()).dot(inward) > 0);
    }
    const materials = new Map();
    let triangles = 0;
    root.traverse(node => {
      if (!node.isMesh) return;
      if (node.name.startsWith('col_')) {
        const { min, max } = new Box3().setFromObject(node);
        assert.ok(node.userData.collider && Math.abs(min.y) < .002);
        assert.equal(node.geometry.index.count, 36);
        world.addBox(min.x, min.z, max.x, max.z, max.y, node.name);
      } else {
        if (node.isInstancedMesh) assert.equal(node.count, 8);
        triangles += node.geometry.index.count / 3 * (node.isInstancedMesh ? node.count : 1);
        const name = node.material.name;
        if (!materials.has(name)) materials.set(name, []);
        materials.get(name).push(node);
      }
    });
    assert.equal(world.colliders.length, expectedBoxes);
    assert.equal(triangles, [40134,41520,34750,50536,42373,36346,42604,47012][Number(label) - 1]);
    assert.ok(triangles + 12 * world.colliders.length <= 60_000);
    const glass = label === '06' || label === '08';
    assert.equal(materials.size, glass ? 7 : 6);
    if (glass) {
      const [pane] = materials.get('glass_emissive');
      assert.ok(pane.material.emissiveIntensity > 1 && pane.material.emissiveMap?.channel === 0);
      assert.equal(pane.geometry.attributes.uv.count, pane.geometry.attributes.position.count);
    }
    const [shell] = materials.get('room_gi');
    assert.equal(shell.material.emissiveMap.channel, 1);
    assert.equal(shell.geometry.attributes.uv1.count, shell.geometry.attributes.position.count);
    let streetCorners = 0, bulbs = 0;
    for (const lamps of materials.get('lamp_emissive')) {
      assert.ok(lamps.material.emissiveIntensity > 1 && lamps.material.emissiveMap?.channel === 0);
      const lights = lamps.geometry.getAttribute('uv');
      for (let index = 0; index < lights.count; index++) {
        const across = lights.getX(index), down = lights.getY(index);
        if (across < .75 && down < .375) streetCorners++;
        else {
          assert.ok(Math.abs(across - .875) < .001 && Math.abs(down - .1875) < .001);
          bulbs++;
        }
      }
    }
    assert.equal(streetCorners, label === '08' ? 8 : 4);
    assert.ok(bulbs > 100);
    let knit = 0;
    for (const part of materials.get('joinery')) {
      const cloth = part.geometry.getAttribute('uv');
      for (let index = 0; index < cloth.count; index++) {
        if (cloth.getX(index) > .64 && cloth.getY(index) > .406 && cloth.getY(index) < .688) knit++;
      }
    }
    assert.ok(knit >= 120, 'missing Fair Isle folds');
    for (const offset of [-.2, 0, .2]) {
      for (let step = 0; step <= 24; step++) {
        const point = spawn.clone().lerp(exit, step / 24 * .72);
        const resolved = world.resolve(point.x + offset, point.z, 0, .276);
        assert.ok(Math.hypot(resolved.x - point.x - offset, resolved.z - point.z) < .001);
      }
    }
    assert.ok(world.resolve(exit.x, exit.z - .03, 0, .276).z < exit.z - .35);
  });
}
