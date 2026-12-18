import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Group, Scene, Vector3 } from 'three';
import { context, parseVrm } from './runtime.mjs';

const { animate, performers } = await import('../../src/character/animation.ts');
const { motion } = await import('../../src/social/motion.ts');
const { couple } = await import('../../src/sky/couple.ts');
const { passenger } = await import('../../src/santa/passengers.ts');
const roles = ['her', 'him'], sides = ['L', 'R'];
const step = 1 / 30;
const idle = { speed: 0, turn: 0, vertical: 0, grounded: true, emote: null };
const position = bone => bone.getWorldPosition(new Vector3());

async function mount(ctx, cast, name) {
  const bytes = await readFile(new URL('../../public/characters/vrm/' + name + '.vrm', import.meta.url));
  const rig = await parseVrm(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), name, ctx);
  const body = new Group();
  body.name = name;
  body.add(rig.root);
  cast.add(body);
  const skin = (side, part) => rig.root.getObjectByName('J_Bip_' + side + '_' + part);
  const point = (side, part) => position(skin(side, part));
  const down = side => {
    const shoulder = body.worldToLocal(point(side, 'UpperArm'));
    const elbow = body.worldToLocal(point(side, 'LowerArm'));
    return Math.asin(shoulder.sub(elbow).normalize().y) * 180 / Math.PI;
  };
  for (const side of sides) {
    assert.ok(down(side) > 69 && down(side) < 76, name + ' rest');
    assert.ok(Math.abs(skin(side, 'Middle1').rotation.z) > .1, name + ' knuckles');
  }
  const animator = animate(ctx, body, rig, {}, name === 'her' ? 0 : 1.81);
  animator.update(step, idle, ctx.camera.position, false);
  body.updateMatrixWorld(true);
  for (const side of sides) assert.ok(down(side) > 25, name + ' before reel');
  await animator.ready;
  const actor = performers.get(body);
  assert.ok(actor);
  return { name, body, actor, animator, point, down };
}

test('VRoid: skin rests below horizontal through reel, script-only frames and return to idle', async contextTest => {
  const ctx = context(1), cast = new Group();
  ctx.scene = new Scene();
  cast.name = 'character';
  ctx.scene.add(cast);
  const pair = await Promise.all(roles.map(role => mount(ctx, cast, role)));
  const director = motion(ctx, cast, false);
  contextTest.after(() => {
    director.reset();
    for (const member of pair) member.animator.dispose();
  });
  const minima = new Map();
  let checks = 0;
  function check(kind, time, lead) {
    cast.updateMatrixWorld(true);
    for (const member of pair) for (const side of sides) {
      const angle = member.down(side);
      assert.ok(Number.isFinite(angle));
      const leading = member.name === lead;
      const raised = (kind === 'hug' && time > .2 && time < 4.95 && member.name === 'her') ||
        (kind === 'carry' && member.name === 'her') || (kind === 'throw' && side === 'R') ||
        (kind === 'lantern' && side === (leading ? 'R' : 'L')) || (kind === 'photo' && side === (leading ? 'L' : 'R'));
      if (raised) continue;
      checks++;
      assert.ok(angle > 25, [kind, time, member.name, side, angle].join(' '));
      minima.set(kind, Math.min(minima.get(kind) ?? 90, angle));
    }
  }
  function tick() {
    ctx.uniforms.uTime.value += step;
    for (const member of pair) member.animator.update(step, idle, ctx.camera.position, false);
  }
  const closing = couple(ctx);
  for (const time of [0, 15.5, 18.8, 22]) {
    closing.pose(time, time >= 15);
    check('closing', time);
  }
  closing.restore();
  for (const member of pair) {
    const seat = passenger(member.body, new Group(), member.name === 'her' ? 1 : -1);
    const ankle = member.point('L', 'Foot');
    for (const time of [0, 1.5, 4, 8]) {
      seat.show(time);
      check('sleigh', time);
      assert.ok(member.point('L', 'Foot').distanceTo(ankle) > .2);
    }
    seat.dispose();
  }
  for (const take of ['idle', 'cold', 'start', 'walk', 'jog', 'run', 'sprint', 'stairs', 'slope', 'jump', 'air',
    'soft', 'hard', 'turn90', 'turn180', 'pivot', 'wave', 'stop', 'glideLeft', 'glideRight']) {
    for (let frame = 0; frame <= 48; frame++) {
      for (const { actor } of pair) {
        const bank = take === 'glideLeft' ? 1 : take === 'glideRight' ? -1 : 0;
        actor.rig.root.rotation.z = bank * .58 * .64;
        actor.play(bank ? 'air' : take, frame / 48, 1);
        actor.apply(frame * step);
        actor.correct();
        actor.rig.update(step);
      }
      check(take, frame);
    }
  }
  for (const { actor } of pair) actor.rig.root.rotation.z = 0;
  const center = new Vector3(0, 0, 6);
  const scripted = new Set(['hands', 'dance', 'sit', 'ground', 'stars', 'build', 'write', 'lantern', 'carry', 'throw', 'photo']);
  for (const lead of roles) {
    const player = { character: lead, position: center.clone(), velocity: new Vector3(), yaw: 0, emote: null };
    for (const [kind, duration] of Object.entries({ hug: 5, cheek: 6, forehead: 6, backHug: 5, hands: 4, dance: 24,
      sit: 3, ground: 3, turnSmile: 5, liftSpin: 5, stars: 3, build: 3, write: 3, photo: 6, carry: 4, throw: 3.6, lantern: 7 })) {
      director.reset();
      player.position.copy(center);
      const site = kind === 'sit' ? 8.2 : 0;
      const action = { kind: kind === 'ground' ? 'sit' : kind, id: kind, active: true, lead, x: site, z: site || 6, yaw: 0 };
      let peak = 0;
      for (let frame = 0; frame <= duration / step; frame++) {
        const time = frame * step;
        tick();
        if (scripted.has(kind)) {
          director.update(player, null, action, time, step, ctx.uniforms.uTime.value);
        } else {
          assert.ok(director.direct(kind, cast.getObjectByName(lead), center, 0, time, step));
        }
        check(kind, time, lead);
        if (kind === 'dance' && time >= .75 && time <= 23.25) {
          for (const side of sides) {
            const distance = pair[0].point(side, 'Middle1').distanceTo(pair[1].point(side === 'L' ? 'R' : 'L', 'Middle1'));
            assert.ok(distance < .065, 'dance grip: ' + distance);
          }
          for (const member of pair) peak = Math.max(peak, Math.abs(member.point('L', 'Foot').y - member.point('R', 'Foot').y));
        }
        if ((kind === 'sit' || kind === 'ground') && time >= .7) {
          for (const member of pair) for (const side of sides) {
            const gap = member.point(side, 'Middle1').sub(member.point(side, 'LowerLeg'));
            assert.ok(gap.y > 0 && gap.length() < .18, 'hand above knee: ' + gap.toArray());
          }
        }
      }
      if (kind === 'dance') assert.ok(peak > .035, 'alternating feet');
      director.reset();
      for (let frame = 0; frame < 10; frame++) { tick(); check('release', frame); }
    }
  }
  console.log(checks, 'arm checks', Array.from(minima, ([key, value]) => key + ':' + value.toFixed(1)).join(' '));
});
