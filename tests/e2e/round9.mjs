import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

export async function baubles({ her, him, both, home, move, hold, cameraYaw, data, shot }) {
  await both(home);
  const market = her.locator('.winter-prompt[data-kind=market]');
  const state = page => page.evaluate(() => {
    const mesh = __ctx.scene.getObjectByName('market/baubles');
    const { mounts, won } = mesh.material.uniforms;
    const guide = document.querySelector('.market-guide');
    return {
      net: document.querySelector('.net-dot').dataset.state,
      pos: __ctx.player.position.toArray().map(value => +value.toFixed(2)),
      guide: guide.hidden ? null : guide.textContent.trim(),
      hung: mounts.value.filter(anchor => anchor.w === 2).length,
      won: won.value, visible: mesh.visible,
      rewards: events7.filter(([key, id]) => key === 'inventory:add' && id === 'market-starlight').length,
    };
  });
  data.game = [];
  const record = async (label, action) => {
    await her.waitForTimeout(350);
    const phones = await both(state);
    console.log(label, action, phones[0]);
    data.game.push({ label, action, phones });
    await shot(her, label);
  };
  const routes = [
    [['south', 8.8], ['east', 2.65]],
    [['east', 5.8], ['north', -1.7], ['east', 9]],
    [['north', -5.8], ['west', 1.75], ['north', -9.25]],
    [['south', -6], ['west', -8.7], ['south', -3.4]],
    [['east', -5], ['south', 8.6]],
  ];
  for (const [index, route] of routes.entries()) {
    for (const [direction, target] of route) await move(her, direction, target);
    await market.waitFor();
    const action = await market.innerText();
    assert.match(action, /Nhặt châu/);
    await record('pick-' + index, action);
    await market.tap();
    await market.waitFor({ state: 'hidden' });
    await record('guide-' + index);
  }
  await move(her, 'east', 0);
  await move(her, 'south', 15.6);
  await move(her, 'west', -12.5);
  await move(her, 'north', 14.9);
  await her.waitForTimeout(850);
  const bearing = await her.evaluate(() => {
    const tree = __ctx.scene.getObjectByName('market/baubles').position;
    const feet = __ctx.player.position;
    return Math.atan2(tree.x - feet.x, tree.z - feet.z);
  });
  const delta = bearing + .48 - await cameraYaw(her);
  const pan = Math.round(-Math.atan2(Math.sin(delta), Math.cos(delta)) / .0054 / 2);
  for (let pass = 0; pass < 2; pass++) await hold(her, '#scene', [pan, 0], () => her.waitForTimeout(100));
  await her.waitForTimeout(600);
  for (let hung = 0; hung < 5; hung++) {
    await market.waitFor();
    const action = await market.innerText();
    assert(action.includes('Treo châu ' + hung + '/5'), action);
    await record('hang-' + hung, action);
    await market.tap();
  }
  await her.locator('.market-guide.won').waitFor();
  await record('won');
  await shot(him, 'won-him');
  await her.waitForTimeout(4200);
  await record('settled');
  assert(!await market.isVisible());
  data.checks.push('5 baubles');
}

export async function checkMarket({ pack, load, raw, output, montage }) {
  const data = load(pack ? raw + '/r9-market.json' : output + '/market.json');
  assert(data.completed && data.device.secure && data.device.touch > 0);
  assert.deepEqual([data.device.width, data.device.height], [667, 375]);
  assert.equal(new Set(data.pids).size, 2);
  assert.equal(data.server.sockets, 2);
  assert(data.wire.length === 2 && data.wire.every(peer => !peer.closed && peer.sent && peer.received));
  assert(!data.console.some(entry => entry.type === 'pageerror'));
  assert.equal(data.game.length, 17);
  const steps = Object.fromEntries(data.game.map(step => [step.label, step]));
  for (const { label, phones } of data.game) {
    assert(phones.length === 2 && phones.every(phone => phone.net === 'connected'), label);
    const finished = label === 'won' || label === 'settled';
    assert.equal(phones[0].rewards, Number(finished), label);
    assert.equal(phones[0].won, Number(finished), label);
    if (finished) assert.equal(phones[0].hung, 5);
  }
  for (let index = 0; index < 5; index++) {
    assert.match(steps['pick-' + index].action, /Nhặt châu/);
    assert(steps['guide-' + index].phones[0].guide.includes((index + 1) + '/5'));
    const hang = steps['hang-' + index];
    assert(hang.action.includes('Treo châu ' + index + '/5'));
    assert.equal(hang.phones[0].hung, index);
  }
  assert.match(steps['guide-4'].phones[0].guide, /Về chợ/);
  assert.equal(steps.won.phones[0].guide, 'Hoan hô! Quà đã vào túi.');
  assert.equal(steps.settled.phones[0].guide, null);
  console.log('M10: 5 pickups, 5 mounts, one local reward, peer rewards:', steps.settled.phones[1].rewards);
  if (pack) {
    writeFileSync(output + '/market.json', JSON.stringify(data, null, 2) + '\n');
    await montage('collect', data.game.slice(0, 10).map(step => step.label));
    await montage('baubles', [...data.game.slice(10).map(step => step.label), 'won-him']);
    await montage('obstruction', ['pick-3', 'guide-3'],
      '<svg width="1336" height="375" fill="none" stroke="#ff765f" stroke-width="3">' +
      '<ellipse cx="311" cy="211" rx="100" ry="89"/><ellipse cx="980" cy="211" rx="100" ry="89"/></svg>');
  }
}
