import assert from 'node:assert/strict';
import { shot } from './harness.mjs';

function instrument({ round9, round10 }) {
  const { player, camera, world, scene, uniforms, bus } = __ctx;
  const round = value => +value.toFixed(3);
  const vector = point => point.toArray().map(round);
  const cast = scene.getObjectByName('character');
  const stick = document.querySelector('.walk-stick');
  const roles = ['her', 'him'].map(role => {
    const body = cast.getObjectByName(role);
    const joint = name => body.getObjectByName(name);
    const face = joint('Face'), eyes = joint('eye_over');
    const bones = ['head', 'leftFoot', 'rightFoot', 'leftHand', 'rightHand'].map(joint);
    const arms = ['left', 'right'].map(side => ['UpperArm', 'LowerArm', 'Hand'].map(part => joint(side + part)));
    const flex = arm => {
      const [shoulder, elbow, wrist] = arm.map(bone => player.position.clone().setFromMatrixPosition(bone.matrixWorld));
      return round(elbow.clone().sub(shoulder).angleTo(wrist.sub(elbow)) * 180 / Math.PI);
    };
    const morph = name => face?.morphTargetInfluences?.[face.morphTargetDictionary?.[name]];
    const point = player.position.clone();
    return () => {
      const [head, left, right, handL, handR] = bones.map(bone => vector(point.setFromMatrixPosition(bone.matrixWorld)));
      const floor = world.groundHeight(body.position.x, body.position.z);
      point.set(0, .066, .02).applyMatrix4(bones[0].matrixWorld);
      const center = vector(point);
      const screen = vector(point.project(camera));
      const direction = vector(point.setFromMatrixColumn(bones[0].matrixWorld, 2).normalize());
      return { head, center, direction, handL, handR, screen, flex: round9 ? arms.map(flex) : undefined, floor: round(floor),
        foot: round(Math.min(left[1], right[1]) - floor), up: round(body.matrixWorld.elements[5]),
        shown: cast.visible && body.visible, face: Boolean(face?.visible && face.material.uniforms.albedo.value?.image),
        eyes: Boolean(eyes?.visible), blink: morph('blinkLeft'), smile: morph('smile') };
    };
  });
  const locks = [];
  if (round10) for (const body of ['her', 'him']) {
    cast.getObjectByName(body).traverse(node => {
      if (node.name.startsWith('hair_') && node.isBone) {
        locks.push({ body, node, before: node.quaternion.clone(), previous: node.quaternion.clone() });
      }
    });
  }
  let current;
  const time = () => round(uniforms.uTime.value);
  const snapshot = () => {
    const { x, y, z } = camera.position;
    const wall = world.colliders.find(item => item.top > y && (item.kind === 'circle'
      ? (item.x-x)**2 + (item.z-z)**2 < item.r**2
      : x > item.minX && x < item.maxX && z > item.minZ && z < item.maxZ));
    const actors = roles.map(sample => sample());
    const gap = Math.hypot(...actors[0].center.map((value, index) => value - actors[1].center[index]));
    return { at: time(), pos: vector(player.position), yaw: round(player.yaw), eye: vector(camera.position),
      dragging: stick.classList.contains('is-active'), speed: round(Math.hypot(player.velocity.x, player.velocity.z)),
      wall, actors, gap: round(gap) };
  };
  bus.addEventListener('character:locomotion', ({ detail }) => current?.cues.push([time(),detail.clip]));
  function frame() {
    if (!current) return;
    const sample = snapshot();
    if (sample.at !== current.last.at) {
      const previous = current.last;
      const distance = round(Math.hypot(...sample.eye.map((value, axis) => value - previous.eye[axis])));
      if (distance > current.cut.distance) current.cut = {
        distance, from: previous.eye, to: sample.eye, at: sample.at, seconds: round(sample.at - previous.at),
      };
      if (distance > 2) current.jumps++;
      current.last = sample;
      current.frames++;
      for (const { body, node, before, previous } of locks) {
        const rotation = node.quaternion;
        const delta = previous.angleTo(rotation) * 180 / Math.PI;
        const hair = current.hair[body];
        if (!Number.isFinite(delta)) hair.invalid++;
        if (delta > hair.peak) Object.assign(hair, { peak: round(delta), joint: node.name, at: sample.at });
        if (delta > 5 && before.angleTo(previous) > .087 && before.angleTo(rotation) < .018) hair.rebounds++;
        before.copy(previous);
        previous.copy(rotation);
      }
      if (sample.dragging) current.held++;
      current.peakSpeed = Math.max(current.peakSpeed, sample.speed);
      current.peakY = Math.max(current.peakY, sample.pos[1]);
      if (sample.gap < current.closest.gap) current.closest = sample;
      if (sample.wall) current.inside++;
      if (sample.actors.some(actor => !actor.face || !actor.eyes)) current.missing++;
      if (sample.actors.some(actor => actor.up <= 0 || actor.head[1] <= actor.floor + actor.foot || actor.foot < -.06)) current.badPose++;
      if (sample.actors.some(actor => !actor.shown)) current.hidden++;
      if (!current.anomaly && (current.inside || current.missing || current.hidden || current.badPose)) current.anomaly = sample;
    }
    requestAnimationFrame(frame);
  }
  window.qa8 = { snapshot, begin() {
    const first = snapshot();
    current = { first, last: first, closest: first, frames: 0, held: 0, peakSpeed: 0, peakY: 0,
      inside: 0, missing: 0, badPose: 0, hidden: 0, cues: [], jumps: 0, cut: { distance: 0 } };
    if (round10) {
      current.hair = {};
      for (const body of ['her', 'him']) current.hair[body] = { bones: 0, peak: 0, invalid: 0, rebounds: 0 };
      for (const lock of locks) {
        lock.before.copy(lock.node.quaternion);
        lock.previous.copy(lock.node.quaternion);
        current.hair[lock.body].bones++;
      }
    }
    requestAnimationFrame(frame);
  }, end() { const result = current; current = null; return result; } };
}

export async function focus({ her, him, both, home, hold, move, approach, data, tap }) {
  const round10 = data.name === 'r10-focus';
  const round9 = round10 || data.name === 'r9-focus';
  await both(page => page.evaluate(instrument, { round9, round10 }));
  const probe = async (name, act) => {
    const samples = [];
    await both(page => page.evaluate(() => qa8.begin()));
    const snap = async (delay = 0) => {
      await her.waitForTimeout(delay);
      const label = 'probe-' + name + '-' + samples.length;
      const phones = await both(page => page.evaluate(() => qa8.snapshot()));
      await both(page => shot(page, label + (page === him ? '-him' : '')));
      samples.push({ label, phones });
    };
    await act(snap);
    const stats = await both(page => page.evaluate(() => qa8.end()));
    const online = await both(page => page.locator('.net-dot').getAttribute('data-state'));
    (data.scenes ??= {})[name] = { samples, stats, online };
    console.log(name, stats.map(phone => [phone.frames, phone.last.pos, phone.inside, phone.badPose, phone.missing]));
    assert.deepEqual(online, ['connected', 'connected']);
    await her.waitForTimeout(650);
  };
  const reset = async () => { await both(home); await her.waitForTimeout(850); };
  if (round10) {
    const { portraits } = await import('./round10.mjs');
    await portraits({ her, both, reset, probe, hold, data });
  }
  if (round9) {
    for (const page of [her, him]) {
      for (const speed of ['walk', 'sprint']) {
        for (const sign of [-1, 1]) {
          await reset();
          const name = [page === her ? 'her' : 'him', speed, sign < 0 ? 'left' : 'right'].join('-');
          const sprint = speed === 'sprint';
          if ((await page.locator('.walk-sprint').getAttribute('aria-pressed') === 'true') !== sprint) await tap(page, '.walk-sprint');
          await probe(name, snap => hold(page, '.walk-zone', [sign * (sprint ? 62 : 22), 0], async () => {
            await snap(180);
            await snap(850);
          }));
          if (sprint) await tap(page, '.walk-sprint');
        }
      }
    }
  }
  for (const kind of ['hug','kiss']) {
    await reset();
    await tap(her, '.qs-together');
    if (kind === 'kiss') {
      await tap(her, '.qs-arc [data-action=more]');
      data.activities = await her.locator('.qs [data-action]').evaluateAll(nodes => nodes.map(node => node.dataset.action));
    }
    await tap(her, '.qs [data-action=' + kind + ']');
    await tap(him, '.qs-yes');
    await both(page => page.locator('.qs-stop').waitFor());
    const starts = await both(page => page.evaluate(() => qa8.snapshot().at));
    await probe(kind, async snap => {
      const offsets = [0, .8, 1.85, 2.75, 3.55, 4.4];
      if (round9) offsets.push(kind === 'hug' ? 5.15 : 5.55);
      for (const offset of offsets) {
        if (offset) await both(page => page.waitForFunction(target => qa8.snapshot().at >= target,
          starts[page === her ? 0 : 1] + offset));
        await snap();
      }
    });
    await both(page => page.locator('.qs-stop').waitFor({ state:'detached' }));
  }
  const drag = async (name, delta, times) => probe(name, snap => hold(her, '.walk-zone', delta, async () => {
    for (const delay of times) await snap(delay);
  }));
  await reset();
  await drag('shared', [-62,0], [250, 950, round9 ? 1850 : 1150]);
  await reset();
  await drag('reverse', [0,62], [250, 800, 1050]);
  await reset();
  await move(him, 'north', 4);
  await home(her);
  const pan = await him.evaluate(() => {
    const { position } = __ctx.player;
    const target = Math.atan2(-position.x, 7 - position.z);
    const camera = __ctx.camera.position;
    const current = Math.atan2(position.x - camera.x, position.z - camera.z);
    const delta = current - target;
    return Math.round(Math.atan2(Math.sin(delta), Math.cos(delta)) / .0054 / 3);
  });
  for (let pass = 0; pass < 3; pass++) await hold(him, '#scene', [pan,0], () => him.waitForTimeout(80));
  await him.waitForTimeout(800);
  await drag('turn', [0,62], [80, 150, 530]);
  await home(her);
  await hold(him, '#scene', [125,0], () => him.waitForTimeout(100));
  await him.waitForTimeout(700);
  await drag('diagonal', [0,62], [100, 160, 450]);
  await home(her);
  await tap(her, '.walk-sprint');
  await drag('sprint', [-62,0], [180, 580]);
  await home(her);
  await probe('jump', async snap => { await tap(her, '.walk-jump'); await snap(220); await snap(950); });
  if (round9 && await her.locator('.walk-sprint').getAttribute('aria-pressed') === 'true') await tap(her, '.walk-sprint');
  await approach(her);
  await her.waitForTimeout(850);
  await probe('wall', async snap => {
    if (round9) await move(her, 'north', '.winter-prompt[data-kind=door]');
    await hold(her, '.walk-zone', [0,-62], async () => {
      await her.locator('.winter-prompt[data-kind=door]').waitFor();
      await snap(840);
    });
    for (let pass = 0; pass < 3; pass++) await hold(her, '#scene', [-194,0], () => her.waitForTimeout(90));
    await snap(700);
    await hold(her, '.walk-zone', [62,0], () => snap(1100));
    await home(her);
    await snap();
  });
  data.checks.push('couple', 'controls');
}
