import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

const separation = (first, second) => Math.hypot(...first.map((value, axis) => value - second[axis]));

export async function checkFocus({ pack, load, raw, output, montage, round }) {
  const round9 = round !== 'r8';
  const test = load(pack ? raw + '/' + round + '-focus.json' : output + '/focus.json');
  assert(test.completed && test.device.secure && test.device.touch > 0);
  assert.deepEqual([test.device.width, test.device.height], [667, 375]);
  assert.equal(new Set(test.pids).size, 2);
  assert.equal(test.server.sockets, 2);
  assert.equal(test.wire.length, 2);
  assert(test.wire.every(peer => !peer.closed && peer.sent && peer.received));
  assert(!test.console.some(entry => entry.type === 'pageerror'));
  const { scenes } = test;
  let frames = 0;
  const expected = { hug: 6, kiss: 6, shared: 3, reverse: 3, turn: 3, diagonal: 3, sprint: 2, jump: 2, wall: 4 };
  if (round === 'r10') {
    expected.play = 2;
    expected.close = 8;
    for (const distance of ['play', 'close']) {
      assert.deepEqual(test[distance].map(view => view.role), ['her', 'him']);
      assert(test[distance].every(view => distance === 'play' ? view.fov > 55 : view.fov < 44));
      const front = scenes[distance].samples[distance === 'play' ? 1 : 0];
      for (const { eye, pos } of front.phones) assert(eye[2] < pos[2] && Math.abs(eye[0] - pos[0]) < .3, 'Wrong portrait bearing');
    }
  }
  if (round9) {
    expected.hug = expected.kiss = 7;
    for (const [actor, name] of ['her', 'him'].entries()) {
      for (const speed of ['walk', 'sprint']) {
        for (const side of ['left', 'right']) {
          const key = [name, speed, side].join('-');
          expected[key] = 2;
          const phones = scenes[key].stats;
          const mover = phones[actor], peer = phones[1 - actor];
          assert(phones.every(({ first }) => first.pos[2] === 7 && Math.abs(first.pos[0]) < 1), key);
          assert.deepEqual(peer.last.pos, peer.first.pos, key);
          assert.equal(peer.held, 0);
          assert(mover.held > mover.frames * .8 && mover.cues.some(([, clip]) => clip === 'start'), key);
          assert((mover.last.pos[0] - mover.first.pos[0]) * (side === 'left' ? -1 : 1) > .5, key);
          assert(speed === 'sprint' ? mover.peakSpeed > 5 : mover.peakSpeed > 0 && mover.peakSpeed < 3, key);
        }
      }
    }
    console.log('V21: both roles, left/right, walk/sprint OK');
  }
  for (const [name, count] of Object.entries(expected)) {
    const { stats, samples, online } = scenes[name];
    assert.deepEqual(online, ['connected', 'connected']);
    assert.equal(samples.length, count);
    assert.equal(stats.length, 2);
    for (const phone of stats) {
      assert(phone.frames > 0 && phone.last.at > phone.first.at, name);
      frames += phone.frames;
      assert.equal(phone.badPose + phone.inside + phone.missing + phone.hidden, 0, name);
      if (round === 'r10') {
        for (const role of ['her', 'him']) {
          const lock = phone.hair[role];
          assert(lock.bones >= 2 && Number.isFinite(lock.peak), role + ' hair: ' + name);
          assert.equal(lock.invalid + lock.rebounds, 0, role + ' hair: ' + name);
        }
      }
    }
    for (const { phones } of samples) {
      assert.equal(phones.length, 2);
      for (const phone of phones) assert(phone.actors.length === 2 && phone.actors.every(actor =>
        actor.shown && actor.face && actor.eyes && Number.isFinite(actor.blink + actor.smile)), name);
    }
    if (pack) await montage(name, samples.flatMap(({ label }) => [label, label + '-him']));
  }
  for (const kind of ['hug', 'kiss']) {
    const contact = scenes[kind].samples.slice(2, 4);
    for (const { phones: [first, second] } of contact) {
      for (const [index, actor] of first.actors.entries()) {
        const peer = second.actors[index];
        if (round9) {
          for (const pose of [actor, peer]) {
            assert(pose.flex.length === 2 && pose.flex.every(Number.isFinite));
            if (kind === 'hug') assert(Math.min(...pose.flex) > 45, 'Straight arm during hug');
            else assert(pose.flex[index] > 30, 'Straight contact arm during kiss');
          }
        }
        for (const point of ['head', 'handL', 'handR']) assert(separation(actor[point], peer[point]) < .05, kind + ' ' + point);
        assert(Math.abs(actor.smile - peer.smile) < .1, kind + ' smile');
        if (kind === 'kiss') assert(Math.min(actor.blink, peer.blink) > .9, 'Eyes open at contact');
      }
    }
  }
  const local = name => scenes[name].stats[0];
  for (const name of ['turn', 'diagonal']) {
    assert(local(name).cues.some(([, clip]) => clip === 'turn180') && local(name).last.pos[2] > 8, name);
  }
  assert(local('reverse').last.pos[2] > 8 && local('sprint').last.pos[0] < -1 && local('sprint').peakSpeed > 5);
  assert(local('jump').peakY > .45 && local('jump').last.pos[1] < .1);
  assert(scenes.wall.samples[0].phones[0].pos[2] < -17 && local('wall').last.pos[2] === 7);
  const stuck = local('shared');
  if (round9) {
    const peer = scenes.shared.stats[1];
    assert(scenes.shared.stats.every(({ first }) => first.pos[2] === 7 && Math.abs(first.pos[0]) < 1));
    assert.deepEqual(peer.last.pos, peer.first.pos);
    assert.equal(peer.held, 0);
    assert(stuck.cues.some(([, clip]) => clip === 'start'));
    console.log('V22: hug cuts >2m', scenes.hug.stats.map(phone => phone.jumps).join('/'));
  } else {
    assert.deepEqual(stuck.first.pos, [0, 0, 7]);
    assert.deepEqual(scenes.shared.stats[1].first.pos, stuck.first.pos);
  }
  assert(stuck.held > stuck.frames * .8 && stuck.last.at - stuck.first.at > 2);
  console.log(frames, 'scene samples, 2 peers, contact bones and face assets OK');
  const stalled = stuck.first.pos[0] - stuck.last.pos[0] < .5;
  const cuts = scenes.hug.stats.map(peer => peer.jumps);
  if (stalled) {
    console.error('V21: no lateral escape at shared spawn, peak speed', stuck.peakSpeed);
    process.exitCode = 1;
  }
  if (Math.max(...cuts) >= 2) {
    console.error('V22: hug camera steps over 2m:', cuts.join('/'));
    process.exitCode = 1;
  }
  if (pack) {
    writeFileSync(output + '/focus.json', JSON.stringify(test, null, 2) + '\n');
    const circles = (height, points) => '<svg width="1336" height="' + height + '" stroke="#ff765f" stroke-width="3" fill="none">' +
      points.map(([x,y,rx,ry]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"/>').join('') + '</svg>';
    if (round === 'r10') return;
    if (round9) {
      await montage('detail', [scenes.hug.samples[2], scenes.hug.samples[3], scenes.kiss.samples[3]]
        .flatMap(({label}) => [label, label + '-him']), circles(1129, [0,669].flatMap(left =>
          [[left+287,196,61,48],[left+287,573,61,48],[left+346,981,65,65]])));
      return;
    }
    if (stalled) await montage('stuck', [...scenes.shared.samples, scenes.sprint.samples[1]].map(item => item.label),
      circles(752, [0,1,2].flatMap(index => [[105+669*(index%2),223+377*Math.floor(index/2),45,38],
        [310+669*(index%2),281+377*Math.floor(index/2),45,32]])));
    await montage('detail', [scenes.hug.samples[2], scenes.hug.samples[3], scenes.kiss.samples[3]]
      .flatMap(({label}) => [label, label + '-him']), circles(1129, [0,669].flatMap(left =>
        [[left+332,105,85,80],[left+332,482,85,80],[left+393,958,125,41]])));
  }
}
