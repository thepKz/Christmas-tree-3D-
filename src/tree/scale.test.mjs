import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { Box3, Scene, Texture, TextureLoader, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { locomotion } from '../character/physics.ts';
import { BASE_RADIUS, TREE_HEIGHT } from './profile.ts';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(/^\.\/[a-z]+$/.test(specifier) || specifier === '../render/ranges' ? `${specifier}.ts` : specifier, context);
  },
});
const { createTree } = await import('./index.ts');
hooks.deregister();

for (const tier of [0, 1, 2]) {
  test(`tier ${tier}: fir fits plaza, blocks walking and releases only its own collider`, async context => {
    context.mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture());
    const world = new World();
    if (tier) world.addCircle(0, 0, .9, TREE_HEIGHT, 'tree');
    const previous = structuredClone(world.colliders);
    const tree = await createTree({
      world, quality: { tier }, config: { memories: Array(6) }, scene: new Scene(),
      base: '', bus: new EventTarget(), uniforms: {}, envMap: null,
    });
    const bounds = new Box3().setFromObject(tree.object, true);
    assert.ok(Math.abs(bounds.max.y - TREE_HEIGHT) < .02);
    assert.ok(Math.abs(bounds.max.z - BASE_RADIUS) < .35);
    const meshes = tree.object.children;
    assert.ok(meshes.length <= 10);
    const triangles = meshes.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3 * (mesh.count ?? 1), 0);
    assert.ok(triangles <= [45000, 90000, 220000][tier]);
    assert.equal(world.colliders.length, 1);
    const position = new Vector3();
    const body = locomotion(world, position);
    body.spawn();
    for (let frame = 0; frame < 90; frame++) {
      body.advance(1 / 60, 0, -5, frame === 33);
      assert.ok(position.z > BASE_RADIUS);
    }
    assert.ok(position.z < BASE_RADIUS + .6);
    for (let frame = 0; frame < 45; frame++) body.advance(1 / 60, 4, -3, false);
    assert.ok(position.x > 1 && position.z < BASE_RADIUS);
    world.addCircle(8, 2, .3, 3, 'lamp');
    tree.dispose();
    assert.deepEqual(world.colliders.slice(0, -1), previous);
    assert.equal(world.colliders.at(-1).tag, 'lamp');
  });
}
