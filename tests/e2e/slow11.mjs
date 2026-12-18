import assert from 'node:assert/strict';
import { run, shot } from './harness.mjs';
import { production } from './production.mjs';

assert.equal(process.argv[2], 'r11-slow');
await production((url, args, stats) => run({
  'r11-slow': async (open, data) => {
    const page = await open(844, 390);
    page.setDefaultTimeout(180000);
    const cdp = await page.context().newCDPSession(page);
    data.server = stats;
    data.avatars = [];
    page.on('requestfinished', request => {
      const path = new URL(request.url()).pathname;
      if (path.endsWith('.vrm')) data.avatars.push({ path, end: Math.round(request.timing().responseEnd) });
    });
    data.profile = { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 50000, connectionType: 'cellular3g' };
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', data.profile);
    await page.addInitScript(() => {
      window.steps = [];
      addEventListener('boot-progress', ({ detail }) => steps.push([Math.round(performance.now()), detail.done, detail.total]));
    });
    data.states = {};
    const sample = async name => {
      const state = await page.evaluate(() => ({ ms: Math.round(performance.now()), ready: window.qaReady,
        phase: document.querySelector('.gift-story')?.dataset.phase,
        preview: !!document.querySelector('[data-lighting]'), modules: steps.at(-1),
        memories: window.__ctx?.config.memories.length, active: !!window.__ctx?.player?.active,
        vrm: !!window.__ctx?.scene.getObjectByName('J_Bip_C_Head'),
        bytes: performance.getEntriesByType('resource').reduce((total, entry) => total + entry.transferSize, 0) }));
      data.states[name] = state;
      console.log(name, state);
      await shot(page, 'slow-' + name);
    };
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForTimeout(5000);
    await sample('postcard');
    await page.locator('.gs-envelope:enabled').waitFor();
    await sample('envelope');
    await page.locator('.gs-envelope').tap();
    await page.waitForTimeout(1300);
    await sample('open');
    await page.locator('html[data-ready="1"]').waitFor();
    await sample('ready');
    data.steps = await page.evaluate(() => steps);
    await page.locator('.gs-mobile[open] [data-act=skip]').tap({ timeout: 25000 });
    await page.locator('.gs-walk').tap({ timeout: 15000 });
    await page.waitForFunction(() => __ctx.player?.active, null, { timeout: 15000 });
    await page.waitForTimeout(3500);
    await sample('village');
    await page.waitForFunction(() => performance.now() > qaReady + 96000);
    await sample('late');
    const start = await page.evaluate(() => __ctx.player.position.toArray());
    const distance = ([x, , z]) => Math.hypot(__ctx.player.position.x - x, __ctx.player.position.z - z);
    await page.keyboard.down('d');
    try { await page.waitForFunction(([x, , z]) => Math.hypot(__ctx.player.position.x - x, __ctx.player.position.z - z) > 1,
      start, { timeout: 8000 }); }
    finally { await page.keyboard.up('d'); }
    await sample('moved');
    data.walked = await page.evaluate(distance, start);
    data.checks.push('cold 3G, no unthrottle');
    assert.equal(data.states.village.memories, 6);
  },
}, { args }));
