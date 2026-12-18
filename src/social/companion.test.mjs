import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Raycaster, Scene, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { companion } from './companion.ts';

function fixture() {
  const scene = new Scene(), village = new Group();
  village.name = 'village';
  scene.add(village);
  return { scene, village, world: new World() };
}

for (const hz of [20, 60, 120]) {
  test('solo: steady speeds, stops, shoulder turns and jump at ' + hz + ' Hz', () => {
    const ctx = fixture(), guide = companion(ctx, false), player = new Vector3(0, 0, 7);
    const step = 1 / hz;
    const first = guide.update(player, Math.PI, step);
    const previous = first.position.clone();
    let facing = first.yaw;
    for (const [yaw, pace] of [[Math.PI, 1.88], [Math.PI, 5.6], [0, 0], [0, 5.6], [-Math.PI / 2, 1.88], [0, 0]]) {
      for (let frame = 0; frame < hz * 2; frame++) {
        player.x += Math.sin(yaw) * pace * step;
        player.z += Math.cos(yaw) * pace * step;
        player.y = Math.abs(Math.sin(frame * step * Math.PI));
        const buddy = guide.update(player, yaw, step);
        const offset = buddy.position.clone().sub(player).setY(0);
        assert.ok(offset.length() >= 1.2 && offset.length() <= 2);
        assert.equal(buddy.position.y, 0);
        assert.ok(Math.abs(buddy.yaw - facing) <= 8.001 * step);
        assert.ok(previous.distanceTo(buddy.position) <= 7.201 * step);
        if (!pace) assert.deepEqual(buddy.position, previous);
        if (frame > hz * 1.5) {
          assert.ok(Math.abs(buddy.speed - pace) < .01);
          if (pace) assert.ok(offset.dot(new Vector3(Math.sin(yaw), 0, Math.cos(yaw))) < 0);
        }
        previous.copy(buddy.position);
        facing = buddy.yaw;
      }
    }
  });
}

test('solo: stationary feet, periodic glances, player rotating in place and reset', () => {
  const guide = companion(fixture(), false), player = new Vector3(0, 0, 7);
  const start = guide.update(player, Math.PI, 1 / 60).position.clone();
  const angles = [];
  for (let frame = 0; frame < 480; frame++) {
    const buddy = guide.update(player, frame * .05, 1 / 60);
    assert.deepEqual(buddy.position, start);
    angles.push(buddy.look.clone().sub(start).angleTo(player.clone().sub(start)));
  }
  assert.ok(Math.min(...angles) < .02 && Math.max(...angles) > .4);
  guide.reset();
  const other = guide.update(player, 0, 1 / 60);
  assert.ok(other.position.x > 1 && other.speed === 0);
});

test('solo: crossing villagers, parked reindeer and a bench do not push through the leader', () => {
  const ctx = fixture(), player = new Vector3(0, 0, 7);
  const crowd = new InstancedMesh(new PlaneGeometry(), undefined, 1), pose = new Matrix4();
  crowd.name = 'villagers/near';
  ctx.village.add(crowd);
  const guide = companion(ctx, false);
  const previous = guide.update(player, Math.PI, 1/60).position.clone();
  ctx.world.addCircle(-1.13, 2, .42, 1.86, 'santa');
  ctx.world.addBox(.5, -3, 2.1, -2.4, .54, 'bench');
  for (let frame = 0; frame < 780; frame++) {
    const east = -4 + frame * .025;
    crowd.setMatrixAt(0, pose.makeTranslation(east, 0, 7.55));
    if (frame > 300) player.z -= 1.88 / 60;
    const { position } = guide.update(player, Math.PI, 1 / 60);
    assert.ok(position.distanceTo(player) >= .7);
    assert.ok(Math.hypot(position.x - east, position.z - 7.55) >= .75);
    assert.ok(Math.hypot(position.x + 1.13, position.z - 2) >= 1.07);
    assert.deepEqual(ctx.world.resolve(position.x, position.z, 0, .34), { x: position.x, z: position.z });
    assert.ok(previous.distanceTo(position) < .121);
    previous.copy(position);
  }
  assert.equal(ctx.world.colliders.length, 2);
});

test('solo: downward hits follow the rendered grid every frame, not the player or the last height', () => {
  const ctx = fixture(), player = new Vector3();
  const mesh = new Mesh(new PlaneGeometry(16, 16, 8, 8).rotateX(-Math.PI / 2));
  mesh.name = 'snow/streets';
  ctx.village.add(mesh);
  const guide = companion(ctx, true), points = mesh.geometry.attributes.position;
  const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  for (let frame = 0; frame < 90; frame++) {
    for (let index = 0; index < points.count; index++) points.setY(index, .18 * Math.sin(index + frame / 16));
    const { position } = guide.update(player, 0, 1 / 30);
    down.ray.origin.set(position.x, 2, position.z);
    const hit = down.intersectObject(mesh, false)[0];
    assert.ok(Math.abs(position.y - hit.point.y) < 1e-6);
  }
  ctx.village.visible = false;
  ctx.world.groundHeight = () => 4.5;
  assert.equal(guide.update(player, 0, 1 / 30).position.y, 4.5);
});
