import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { World } from '../core/world.ts';

const local = registerHooks({ resolve(specifier, context, next) {
  return next(specifier === '../character/physics' ? specifier + '.ts' : specifier, context);
} });
const { characterNames, nameSight } = await import('./names.ts');
local.deregister();

test('names are independently configurable, NFC and readable with older gifts', () => {
  assert.deepEqual(characterNames({herName: '  '}), {her: 'Công Túa', him: 'Anh'});
  assert.deepEqual(characterNames({herName: '  Quỳnh  Chi '.normalize('NFD'), hisName: 'Tuấn\u2014An'}),
    {her: 'Quỳnh Chi', him: 'Tuấn An'});
});

function setup() {
  const world = new World(), bus = new EventTarget(), camera = new PerspectiveCamera();
  camera.position.set(0, 1.65, 3);
  camera.updateMatrixWorld();
  const visible = nameSight({ world, bus, camera }, new AbortController().signal);
  return { world, bus, camera, visible };
}

test('finite rays follow the final camera and clear low furniture and objects beyond the head', () => {
  const { world, camera, visible } = setup();
  const head = new Vector3(0, 1.55, 0);
  world.addBox(-2, 1, 2, 1.6, .9, 'col_sofa');
  world.addBox(-2, -2, 2, -1, 3, 'col_books');
  assert.ok(visible(head));
  world.addCircle(0, 2, .3, 2, 'tree');
  assert.ok(!visible(head));
  camera.position.z = 1.6;
  camera.updateMatrixWorld();
  assert.ok(visible(head));
  world.addBox(-2, .6, 2, .7, 3, 'col_annex_0');
  assert.ok(!visible(head));
  head.z = 1;
  assert.ok(visible(head));
});

test('room footprint rejects a companion beyond an opening and resets on exit', () => {
  const { world, bus, visible } = setup();
  world.addBox(-3, 4, 3, 4.2, 3, 'col_front');
  world.addBox(-3, -4.2, 3, -4, 3, 'col_rear');
  const head = new Vector3(5, 1.5, 1);
  assert.ok(visible(head));
  bus.dispatchEvent(new Event('world:enter'));
  assert.ok(!visible(head));
  assert.ok(visible(new Vector3(1, 1.5, 1)));
  bus.dispatchEvent(new Event('world:exit'));
  assert.ok(visible(head));
  world.addBox(4, 0, 7, 2, 4, 'house_04');
  assert.ok(!visible(head));
});
