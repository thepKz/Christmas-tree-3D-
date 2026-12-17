import assert from 'node:assert/strict';
import { run, ready, dev, enter, perf, phase, shot, startWalk } from './harness.mjs';

async function passcode(open, data) {
  const page = await open(667, 375);
  const field = page.locator('.gs-lock input');
  const example = '2612';
  await page.route('**/gift/config.json', async route => {
    const response = await route.fetch();
    const json = await response.json();
    json.passcode = example;
    json.memories[0].src = 'keepsake.webp';
    await route.fulfill({ response, json });
  });
  await page.route('**/gift/keepsake.webp', route => route.fulfill({ path: 'lanes/V-qa/shots/keepsake.webp' }));
  data.load = await ready(page, dev + '&tier=0');
  assert.equal(await field.getAttribute('inputmode'), 'numeric');
  data.errors = [];
  for (const value of ['', '0001']) {
    await field.fill(value);
    await page.locator('.gs-start').tap();
    await phase(page, 'intro');
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    data.errors.push(await page.locator('#gs-error').innerText());
  }
  await shot(page, 'passcode-error');
  await field.fill(example);
  await enter(page, { mobile: true });
  data.checks.push('empty, wrong, correct');
  data.explore = await perf(page);
  await page.locator('.memories-enter').focus();
  await page.keyboard.press('Enter');
  const photo = page.locator('.memories-view[open] img[src$="keepsake.webp"]');
  await photo.waitFor();
  await photo.evaluate(image => image.decode());
  assert.equal(await photo.evaluate(image => image.naturalHeight), 1024);
  await page.waitForTimeout(600);
  await shot(page, 'passcode-fixture');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.gs-explore').inert);
  await startWalk(page);
  data.village = await perf(page);
  await page.locator('[data-role="letter"]').tap();
  await phase(page, 'letter');
  await page.locator('.gs-close').tap();
  await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
  data.checks.push('portrait texture, keyboard gallery, walk letter return');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready(page, null);
  await phase(page, 'intro');
  assert.equal(await field.inputValue(), '');
  assert(await field.isVisible());
  data.checks.push('reload while walking: locked');
}

async function lifecycle(open, data) {
  const page = await open(844, 390);
  const started = Date.now();
  page.on('console', message => {
    if (message.text().includes('[gltf] timeout /models/village/houses.glb')) data.warningMs = Date.now() - started;
  });
  data.load = await ready(page);
  await enter(page, { mobile: true });
  await page.waitForFunction(() => performance.now() > 13000, null, { timeout: 14000 });
  const scene = () => page.evaluate(() => {
    const houses = __ctx.scene.getObjectByName('village').children.filter(mesh => mesh.name.startsWith('house'));
    const downloads = performance.getEntriesByType('resource').filter(entry => entry.name.endsWith('/houses.glb'));
    return { ms: Math.round(performance.now()),
      batches: Object.fromEntries(houses.map(mesh => [mesh.name, mesh.count])),
      downloads: downloads.map(({ responseEnd, responseStatus, decodedBodySize }) => ({ responseEnd, responseStatus, decodedBodySize })) };
  });
  data.far = await scene();
  await shot(page, 'detail-far');
  await startWalk(page);
  data.near = await scene();
  await shot(page, 'detail-near');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#mobile-rotate').waitFor();
  await shot(page, 'rotate-walk');
  await page.setViewportSize({ width: 915, height: 412 });
  await page.locator('.gs-mobile[open]').waitFor({ state: 'detached' });
  await page.waitForFunction(() => __ctx.player?.active && Math.abs(__ctx.camera.aspect - 915 / 412) < .001);
  data.checks.push('rotate mid-walk');
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const foreground = await page.context().newPage();
  await foreground.bringToFront();
  await page.waitForTimeout(500);
  data.hiddenByTab = await page.evaluate(() => document.hidden);
  if (!data.hiddenByTab) await session.send('Page.setWebLifecycleState', { state: 'frozen' });
  await page.waitForTimeout(1850);
  if (!data.hiddenByTab) await session.send('Page.setWebLifecycleState', { state: 'active' });
  await page.bringToFront();
  await foreground.close();
  await page.waitForTimeout(650);
  data.visibility = await page.evaluate(() => qaEvents.filter(event => typeof event === 'string'));
  data.checks.push(data.hiddenByTab ? 'tab background' : 'CDP freeze/resume');
  const stats = () => page.evaluate(() => ({ time: __ctx.uniforms.uTime.value, calls: __ctx.renderer.info.render.calls,
    lost: __ctx.renderer.getContext().isContextLost(), active: !!__ctx.player?.active }));
  data.before = await stats();
  await shot(page, 'before-loss');
  await page.evaluate(() => {
    const gl = __ctx.renderer.getContext();
    const extension = gl.getExtension('WEBGL_lose_context');
    gl.canvas.addEventListener('webglcontextlost', () => {
      qaEvents.push('lost');
      setTimeout(() => extension.restoreContext(), 750);
    }, { once: true });
    gl.canvas.addEventListener('webglcontextrestored', () => qaEvents.push('restored'), { once: true });
    extension.loseContext();
  });
  await page.waitForFunction(() => qaEvents.includes('restored'), null, { timeout: 20000 });
  await page.waitForTimeout(4000);
  await shot(page, 'after-loss');
  data.after = await stats();
  assert(data.after.active && !data.after.lost && data.after.time > data.before.time && data.after.calls > 0);
  await page.locator('.walk-jump').tap();
  await page.waitForFunction(() => qaEvents.some(event => event[1]?.name === 'jump'));
  data.checks.push('GL loss, restore, jump');
}

async function desktop(open, data) {
  const page = await open(1366, 768, false);
  data.load = await ready(page);
  await page.locator('.gs-start').click();
  await phase(page, 'explore');
  await page.keyboard.press('e');
  await page.waitForFunction(() => __ctx.player?.active);
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.waitForFunction(() => __ctx.camera.aspect === 1.6);
  const position = () => page.evaluate(() => __ctx.player.position.toArray());
  data.start = await position();
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  await page.waitForTimeout(630);
  await page.keyboard.up('d');
  await page.keyboard.up('Shift');
  data.end = await position();
  assert.notDeepEqual(data.start, data.end);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => qaEvents.some(event => event[1]?.name === 'jump'));
  await page.keyboard.press('Escape');
  await page.locator('.gs-read').click();
  await phase(page, 'letter');
  await page.keyboard.press('Escape');
  await phase(page, 'explore');
  data.checks.push('mouse, E, resize, Shift+D, Space, Escape, letter close');
}

await run({ passcode, lifecycle, desktop });
