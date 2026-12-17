import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { World } from '../../../src/core/world.ts';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: async () => new Texture() }));

const boxes = { '01': 13, '02': 17, '03': 11, '04': 14, '05': 10, '06': 11, '07': 13, '08': 22 };
for (const [label, expectedBoxes] of Object.entries(boxes)) {
  test('Packed interior ' + label + ': lighting, mounts and walkable doorway', async () => {
    const url = new URL('../../../public/models/village/interior_' + label + '.glb', import.meta.url);
    const bytes = readFileSync(url);
    const original = ['01', '04', '07'].includes(label);
    assert.ok(bytes.byteLength <= (original ? 2_000_000 : 1_200_000));
    const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'));
    assert.deepEqual(doc.images.map(image => image.mimeType), ['image/webp', 'image/webp']);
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
        triangles += node.geometry.index.count / 3;
        materials.set(node.material.name, node);
      }
    });
    assert.equal(world.colliders.length, expectedBoxes);
    assert.ok(triangles > 0 && triangles + 12 * world.colliders.length <= 60_000);
    const glass = label === '06' || label === '08';
    assert.equal(materials.size, glass ? 7 : 6);
    if (glass) {
      const pane = materials.get('glass_emissive');
      assert.ok(pane.material.emissiveIntensity > 1 && pane.material.emissiveMap?.channel === 0);
      assert.equal(pane.geometry.attributes.uv.count, pane.geometry.attributes.position.count);
    }
    const shell = materials.get('room_gi');
    assert.equal(shell.material.emissiveMap.channel, 1);
    assert.equal(shell.geometry.attributes.uv1.count, shell.geometry.attributes.position.count);
    const lamps = materials.get('lamp_emissive');
    assert.ok(lamps.material.emissiveIntensity > 1 && lamps.material.emissiveMap?.channel === 0);
    const lights = lamps.geometry.getAttribute('uv');
    let streetCorners = 0, bulbs = 0;
    for (let index = 0; index < lights.count; index++) {
      const across = lights.getX(index), down = lights.getY(index);
      if (across < .75 && down < .375) streetCorners++;
      if (Math.abs(across - .875) < .001 && Math.abs(down - .1875) < .001) bulbs++;
    }
    assert.equal(streetCorners, label === '08' ? 8 : 4);
    assert.equal(streetCorners + bulbs, lights.count);
    const cloth = materials.get('joinery').geometry.getAttribute('uv');
    let knit = 0;
    for (let index = 0; index < cloth.count; index++) {
      if (cloth.getX(index) > .64 && cloth.getY(index) > .406 && cloth.getY(index) < .688) knit++;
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
