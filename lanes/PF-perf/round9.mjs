import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { production } from '../../tests/e2e/production.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [label = 'cold', count = '1'] = process.argv.slice(2);
const output = 'assets-src/PF-perf/r9';
mkdirSync(output, { recursive:true });
const fast = label.includes('fast');
const pictures = label.includes('views');
const profile = { latency:150, downloadThroughput:500000, uploadThroughput:125000, connectionType:'cellular4g' };

function track() {
  performance.setResourceTimingBufferSize(2000);
  const timing = window.pfMarks = {};
  const progress = window.progress = [];
  const mark = key => timing[key] ??= Math.round(performance.now());
  addEventListener('scene-ready', () => mark('ready'));
  document.addEventListener('click', event => {
    if (event.target.closest('.gs-envelope,.gs-start')) mark('tap');
    if (event.target.closest('.gs-walk')) mark('walkTap');
  }, true);
  const active = selector => {
    const element = document.querySelector(selector);
    if (!element || element.closest('[inert]') || !element.getClientRects().length) return false;
    const rect = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  };
  function frame() {
    if (!timing.envelope && active('.gs-envelope:enabled') && active('.gs-start:enabled')) mark('envelope');
    if (!timing.letter && active('.gs-letter:not([inert]) .gs-copy p') &&
        Number(getComputedStyle(document.querySelector('.gs-stock')).opacity) > .5 &&
        document.querySelector('.gs-copy [aria-hidden=true]')?.textContent) mark('letter');
    if (!timing.ready) {
      const bytes = Number(document.querySelector('.gs-meter')?.dataset.bytes);
      if (bytes > 0 && bytes !== progress.at(-1)) progress.push(bytes);
    }
    if (window.__ctx?.player?.active && document.querySelector('.walk-controls')?.getClientRects().length) mark('walk');
    else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

async function sample(page, url, id) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  if (!fast) {
    await cdp.send('Network.emulateNetworkConditions', { offline:false, ...profile });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate:4 });
  }
  const errors = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('response', response => {
    if (response.status() >= 400) errors.push([new URL(response.url()).pathname, response.status()]);
  });
  const shot = name => page.screenshot({ path:output + '/' + id + '-' + name + '.jpg', quality:94 });
  page.setDefaultTimeout(90000);
  await page.addInitScript(track);
  await page.goto(url, { waitUntil:'commit' });
  await page.waitForFunction(() => pfMarks.envelope);
  if (pictures) await shot('envelope');
  await page.locator(Number(id.match(/\d+$/)[0]) % 2 ? '.gs-envelope' : '.gs-start').tap();
  if (pictures) {
    await page.waitForTimeout(450);
    await shot('letter');
  }
  await page.locator('.gs-mobile[open] [data-act=skip]').tap();
  await page.locator('.gs-walk').tap();
  await page.waitForFunction(() => pfMarks.walk);
  const data = await page.evaluate(() => {
    const timing = window.pfMarks;
    const resources = performance.getEntriesByType('resource').map(entry => ({
      path:new URL(entry.name).pathname, start:Math.round(entry.startTime), end:Math.round(entry.responseEnd),
      bytes:entry.transferSize,
    }));
    const bytes = {};
    for (const [name, ms] of Object.entries(timing)) {
      bytes[name] = resources.reduce((sum, entry) => sum + (entry.end <= ms ? entry.bytes : 0), 0);
    }
    const navigation = performance.getEntriesByType('navigation')[0];
    return { timing, bytes, html:navigation.transferSize, ttfb:Math.round(navigation.responseStart - navigation.requestStart),
      pack:!!document.querySelector('#plaza-pack'), tier:__ctx.quality.tier, memories:__ctx.config.memories.length,
      calls:__ctx.renderer.info.render.calls, triangles:__ctx.renderer.info.render.triangles,
      progress:window.progress,
      story:performance.getEntriesByType('mark').filter(mark => mark.name.startsWith('story:'))
        .map(mark => [mark.name, Math.round(mark.startTime)]), resources };
  });
  if (pictures) {
    await shot('walk');
    await page.waitForFunction(() => {
      const scene = __ctx.scene;
      const actors = scene.getObjectByName('character');
      return ['her', 'him'].every(role => actors?.getObjectByName(role)?.getObjectByName('Face')) &&
        scene.getObjectByName('house_01/glb') && scene.getObjectByName('memory-0');
    });
    await page.waitForTimeout(1200);
    data.detail = await page.evaluate(() => ({ ms:Math.round(performance.now()), colliders:__ctx.world.colliders.length,
      prints:__ctx.interactive.filter(mesh => /^memory-/.test(mesh.name)).length,
      calls:__ctx.renderer.info.render.calls, triangles:__ctx.renderer.info.render.triangles }));
    await shot('detail');
  }
  const { timing, bytes, tier, pack, ttfb } = data;
  console.log(id, JSON.stringify({ timing, bytes, tier, pack, ttfb, errors }));
  writeFileSync(output + '/' + id + '.json', JSON.stringify({ ...data, errors }, null, 2) + '\n');
  assert.deepEqual(errors, []);
  if (!label.startsWith('base')) {
    assert(data.progress.length > 1 && data.progress.every((value, index, all) => !index || value > all[index - 1]));
    assert.equal(data.story.filter(([mark]) => mark === 'story:dock').length, 1);
    if (timing.tap + 500 < timing.ready) assert(timing.letter >= timing.tap && timing.letter < timing.ready);
    if (!fast && !pictures) {
      assert(pack && timing.envelope < 3000 && timing.letter < 3000);
      assert(!data.resources.some(entry => entry.start < timing.ready && /^\/models\/village\//.test(entry.path)));
    }
  }
}

await production(async (url, args) => {
  const browser = await chromium.launch({ executablePath:process.env.QA_CHROME, args });
  console.log(browser.version(), fast ? 'unthrottled' : profile);
  try {
    for (let index = 1; index <= Number(count); ++index) {
      const size = { width:667, height:375 };
      const context = await browser.newContext({ viewport:size, screen:size, hasTouch:true,
        isMobile:true, deviceScaleFactor:2, locale:'vi-VN' });
      const page = await context.newPage();
      try { await sample(page, url, label + index); }
      catch (error) {
        console.error(await page.evaluate(() => ({ timing:window.pfMarks, phase:document.querySelector('.gift-story')?.dataset.phase,
          busy:document.querySelector('.gs-intro')?.getAttribute('aria-busy'), url:location.pathname })));
        await page.screenshot({ path:output + '/' + label + index + '-failure.jpg' });
        throw error;
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
