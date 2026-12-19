import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
const { aimAssist, ballistic, MATCH, segmentBlocked } = await import('./rules.ts');

test('ballistic arc lands on the target', () => {
  const from = new Vector3(0, 1.2, 0), to = new Vector3(4, 0.8, 7), g = 9.8;
  const v = ballistic(from, to, MATCH.throwSpeed, g);
  const t = Math.hypot(4, 7) / MATCH.throwSpeed;
  const p = from.clone().addScaledVector(v, t).add(new Vector3(0, -0.5 * g * t * t, 0));
  assert.ok(p.distanceTo(to) < 1e-6, `landed ${p.toArray()}`);
});

test('very close targets still get a minimum flight time', () => {
  const v = ballistic(new Vector3(), new Vector3(0.5, 0, 0), 14, 9.8);
  assert.ok(Math.abs(v.x - 2) < 1e-9);
});

test('aim assist picks the nearest target inside the cone only', () => {
  const from = new Vector3(), dir = new Vector3(0, 0, 1);
  const near = new Vector3(1, 0, 6), far = new Vector3(0, 0, 12), side = new Vector3(6, 0, 2), behind = new Vector3(0, 0, -5);
  assert.equal(aimAssist(from, dir, [far, near, side, behind], 25), near);
  assert.equal(aimAssist(from, dir, [side, behind], 25), null);
});

test('match rules are winnable before hearts run out', () => {
  assert.ok(MATCH.win > 0 && MATCH.hearts >= 3 && MATCH.windup >= 0.4, 'enemy throws are telegraphed');
  assert.ok(MATCH.cooldown < MATCH.reload);
});

test('line of sight is blocked by tall colliders only', () => {
  const sleigh = { kind: 'box', minX: 2, minZ: -1, maxX: 3, maxZ: 1, top: 1.2 };
  const curb = { kind: 'circle', x: 5, z: 0, r: 0.5, top: 0.2 };
  assert.equal(segmentBlocked(0, 0, 8, 0, [sleigh]), true);
  assert.equal(segmentBlocked(0, 0, 8, 0, [curb]), false);
  assert.equal(segmentBlocked(0, 0, 0, 8, [sleigh]), false);
});
