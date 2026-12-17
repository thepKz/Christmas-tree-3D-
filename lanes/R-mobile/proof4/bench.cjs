const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium, devices } = require('playwright');

const root = path.resolve(process.argv[2] || 'dist');
const origin = 'http://127.0.0.1:47931';
const out = path.resolve('assets-src/R-mobile/round4', path.basename(root));
fs.mkdirSync(out, { recursive: true });

async function measure(browser, rate) {
  const page = await browser.newPage({ ...devices['Pixel 8 landscape'], viewport: { width: 915, height: 412 },
    locale: 'vi-VN', serviceWorkers: 'block' });
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    const text = message.text();
    if (text.startsWith('[mobile:tier]')) console.log(rate, text);
    if (/GL_INVALID|INVALID_OPERATION|Shader Error|\[boot\] module/.test(text)) errors.push(text);
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'fonts.googleapis.com') return route.fulfill({ contentType: 'text/css', body: '' });
    if (url.origin !== origin) return route.abort();
    const file = path.join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({ path: file });
  });
  await page.goto(origin + '/?debug=perf', { waitUntil: 'domcontentloaded' });
  await page.locator('html[data-ready]').waitFor({ timeout: 60000 });
  const start = await page.evaluate(() => {
    const { renderer, bus, quality } = window.__ctx;
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    document.querySelector('[data-j]').parentElement.style.pointerEvents = 'none';
    window.trace = [];
    bus.addEventListener('mode:change', event => {
      if (event.detail.mode !== 'walk') return;
      const entered = performance.now();
      function sample(timestamp) {
        const elapsed = Math.round(performance.now() - entered);
        trace.push([elapsed, quality.tier, renderer.info.render.frame, Math.round(timestamp),
          renderer.info.programs.length, renderer.info.memory.geometries]);
        if (elapsed < 23000) requestAnimationFrame(sample);
      }
      sample(entered);
    });
    return { ...quality, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory,
      dpr: devicePixelRatio, gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) };
  });
  console.log(rate, 'initial', start);
  assert.ok(start.isMobile && start.tier > 0);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.waitForTimeout(11000);
  await page.tap('.gs-start');
  if (await page.locator('.gs-advance:visible').count()) await page.tap('.gs-advance');
  await page.tap('.gs-mobile[open] [data-act=skip]');
  await page.tap('.gs-walk');
  await page.locator('html[data-walking]').waitFor();
  await page.waitForFunction(() => trace.at(-1)?.[0] >= 23000, null, { timeout: 45000 });
  const { trace, ...end } = await page.evaluate(() => {
    const { renderer, player, quality } = window.__ctx;
    return { trace: window.trace, active: player.active, tier: quality.tier, scale: quality.scale, ratio: renderer.getPixelRatio(),
      hud: document.querySelector('[data-t]').textContent, ...renderer.info.render };
  });
  const steps = trace.filter((row, index) => row[1] !== trace[index - 1]?.[1]);
  const gaps = trace.slice(1).map(([ms], index) => ms - trace[index][0]);
  const peaks = gaps.map((gap, index) => [gap, trace[index + 1][0]]).sort((first, second) => second[0] - first[0]).slice(0, 8);
  console.log(rate, { steps, peaks, end, errors: errors.length, firstError: errors[0] });
  const file = path.join(out, `cpu-${rate}x`);
  fs.writeFileSync(file + '.json', JSON.stringify({ start, rate, steps, end, errors, trace }));
  await page.screenshot({ path: file + '.jpg', quality: 92 });
  await page.close();
  assert.ok(end.active);
  assert.equal(end.ratio, Math.min(start.dpr, [1.25, 1.6, 2][end.tier]) * end.scale);
  assert.equal(steps[0][1], start.tier);
  if (rate === 1) assert.equal(steps.length, 1);
  else {
    assert.equal(end.tier, 0);
    assert.deepEqual(steps.map(row => row[1]), [1, 0]);
    assert.ok(steps[1][0] >= 8000 && steps.at(-1)[0] <= 20000);
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, channel: 'chromium',
    headless: true, args: ['--enable-gpu', '--use-angle=d3d11'] });
  console.log(browser.version(), root);
  try {
    for (const rate of process.argv[3] ? [Number(process.argv[3])] : [1, 6]) {
      try { await measure(browser, rate); }
      catch (error) { console.error(rate, error); process.exitCode = 1; }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
