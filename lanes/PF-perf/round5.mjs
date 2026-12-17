import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , label, ...rates] = process.argv;
assert.match(label, /^[\w-]+$/);
const output = 'assets-src/PF-perf/' + label;
mkdirSync(output, { recursive: true });
const viewport = { width: 667, height: 375 };
const port = 5287;
const server = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });

async function measure(browser, rate) {
  assert([1, 4, 6].includes(rate));
  const context = await browser.newContext({ viewport, screen: viewport, hasTouch: true,
    isMobile: true, deviceScaleFactor: 2, locale: 'vi-VN', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const data = { rate, chromium: browser.version(), errors: [], spots: {} };
  const prefix = output + '/' + rate + 'x';
  const shot = name => page.screenshot({ path: prefix + '-' + name + '.jpg', quality: 95, timeout: 60000 });
  const save = () => writeFileSync(prefix + '.json', JSON.stringify(data, null, 2) + '\n');
  page.on('pageerror', error => data.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /\[boot\]|\[gltf\]/.test(message.text())) data.errors.push(message.text().slice(0, 200));
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    const load = window.pfLoad = { modules: [] };
    addEventListener('boot-progress', ({ detail }) => {
      load.modules.push(Math.round(detail.ms));
      load.tier ??= __ctx.quality.tier;
    });
    addEventListener('scene-ready', () => {
      load.ready = performance.now();
      requestAnimationFrame(() => {
        const button = document.querySelector('.gs-envelope');
        if (!button.disabled && button.getClientRects().length) load.envelope = performance.now();
      });
      __ctx.on('mode:change', ({ mode }) => {
        if (mode === 'walk') requestAnimationFrame(() => { load.walk ??= performance.now(); });
      });
      __ctx.on('finale:heart', () => { window.pfFinale = __ctx.uniforms.uTime.value; });
    });
  });
  const tap = selector => page.locator(selector).tap();
  const move = (east, south) => page.evaluate(([east, south]) => {
    __ctx.player.position.set(east, __ctx.world.groundHeight(east, south), south);
  }, [east, south]);
  async function record(name) {
    const [message, pose] = await Promise.all([
      page.waitForEvent('console', { predicate: item => item.text().startsWith('[perf]'), timeout: 90000 }),
      page.evaluate(async name => {
        const { renderer, player, camera, uniforms } = __ctx;
        const stats = renderer.info.render;
        const start = uniforms.uTime.value;
        const snapshot = () => ({ seconds: +(uniforms.uTime.value - (window.pfFinale ?? start)).toFixed(2),
          camera: camera.position.toArray(), feet: player?.position.toArray(), walking: !!player?.active });
        const from = snapshot();
        let last = stats.frame, frames = 0, calls = 0, triangles = 0;
        while (frames < 221) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (last === stats.frame) continue;
          last = stats.frame;
          frames++;
          calls = Math.max(calls, stats.calls);
          triangles = Math.max(triangles, stats.triangles);
        }
        const toggle = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', ctrlKey: true, shiftKey: true }));
        toggle();
        document.querySelector('[data-j]').click();
        toggle();
        return { from, to: snapshot(), peak: { calls, triangles }, riding: !!document.querySelector('.noel-ride[open]') };
      }, name),
    ]);
    const report = await message.args()[1].jsonValue();
    data.spots[name] = { ...pose, report };
    console.log(rate, name, report.tier, report.p50, report.p95, report.cpu.totalMs, report.cpu.renderMs, pose.peak);
    save();
    await shot(name);
    assert.equal(report.cpu.count, 220);
    assert.equal(Object.keys(report.cpu.updateMs).length, 19);
    assert.equal(pose.to.walking, name !== 'finale');
    assert.equal(pose.riding, name === 'sleigh');
    if (!['sleigh', 'finale'].includes(name)) {
      assert(Math.hypot(...pose.from.camera.map((value, index) => value - pose.to.camera[index])) < .15, name + ' camera drift');
    }
    if (name === 'sleigh') assert(pose.from.camera[1] > 4 && pose.to.camera[1] > 4);
    if (name === 'finale') assert(pose.to.seconds < 54);
  }
  try {
    const tier = process.env.PF_TIER;
    if (tier) assert.match(tier, /^[012]$/);
    await page.goto('http://127.0.0.1:' + port + '/?debug=perf' + (tier ? '&tier=' + tier : ''), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.pfLoad.envelope, null, { timeout: 90000 });
    await page.keyboard.press('Control+Shift+d');
    await page.locator('[data-j]').waitFor({ state: 'detached' });
    await shot('envelope');
    await tap('.gs-envelope');
    await tap('.gs-mobile[open] [data-act="skip"]');
    await tap('.gs-walk');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => pfLoad.walk && __ctx.player.active && __ctx.scene.getObjectByName('santa')?.children.length);
    data.load = await page.evaluate(() => {
      const seal = performance.getEntriesByName('story:seal')[0].startTime;
      const gl = __ctx.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { ...pfLoad, seal, sealToWalk: Math.round(pfLoad.walk - seal), mobile: __ctx.quality.isMobile,
        cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory, width: innerWidth, height: innerHeight,
        gpu: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER), dpr: devicePixelRatio };
    });
    console.log(rate, 'boot', data.load);
    assert(data.load.mobile && data.load.width === 667 && data.load.height === 375);
    assert.equal(data.load.modules.length, 19);
    for (const [name, east, south] of [['tree', 0, 7], ['church', 0, -21], ['market', -16.3, 18.5], ['rink', 30, -6]]) {
      await move(east, south);
      await page.waitForTimeout(1000);
      await record(name);
    }
    await move(6.2, -18);
    await page.getByRole('button', { name: 'Vào phòng áp mái' }).tap();
    await page.waitForFunction(() => !!__ctx.scene.getObjectByName('interior_06')?.getObjectByName('attic-cinema'));
    const curtain = () => page.locator('.village-curtain').waitFor({ state: 'hidden' });
    await curtain();
    await record('attic');
    await page.keyboard.up('ShiftLeft');
    await page.evaluate(() => {
      const { scene, player } = __ctx;
      scene.getObjectByName('interior_06').getObjectByName('exit_door').getWorldPosition(player.position);
    });
    await page.getByRole('button', { name: 'Ra quảng trường' }).tap();
    await curtain();
    await move(-3.8, 4.5);
    await tap('.winter-prompt[data-kind=santa]');
    for (const text of ['Tiếp', 'Tiếp', 'Nhận quà', 'Lên xe']) await page.locator('.noel-next', { hasText: text }).tap();
    await page.locator('.noel-ride[open]').waitFor();
    await page.waitForFunction(() => __ctx.camera.position.y > 8);
    await record('sleigh');
    await tap('.noel-ride button');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !__ctx.player?.active);
    for (const selector of ['.gs-read', '.gs-skip', '.gs-wish']) await tap(selector);
    await page.waitForFunction(() => __ctx.uniforms.uTime.value - window.pfFinale >= 10);
    await record('finale');
    assert.deepEqual(data.errors, []);
    data.complete = true;
  } catch (error) {
    await shot('error').catch(() => {});
    console.error(data.errors, error);
    process.exitCode = 1;
  } finally {
    save();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await context.close();
  }
}

try {
  for (const rate of rates.length ? rates : [4, 6]) {
    const browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
    try { await measure(browser, Number(rate)); }
    finally { await browser.close(); }
  }
} finally { await server.close(); }
