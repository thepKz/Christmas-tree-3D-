import assert from 'node:assert/strict';
import { run, hud, phase, shot } from './harness.mjs';
import { production } from './production.mjs';
import { chat, recheck } from './round5.mjs';

async function phone(open) {
  const page = await open(667, 375);
  page.setDefaultTimeout(12000);
  const session = await page.context().browser().newBrowserCDPSession();
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  await session.detach();
  await page.addInitScript(() => {
    window.events7 = [];
    window.marketRewards = [];
    addEventListener('boot-progress', () => {
      __ctx.bus.addEventListener('inventory:add', ({ detail }) => marketRewards.push(detail.id));
    }, { once: true });
    addEventListener('scene-ready', () => {
      __ctx.bus.addEventListener('net:partner', event => { window.other = event.detail; });
      for (const key of ['net:send', 'net:event']) __ctx.bus.addEventListener(key, ({ detail }) => {
        if (detail.action === 'sleigh') events7.push([key, detail.phase]);
      });
      for (const type of ['inventory:add', 'memory:open', 'world:enter', 'world:exit', 'wings:open',
        'wings:close', 'social:active', 'finale:heart', 'story:letter-read']) {
        __ctx.bus.addEventListener(type, ({ detail }) => events7.push([type,
          detail?.index ?? detail?.house ?? detail?.id ?? detail?.kind, detail?.active]));
      }
    });
  });
  const wire = { sent: 0, received: 0, sentRide: 0, receivedRide: 0, closed: 0 };
  page.on('websocket', socket => {
    if (mode === 'r10-market') wire.connections = (wire.connections ?? 0) + 1;
    const pid = processInfo.find(item => item.type === 'browser').id;
    console.log('socket opened', pid);
    for (const direction of ['sent', 'received']) socket.on('frame' + direction, ({ payload }) => {
      wire[direction]++;
      if (mode === 'r10-market' && typeof payload === 'string' && payload.includes('"baubles"')) {
        const { action, picked, hung } = JSON.parse(payload);
        if (action === 'baubles') (wire.baubles ??= []).push({ connection: wire.connections, direction, picked, hung });
      }
      if (typeof payload === 'string' && payload.includes('"sleigh"')) wire[direction + 'Ride']++;
    });
    socket.on('close', () => {
      wire.closed++;
      console.log('socket closed', pid, wire.sent, wire.received);
    });
  });
  return { page, pid: processInfo.find(item => item.type === 'browser').id, wire };
}

const tap = (page, selector) => page.locator(selector).tap();
const position = page => page.evaluate(() => __ctx.player.position.toArray());
const walking = page => page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
const stars = (page, count) => page.waitForFunction(total =>
  document.querySelectorAll('#gs-map g.lit').length === total, count);
const pair = page => page.waitForFunction(() => window.other?.opacity === 1 &&
  other.character !== __ctx.player.character && document.querySelector('.gs-room[data-together]'));

async function hold(page, control, drag, action) {
  const session = await page.context().newCDPSession(page);
  const box = await page.locator(control).boundingBox();
  assert(box, control);
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    await send('touchStart', [{ x, y }]);
    if (drag) await send('touchMove', [{ x: x + drag[0], y: y + drag[1] }]);
    await action();
  } finally {
    await send('touchEnd', []);
    await session.detach();
  }
}

async function cameraYaw(page) {
  return page.evaluate(() => {
    const { player, camera } = __ctx;
    return Math.atan2(player.position.x - camera.position.x, player.position.z - camera.position.z);
  });
}

export async function move(page, direction, until, relative = false) {
  const delta = { north: [0, -62], south: [0, 62], east: [62, 0], west: [-62, 0] }[direction];
  let drag = delta;
  if (!relative && !mode.startsWith('r7-')) {
    await page.waitForTimeout(850);
    const yaw = await cameraYaw(page);
    const [east, south] = delta;
    drag = [-east * Math.cos(yaw) + south * Math.sin(yaw), -east * Math.sin(yaw) - south * Math.cos(yaw)];
    console.log(direction, until, 'from', await position(page), 'drag', drag.map(Math.round));
  }
  await hold(page, '.walk-zone', drag, async () => {
    if (typeof until === 'string') await page.locator(until).waitFor();
    else await page.waitForFunction(({ axis, sign, target }) =>
      (__ctx.player.position[axis] - target) * sign >= -.28,
    { axis: delta[0] ? 'x' : 'z', sign: Math.sign(delta[0] || delta[1]), target: until });
  });
}

export async function home(page) {
  await hud(page, '[data-role=home]');
  await page.waitForFunction(() => __ctx.player.position.length() < 7.1);
  await page.waitForTimeout(600);
}

async function visit(open, data, url, server) {
  const first = await phone(open);
  const second = await phone(open);
  const her = first.page, him = second.page;
  const both = action => Promise.all([her, him].map(action));
  data.pids = [first.pid, second.pid];
  assert.notEqual(her.context(), him.context());
  if (single) assert.equal(first.pid, second.pid);
  else assert.notEqual(first.pid, second.pid);
  data.server = server;
  data.steps = [];
  const states = page => page.evaluate(() => ({
    net: document.querySelector('.net-dot')?.dataset.state,
    role: __ctx.player?.character, sees: window.other?.character,
    phase: document.querySelector('.gift-story')?.dataset.phase,
    stars: document.querySelectorAll('#gs-map g.lit').length,
    pos: __ctx.player?.position.toArray().map(value => +value.toFixed(2)),
    eye: __ctx.camera.position.toArray().map(value => +value.toFixed(2)),
  }));
  const posture = page => page.evaluate(() => {
    const group = __ctx.scene.getObjectByName('character');
    const round = number => +number.toFixed(3);
    return ['her', 'him'].map(role => {
      const body = group.getObjectByName(role);
      const y = joint => round(body.getObjectByName(joint).matrixWorld.elements[13]);
      if (body.getObjectByName('J_Bip_C_Head')) return { role, vrm: true,
        headY: y('J_Bip_C_Head'), footY: y('J_Bip_L_Foot'), knit: !!body.getObjectByName('WinterKnit') };
      return { role, up: round(body.matrixWorld.elements[5]), headY: y('head'), footY: y('leftFoot'),
        rotation: [body.rotation.x, body.rotation.y, body.rotation.z].map(round) };
    });
  });
  const record = async (name, peer = false) => {
    await her.waitForTimeout(330);
    const phones = await both(states);
    if (/^(05-|08-|10-|11-|12-|13-|14-|22-|26-|27-home)/.test(name)) {
      const poses = await both(posture);
      (data.posture ??= {})[name] = poses;
      console.log('posture', name, JSON.stringify(poses));
    }
    console.log(name, JSON.stringify(phones[0]));
    if (mode.endsWith('-journey')) await Promise.all([shot(her, name), peer && shot(him, name + '-him')]);
    data.steps.push({ name, phones, peer });
    assert(phones.every(phone => phone.net === 'connected'), 'Connection lost: ' + name);
  };
  await both(page => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }));
  if (mode.endsWith('-journey')) await shot(her, '01-link');
  await both(async page => {
    await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
    await page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
    assert.equal(await page.evaluate(() => __ctx.config.memories.length), 6);
    await page.locator('.gs-envelope:enabled').waitFor();
  });
  data.device = await her.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    touch: navigator.maxTouchPoints, tier: __ctx.quality.tier, secure: isSecureContext, readyMs: qaReady }));
  await record('02-envelope', true);
  await both(page => tap(page, '.gs-envelope'));
  await both(page => phase(page, 'reveal'));
  await both(page => phase(page, 'explore'));
  await both(page => tap(page, '.gs-mobile[open] [data-act=skip]'));
  await both(page => page.waitForFunction(() => __ctx.uniforms.uReveal.value > .99));
  await her.waitForTimeout(1100);
  await record('03-tree');
  await both(page => tap(page, '.gs-read'));
  await both(page => phase(page, 'letter'));
  await both(page => tap(page, '.gs-skip'));
  await both(page => stars(page, 1));
  await her.waitForTimeout(650);
  await record('04-letter');
  await both(page => tap(page, '.gs-continue'));
  await both(walking);
  if (await him.evaluate(() => __ctx.player.character !== 'him')) await hud(him, '[data-role=him]');
  await both(pair);
  assert.equal(await her.evaluate(() => __ctx.player.character), 'her');
  await record('05-village', true);
  if (single && mode.endsWith('-journey')) {
    await chat(her, him, data, 'pair-');
    await both(page => page.getByRole('button', { name: 'Đóng trò chuyện' }).tap());
  }
  if (mode.endsWith('-focus') || mode.endsWith('-market')) {
    if (mode.endsWith('-market')) {
      const { baubles } = mode === 'r10-market' ? await import('./round10.mjs') : await import('./round9.mjs');
      await baubles({ her, him, both, home, move, hold, cameraYaw, data, shot });
    } else {
      const { focus } = await import('./round8.mjs');
      await focus({ her, him, both, home, hold, move, approach, data, tap });
    }
    data.wire = [first.wire, second.wire].map(counts => ({ ...counts }));
    return;
  }
  data.market = await her.evaluate(() => {
    const wall = __ctx.scene.getObjectByName('market-keepsakes');
    return { anchor: wall.position.toArray(), normal: wall.getWorldDirection(wall.position.clone()).toArray() };
  });
  const sharedSpawn = mode === 'r9-journey' || mode === 'r10-journey';
  if (sharedSpawn) {
    await both(home);
    await record('05-together', true);
    data.light = { first: await lighting(her) };
  } else if (mode === 'r8-journey') {
    await home(him);
    await move(him, 'north', 4);
    await record('05-apart', true);
  }
  if (!sharedSpawn) await home(her);
  await move(her, 'west', -3.6);
  const santa = '.winter-prompt[data-kind=santa]';
  if (!await her.locator(santa).isVisible()) await move(her, 'north', santa);
  await record('06-santa');
  await tap(her, santa);
  for (const [index, text] of ['Tiếp', 'Tiếp', 'Nhận quà'].entries()) {
    await her.waitForTimeout(index ? 550 : 1450);
    const next = her.locator('.noel-talk[open] .noel-next');
    assert.equal(await next.innerText(), text);
    await record('07-talk-' + index);
    await next.tap();
  }
  await stars(her, 2);
  await her.locator('.noel-pocket').getByText('Đã cất vào túi quà').waitFor();
  await record('08-gift');
  const board = page => page.locator('.noel-talk[open]').getByText('Lên xe', { exact: true }).tap();
  await board(her);
  await her.locator('.noel-ride[open]').waitFor();
  const start = await her.evaluate(() => __ctx.uniforms.uTime.value);
  data.invited = await him.locator('.noel-talk[open]').getByText('Lên xe', { exact: true })
    .waitFor({ timeout: 4500 }).then(() => true, error => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
  await record('09-invite', true);
  if (data.invited) await board(him);
  for (const seconds of [8, 31, 58]) {
    await her.waitForFunction(target => __ctx.uniforms.uTime.value >= target, start + seconds, { timeout: 90000 });
    assert(await her.locator('.noel-ride[open]').isVisible());
    if (data.invited) assert(await him.locator('.noel-ride[open]').isVisible());
    await record('09-ride-' + seconds, true);
  }
  await both(page => page.locator('.noel-ride').waitFor({ state: 'hidden', timeout: 80000 }));
  data.rideSeconds = (await her.evaluate(() => __ctx.uniforms.uTime.value)) - start;
  assert(data.rideSeconds > 73 && data.rideSeconds < 80);
  data.sleigh = await both(page => page.evaluate(() => events7.filter(([key]) => key.startsWith('net:'))));
  await record('10-landed', true);
  await home(her);
  await hud(her, '.wardrobe-trigger');
  if (single) {
    await tap(her, '.wardrobe [data-tab=outfit]');
    await her.locator('.wardrobe-scroll p').waitFor();
    await shot(her, 'outfit');
    await tap(her, '.wardrobe [data-tab=head]');
    await tap(her, '.wardrobe [data-slot=scarf][data-value=berry]');
    await shot(her, 'scarf');
    await tap(her, '.wardrobe [data-tab=dye]');
    await tap(her, '.wardrobe [data-slot=dye][data-value=aqua]');
    await shot(her, 'dye');
  } else await tap(her, '.wardrobe [data-slot=outfit][data-value=star]');
  await tap(her, '.wardrobe [data-tab=wings]');
  await tap(her, '.wardrobe [data-slot=wings][data-value=ice]');
  await her.locator('.wardrobe-apply:enabled').waitFor();
  await her.waitForTimeout(650);
  await record('11-wardrobe');
  await tap(her, '.wardrobe-apply');
  await stars(her, 3);
  await her.locator('.walk-jump[aria-label*="bay lên"]').waitFor();
  const floor = (await position(her))[1];
  await hold(her, '.walk-jump', null, async () => {
    await her.waitForFunction(base => __ctx.player.position.y > base + 3, floor);
    await him.waitForFunction(base => window.other?.position.y > base + 2, floor);
    await record('12-flight', true);
  });
  if (single) {
    await her.waitForFunction(() => __ctx.player.velocity.y < -.1);
    await record('12-glide', true);
  }
  await her.waitForFunction(base => __ctx.player.position.y < base + .1, floor, { timeout: 25000 });
  await record('13-landing');
  data.checks.push('flight');
  await attic(her, data, record);
  await stars(her, 4);
  await home(her);
  await move(her, 'south', 15.6);
  await move(her, 'west', -14.4);
  await move(her, 'north', 12.4);
  const [east, , south] = await position(her);
  const [targetX, , targetZ] = data.market.anchor;
  const sideView = mode === 'r10-journey' ? -.56 : sharedSpawn ? -.84 : 1.04;
  await her.waitForTimeout(850);
  const bearing = Math.atan2(targetX - east, targetZ - south) - sideView;
  if (mode === 'r10-journey') {
    await faceTarget(her, bearing);
  } else {
    const turn = bearing - await cameraYaw(her);
    const drag = Math.atan2(Math.sin(turn), Math.cos(turn)) / .0054;
    for (let step = 0; step < 2; step++) await hold(her, '#scene', [-Math.round(drag / 2), 0], async () => {});
  }
  await her.waitForTimeout(800);
  await record('18-market');
  await memory(her, data, record, 'market', '19-print');
  await home(her);
  await hud(her, '.gs-back');
  await her.locator('.gs-walk').waitFor();
  await her.waitForTimeout(1500);
  await record('20-polaroids');
  await memory(her, data, record, 'tree', '21-polaroid');
  await tap(her, '.gs-walk');
  await walking(her);
  await both(home);
  await both(pair);
  for (const kind of ['hands', 'hug', 'dance']) {
    await tap(her, '.qs-together');
    await tap(her, '.qs-arc [data-action=' + kind + ']');
    await tap(him, '.qs-yes');
    await both(page => page.locator('.qs-stop').waitFor());
    await her.waitForTimeout(1550);
    await record('22-' + kind, true);
    await tap(her, '.qs-stop');
    await both(page => page.locator('.qs-together').waitFor());
    await her.waitForTimeout(600);
  }
  await stars(her, 5);
  await tap(her, '.winter-menu');
  await her.locator('#gs-map[data-next=finale]').waitFor();
  await record('23-map');
  await tap(her, '.gs-route');
  await phase(her, 'finale');
  await stars(her, 6);
  const night = await her.evaluate(() => __ctx.uniforms.uTime.value);
  for (const seconds of [10, 19, 38]) {
    await her.waitForFunction(time => __ctx.uniforms.uTime.value > time, night + seconds, { timeout: 80000 });
    await record('24-finale-' + seconds, true);
  }
  await her.locator('.noel-card:not([inert]) .noel-stay').waitFor({ timeout: 60000 });
  await her.waitForTimeout(1150);
  await record('25-stay');
  await tap(her, '.noel-stay');
  await walking(her);
  await both(pair);
  await record('26-back', true);
  await tap(her, '.winter-menu');
  await her.locator('#gs-map[data-next=complete]').waitFor();
  await record('27-stars');
  await tap(her, '.winter-menu');
  const sample = () => her.evaluate(() => {
    const group = __ctx.scene.getObjectByName('character');
    const actors = ['her', 'him'].map(role => {
      const body = group.getObjectByName(role);
      const center = body.getWorldPosition(body.position.clone());
      center.y += 1;
      center.project(__ctx.camera);
      return { role, visible: body.visible, center: center.toArray() };
    });
    return { group: group.visible, actors, active: __ctx.player.active, position: __ctx.player.position.toArray() };
  });
  data.returned = [await sample()];
  if (sharedSpawn) {
    await both(home);
    await record('27-together', true);
    data.light.stayed = await lighting(her);
  } else if (mode === 'r8-journey') {
    await home(him);
    await move(him, 'north', 4);
    await home(her);
  }
  await her.waitForTimeout(1800);
  await move(her, 'east', 2.3);
  await record('27-moved', true);
  data.returned.push(await sample());
  await home(her);
  await her.waitForTimeout(800);
  await record('27-home');
  data.returned.push(await sample());
  data.events = await both(page => page.evaluate(() => events7));
  data.checks.push('journey 6/6', 'stayed');
  data.wire = [first.wire, second.wire].map(counts => ({ ...counts }));
  if (sharedSpawn) await offline(her, data, url);
  assert(data.wire.every(counts => counts.sent > 0 && counts.received > 0 && counts.closed === 0));
  assert.equal(server.sockets, 2);
  if (!sharedSpawn) await offline(her, data, url);
}

async function faceTarget(page, bearing) {
  for (let pass = 0; pass < 5; pass++) {
    const delta = bearing - await cameraYaw(page);
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
    if (Math.abs(angle) < .08) return;
    const pixels = Math.max(-190, Math.min(190, Math.round(-angle / .0054)));
    await hold(page, '#scene', [pixels, 0], () => page.waitForTimeout(100));
    await page.waitForTimeout(500);
  }
}

async function memory(page, data, record, source, name, video = false) {
  const point = await page.evaluate(({ source, video }) => {
    const { scene, camera, config } = __ctx;
    const group = scene.getObjectByName(source === 'tree' ? 'memories' : source + '-keepsakes');
    const choices = [];
    for (const item of group.children) {
      const index = item.userData.memoryIndex;
      if (!item.visible || !Number.isInteger(index) || (config.memories[index].type === 'video') !== video) continue;
      const center = item.getWorldPosition(item.position.clone());
      const normal = item.getWorldDirection(item.position.clone());
      if (normal.dot(camera.position.clone().sub(center)) <= 0) continue;
      center.project(camera);
      const x = Math.round((1 + center.x) * innerWidth / 2), y = Math.round((1 - center.y) * innerHeight / 2);
      if (Math.abs(center.z) >= 1 || !document.elementFromPoint(x, y)?.matches('canvas, .walk-zone')) continue;
      choices.push({ x, y, index, target: item.name, src: config.memories[index].src });
    }
    return choices.sort((left, right) => right.x - left.x)[0];
  }, { source, video });
  assert(point, source + ': no visible target');
  (data.media ??= []).push(point);
  console.log('tap', point.target, point.x, point.y);
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('.memories-view[open]').waitFor();
  if (video) {
    const sample = () => page.locator('.memories-view[data-projecting] video').evaluate(element => ({
      time: element.currentTime, frames: element.getVideoPlaybackQuality().totalVideoFrames,
      path: new URL(element.currentSrc).pathname, width: element.videoWidth, height: element.videoHeight }));
    await page.waitForFunction(() => document.querySelector('.memories-view video')?.currentTime > .15);
    const before = await sample();
    await page.waitForTimeout(850);
    const after = await sample();
    assert(after.path.endsWith('/' + point.src) && after.time > before.time && after.frames > before.frames);
    point.video = [before, after];
  } else {
    const image = page.locator('.memories-mat img');
    await image.evaluate(element => element.decode());
    assert((await image.getAttribute('src')).endsWith('/' + point.src));
    const back = { tree: 'Trở về cây thông', attic: 'Trở về phòng áp mái', market: 'Trở về chợ' };
    assert.equal(await page.locator('.memories-close').getAttribute('aria-label'), back[source]);
    await page.waitForTimeout(550);
  }
  await record(name);
  await tap(page, '.memories-close');
  await page.locator('.memories-view').waitFor({ state: 'hidden' });
  await page.waitForTimeout(700);
}

async function approach(page) {
  await home(page);
  for (const [direction, goal] of [['east', 6], ['north', -6], ['west', 0], ['north', -16], ['east', 6.35]]) {
    await move(page, direction, goal);
  }
}

async function attic(page, data, record) {
  const door = '.winter-prompt[data-kind=door]';
  const settle = () => page.locator('.village-curtain').waitFor({ state: 'hidden' });
  await approach(page);
  await move(page, 'north', door);
  await record('14-door');
  assert.match(await page.locator(door).innerText(), /áp mái/);
  await tap(page, door);
  await page.waitForFunction(() => __ctx.scene.getObjectByName('attic-keepsakes') != null);
  await settle();
  await record('15-attic');
  await memory(page, data, record, 'attic', '16-photo');
  await memory(page, data, record, 'attic', '16-video', true);
  const exit = await page.evaluate(() => {
    const { scene, camera, player } = __ctx;
    const delta = scene.getObjectByName('exit_door').getWorldPosition(player.position.clone()).sub(player.position);
    const forward = camera.getWorldDirection(player.position.clone()).setY(0).normalize();
    const along = forward.dot(delta), across = forward.x * delta.z - forward.z * delta.x;
    return Math.abs(along) > Math.abs(across) ? (along > 0 ? 'north' : 'south') : (across > 0 ? 'east' : 'west');
  });
  await move(page, exit, door, true);
  await record('17-exit');
  await tap(page, door);
  await page.waitForFunction(() => !__ctx.scene.getObjectByName('interior_06'));
  await settle();
  await walking(page);
}

function lighting(page) {
  return page.evaluate(() => {
    const values = new Set();
    __ctx.scene.traverse(object => {
      const light = object.material?.uniforms?.uDawn;
      if (light) values.add(light.value);
    });
    return { fog: __ctx.scene.fog.color.getHexString(), dawn: [...values],
      at: __ctx.uniforms.uTime.value, eye: __ctx.camera.position.toArray() };
  });
}

async function offline(page, data, url) {
  await page.waitForFunction(async () => !!navigator.serviceWorker.controller &&
    !!await caches.match('gift/config.json') && !!await caches.match('gift/v1.mp4'));
  data.warm = await page.evaluate(async () => {
    const files = await Promise.all((await caches.keys()).map(async key => (await (await caches.open(key)).keys()).length));
    return { files, worker: new URL(navigator.serviceWorker.controller.scriptURL).pathname };
  });
  const context = page.context();
  await page.close();
  await context.setOffline(true);
  const next = await context.newPage();
  const errors = [];
  next.on('pageerror', error => errors.push(error.message));
  const fromCache = [];
  next.on('response', response => {
    const file = new URL(response.url()).pathname;
    if (response.fromServiceWorker() && response.ok()) fromCache.push(file);
  });
  const response = await next.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert(response.fromServiceWorker());
  await next.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  await next.locator('.gs-welcome').waitFor();
  await next.waitForTimeout(850);
  await shot(next, '28-offline');
  const cold = await next.evaluate(async () => {
    const probe = await fetch('/never-cached-v7', { cache: 'no-store' }).then(response => response.status, () => 0);
    return { online: navigator.onLine, memories: __ctx.config.memories.length, probe };
  });
  assert(!cold.online && [0, 503].includes(cold.probe));
  assert.equal(cold.memories, 6);
  assert(fromCache.includes('/gift/config.json'));
  await tap(next, '.gs-start');
  await walking(next);
  await stars(next, 6);
  if (data.light) {
    await home(next);
    await next.waitForTimeout(900);
    data.light.returned = await lighting(next);
    await shot(next, '29-dawn');
    await next.waitForFunction(() => __ctx.uniforms.uTime.value >= 33, undefined, { timeout: 90000 });
    data.light.late = await lighting(next);
    await shot(next, '29-dawn-late');
  }
  const before = await position(next);
  await move(next, 'east', before[0] + 1.75);
  await next.waitForTimeout(500);
  const after = await position(next);
  assert(after[0] > before[0] + 1);
  await shot(next, '29-offline-walk');
  await tap(next, '.winter-menu');
  await next.locator('#gs-map[data-next=complete]').waitFor();
  await shot(next, '30-offline-stars');
  data.offline = { ...cold, before, after, fromCache: new Set(fromCache).size, errors };
  assert.deepEqual(errors, []);
  data.checks.push('offline');
}

const name = process.argv[2];
const single = ['r11-journey', 'r11-market'].includes(name);
const mode = single ? name.replace('r11-', 'r10-') : name;
if (import.meta.main) assert(['r7-journey', 'r7-exit', 'r8-journey', 'r8-focus', 'r9-focus', 'r9-journey', 'r9-market',
  'r10-journey', 'r10-focus', 'r10-market', 'r10-load'].includes(mode), 'Unknown production case');
if (import.meta.main) await production((url, args, stats) => run({
  [name]: (open, data) => visit(open, data, url, stats),
  'r10-load': async (open, data) => {
    const { cold } = await import('./round10.mjs');
    const { page, pid } = await phone(open);
    data.pid = pid;
    data.server = stats;
    await cold(page, url, data, shot);
  },
  'r7-exit': async (open, data) => {
    const link = new URL(url);
    link.searchParams.set('debug', 'perf');
    await recheck(open, data, 667, 375, link.href, true);
    assert.equal(data.rounds.length, 5);
    for (const pass of data.rounds) {
      assert(pass.prints.every(print => print.match) && pass.screen.open);
    }
    data.checks.push('5 visits to projector, 25 taps on prints');
  },
}, { twoBrowsers: !single && !['r7-exit', 'r10-load'].includes(mode), args }));
