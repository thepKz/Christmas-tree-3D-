import assert from 'node:assert/strict';

async function pinch(page) {
  const session = await page.context().newCDPSession(page);
  const send = (type, gap) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: gap ? [0, 1].map(id => ({ id, x: 360 + id * gap, y: 175 })) : [],
  });
  try {
    await send('touchStart', 65);
    await send('touchMove', 123);
    await send('touchEnd');
  } finally { await session.detach(); }
}

export async function portraits({ her, both, reset, probe, hold, data }) {
  await reset();
  const pan = async pixels => {
    await both(page => hold(page, '#scene', [page === her ? pixels : -pixels, 0], () => page.waitForTimeout(90)));
    await her.waitForTimeout(520);
  };
  const lens = page => page.evaluate(() => {
    const { player, camera, renderer } = __ctx;
    const gl = renderer.getContext();
    return { role: player.character, fov: +camera.fov.toFixed(2), buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
  });
  await probe('play', async snap => {
    await snap();
    for (let index = 0; index < 3; index++) await pan(194);
    await snap();
    data.play = await both(lens);
  });
  await probe('close', async snap => {
    await both(pinch);
    await both(page => page.waitForFunction(() => __ctx.camera.fov < 44));
    await snap(1600);
    data.close = await both(lens);
    for (const pixels of [-97, -97, -97, 291, 97, 97, 97]) {
      await pan(pixels);
      await snap();
    }
  });
  data.checks.push('play and pinch portraits');
}


export async function baubles({ her, him, both, home, move, hold, cameraYaw, data, shot }) {
  const prompt = page => page.locator('.winter-prompt[data-kind=market]');
  const near = page => page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
  const state = page => page.evaluate(() => {
    const mesh = __ctx.scene.getObjectByName('market/baubles');
    const { mounts, won } = mesh.material.uniforms;
    const guide = document.querySelector('.market-guide');
    const button = document.querySelector('.winter-prompt[data-kind=market]');
    return {
      role: __ctx.player.character, peer: window.other?.character,
      net: document.querySelector('.net-dot').dataset.state,
      pos: __ctx.player.position.toArray().map(value => +value.toFixed(2)),
      guide: guide.hidden ? null : guide.textContent.trim(), action: button?.innerText,
      mounts: mounts.value.map(anchor => anchor.w), won: won.value,
      gifts: marketRewards,
      stars: document.querySelectorAll('#gs-map g.lit').length,
    };
  });
  data.game = [];
  const record = async label => {
    await her.waitForTimeout(400);
    const phones = await both(state);
    console.log(label, JSON.stringify(phones));
    data.game.push({ label, phones });
    await both(page => shot(page, label + (page === him ? '-him' : '')));
    assert(phones.every(phone => phone.net === 'connected'));
  };
  const pick = async (page, index, route) => {
    for (const [direction, target] of route) await move(page, direction, target);
    const button = prompt(page).filter({ hasText: 'Nhặt châu' });
    await button.waitFor();
    await record('pick-' + index);
    await button.tap();
    await button.waitFor({ state: 'hidden' });
    await record('basket-' + index);
  };
  const market = async page => {
    await home(page);
    await move(page, 'south', 15.6);
    await move(page, 'west', page === her ? -12.35 : -13.65);
    await move(page, 'north', 14.9);
    await page.waitForTimeout(850);
    const bearing = await page.evaluate(() => {
      const tree = __ctx.scene.getObjectByName('market/baubles').position;
      const feet = __ctx.player.position;
      return Math.atan2(tree.x - feet.x, tree.z - feet.z);
    });
    const delta = bearing + (page === her ? .48 : -.48) - await cameraYaw(page);
    const pixels = Math.round(-Math.atan2(Math.sin(delta), Math.cos(delta)) / .0054 / 2);
    for (let pass = 0; pass < 2; pass++) await hold(page, '#scene', [pixels, 0], () => page.waitForTimeout(100));
    await page.waitForTimeout(600);
  };
  const rejoin = async (page, hung) => {
    const replay = page.waitForEvent('websocket');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
    await replay;
    await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
    await near(page);
    await shot(page, 'reload-' + hung);
    await page.locator('.gs-start:enabled').tap();
    await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
    await both(peer => peer.waitForFunction(() => window.other?.opacity === 1 && other.character !== __ctx.player.character));
    await record('rejoin-' + hung);
  };
  await both(home);
  await pick(her, 0, [['south', 8.8], ['east', 2.65]]);
  await pick(him, 1, [['east', 5.8], ['north', -1.7], ['east', 9]]);
  await pick(him, 2, [['north', -5.8], ['west', 1.75], ['north', -9.25]]);
  await pick(him, 3, [['west', -5.35], ['south', -7.25]]);
  await pick(her, 4, [['west', -4.9]]);
  await market(him);
  await market(her);
  for (let hung = 0; hung < 5; hung++) {
    await both(page => prompt(page).filter({ hasText: 'Treo châu ' + hung + '/5' }).waitFor());
    await record('mount-' + hung);
    await prompt(hung % 2 ? her : him).tap();
    if (hung === 1) {
      await both(page => prompt(page).filter({ hasText: 'Treo châu 2/5' }).waitFor());
      await record('before-reload');
      await rejoin(him, 2);
      await market(him);
    }
  }
  await both(page => page.locator('.market-guide.won').waitFor());
  await record('won');
  await both(page => page.locator('.market-guide.won').waitFor({ state: 'hidden' }));
  await record('settled');
  await rejoin(her, 5);
  await her.locator('.qs-together').tap();
  await her.locator('.qs-arc [data-action=more]').tap();
  await her.locator('.qs-menu [data-action=gift]').tap();
  await him.locator('.qs-yes').tap();
  await both(page => page.waitForFunction(() => document.querySelector('.qs-stop') &&
    __ctx.scene.getObjectByName('Ánh trăng đêm Noel')?.visible));
  await record('shared-gift');
  data.checks.push('shared baubles, two rejoins and gift exchange');
}


export async function cold(page, url, data, shot) {
  const cdp = await page.context().newCDPSession(page);
  data.profile = { latency: 150, downloadThroughput: 500000, uploadThroughput: 125000, connectionType: 'cellular4g' };
  data.cpu = 4;
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...data.profile });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: data.cpu });
  await page.addInitScript(() => {
    const marks = window.coldMarks = {};
    const now = () => Math.round(performance.now());
    document.addEventListener('click', event => {
      if (event.target.closest('.gs-envelope')) marks.open = now();
      if (event.target.closest('.gs-walk')) marks.walkTap = now();
    }, true);
    function frame() {
      const envelope = document.querySelector('.gs-envelope:enabled');
      if (!marks.envelope && envelope?.getClientRects().length && !envelope.closest('[inert]')) marks.envelope = now();
      if (window.__ctx?.player?.active && document.querySelector('.walk-controls')?.getClientRects().length) {
        marks.walk = now();
      } else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  page.setDefaultTimeout(90000);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => coldMarks.envelope);
  await shot(page, 'cold-envelope');
  await page.locator('.gs-envelope').tap();
  await page.locator('.gs-mobile[open] [data-act=skip]').tap();
  await page.locator('.gs-walk').tap();
  await page.waitForFunction(() => coldMarks.walk);
  data.timing = await page.evaluate(() => ({ ...coldMarks, ready: qaReady,
    tier: __ctx.quality.tier, width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    touch: navigator.maxTouchPoints, secure: isSecureContext, memories: __ctx.config.memories.length,
    requests: performance.getEntriesByType('resource').length,
    transferred: performance.getEntriesByType('resource').reduce((sum, resource) => sum + resource.transferSize, 0),
    story: performance.getEntriesByType('mark').filter(mark => mark.name.startsWith('story:'))
      .map(mark => [mark.name, Math.round(mark.startTime)]),
  }));
  await shot(page, 'cold-walk');
  console.log('cold (ms)', data.timing);
  data.checks.push('cold envelope and walk');
}
