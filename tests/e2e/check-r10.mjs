import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

function verifyMarket(test) {
  assert.equal(new Set(test.pids).size, 2);
  assert.equal(test.server.sockets, 4);
  assert(test.device.touch > 0 && test.device.secure);
  assert.deepEqual([test.device.width, test.device.height], [667, 375]);
  const steps = Object.fromEntries(test.game.map(step => [step.label, step.phones]));
  const at = (label, count) => {
    const phones = steps[label];
    assert.deepEqual(phones.map(phone => [phone.role, phone.peer]), [['her', 'him'], ['him', 'her']], label);
    for (const phone of phones) {
      assert.equal(phone.net, 'connected', label);
      assert.equal(phone.mounts.length, 5);
      assert.deepEqual(phone.mounts.map(value => value === 2), [0, 1, 2, 3, 4].map(index => index < count), label);
      assert.equal(phone.won, Number(count === 5), label);
      assert.deepEqual(phone.gifts.filter(id => id === 'market-starlight'), count === 5 ? ['market-starlight'] : [], label);
      assert.equal(phone.stars, 1, label);
    }
    return phones;
  };
  for (const [index, collector] of [0, 1, 1, 1, 0].entries()) {
    const before = at('pick-' + index, 0)[collector];
    assert.match(before.action, /Nhặt châu/);
    assert.equal(before.mounts[index], 1);
    const after = at('basket-' + index, 0);
    assert(after.every(phone => phone.mounts[index] === 0));
    assert(after[collector].guide?.includes((index + 1) + '/5'));
    assert(at('mount-' + index, index).every(phone => phone.action?.includes('Treo châu ' + index + '/5')));
    const mask = (1 << (index + 1)) - 1;
    const sent = peer => peer.baubles.some(event => event.direction === 'sent' && event.picked === 31 && event.hung === mask);
    assert(sent(test.wire[index % 2 ? 0 : 1]), 'mount ' + index);
  }
  at('before-reload', 2);
  at('rejoin-2', 2);
  assert(at('won', 5).every(phone => phone.guide === 'Hoan hô! Quà đã vào túi.'));
  assert(at('settled', 5).every(phone => !phone.guide && !phone.action));
  at('rejoin-5', 5);
  at('shared-gift', 5);
  for (const [index, phone] of test.wire.entries()) {
    assert.equal(phone.connections, 2);
    assert(phone.baubles.some(packet => packet.direction === 'sent' && packet.picked > 0 && !packet.hung));
    const replay = phone.baubles.find(packet => packet.connection === 2 && packet.direction === 'received');
    assert.deepEqual([replay.picked, replay.hung], [31, index ? 3 : 31]);
  }
  console.log('O5/M11: 5 shared pickups, 5 alternating mounts, 2 rejoins, both rewarded');
}

export async function checkRelease({ pack, load, raw, output, montage }) {
  const read = name => {
    const test = load(pack ? raw + '/r10-' + name + '.json' : output + '/' + name + '.json');
    assert.equal(test.name, 'r10-' + name);
    assert(test.completed && !test.console.some(entry => entry.type === 'pageerror'));
    return test;
  };
  const market = read('market'), walk = read('walk'), cold = read('load');
  verifyMarket(market);
  const { timing } = cold;
  assert.deepEqual([timing.width, timing.height, timing.memories], [667, 375, 6]);
  assert(timing.touch && timing.secure && cold.cpu > 1 && cold.profile.latency > 0);
  assert(timing.envelope > 0 && timing.envelope <= timing.open && timing.open < timing.walkTap && timing.walkTap <= timing.walk);
  console.log('Cold: envelope', timing.envelope, 'ms, walk', timing.walk, 'ms');
  assert.deepEqual([walk.load.width, walk.load.height], [667, 375]);
  assert.equal(walk.samples.length, 16);
  walk.samples.forEach((sample, index) => {
    assert.equal(sample.minute, index);
    if (index % 5 === 0) assert(sample.afterGC > 0);
    if (!index) return;
    assert(sample.elapsedMs > (walk.samples[index - 1].elapsedMs ?? 0));
    assert(!sample.inactive && sample.frames && sample.metres > 30 && sample.calls && sample.triangles);
    assert(sample.heap && sample.estimatedBytes && sample.p50 > 0 && sample.p95 >= sample.p50 && sample.worst >= sample.p95);
  });
  assert(walk.samples.at(-1).elapsedMs >= 900000);
  console.log('Soak: 15 active minutes,', walk.samples.at(-1).elapsedMs, 'ms');
  if (!pack) return;
  for (const test of [market, walk, cold]) {
    writeFileSync(output + '/' + test.name.slice(4) + '.json', JSON.stringify(test, null, 2) + '\n');
  }
  const pair = label => [label, label + '-him'];
  await montage('heart', [...pair('22-hug'), ...pair('probe-hug-3')],
    '<svg width="1336" height="752" stroke="#ff765f" fill="none" stroke-width="3">' +
    '<ellipse cx="304" cy="221" rx="50" ry="44"/><ellipse cx="973" cy="221" rx="50" ry="44"/></svg>');
  await montage('pickups', [0, 1, 2, 3, 4].flatMap(index => pair('pick-' + index)));
  await montage('west', ['pick-3-him', 'basket-3-him']);
  await montage('mounts', [0, 1, 2, 3, 4].flatMap(index => pair('mount-' + index)));
  await montage('rejoin', [...pair('before-reload'), 'reload-2', 'reload-5', ...pair('rejoin-2'), ...pair('rejoin-5')]);
  await montage('reward', [...pair('won'), ...pair('settled'), ...pair('shared-gift')]);
  await montage('cold', ['cold-envelope', 'cold-walk']);
  await montage('soak', [0, 5, 10, 15].map(minute => 'r10-walk-' + minute));
}
