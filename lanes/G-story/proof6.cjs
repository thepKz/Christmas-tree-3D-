const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const dir = path.resolve(__dirname, 'proof6');
const dist = path.resolve('dist');
const types = { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.json':'application/json',
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.glb':'model/gltf-binary', '.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => {
  const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1));
  const file = path.resolve(dist, relative || 'index.html');
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length':fs.statSync(file).size });
  fs.createReadStream(file).pipe(res);
});
const log = (label, data) => console.log(label, JSON.stringify(data));
async function run(browser) {
  fs.mkdirSync(dir, {recursive:true});
  const context = await browser.newContext({ viewport:{width:667,height:375}, deviceScaleFactor:2, hasTouch:true, isMobile:true, locale:'vi-VN' });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  let served = 0;
  page.on('pageerror', error => console.error('pageerror', error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /skipped|[Ff]ailed|unavailable/.test(message.text())) log(message.type(), [message.text().slice(0,125), message.location().url?.split('/').at(-1)]);
  });
  page.on('response', response => { if (response.fromServiceWorker() && response.ok()) served++; });
  page.on('requestfailed', req => console.log('failed',req.method(),req.url().split('/').at(-1)));
  await page.addInitScript(() => {
    window.stats = {};
    window.addEventListener('scene-ready', () => { stats.ready = performance.now(); });
    window.addEventListener('pointerdown', event => {
      if (event.target.closest('.gs-start,.gs-reread,.gs-walk')) stats.tap = performance.now();
    }, true);
    window.addEventListener('DOMContentLoaded', () => {
      new MutationObserver(() => {
        if (!stats.tap) return;
        const story = document.querySelector('.gift-story');
        const phase = story.dataset.phase;
        if (!stats.dock && phase === 'explore') stats.dock = performance.now() - stats.tap;
        if (phase === 'letter') stats.letter = performance.now() - stats.tap;
        if (story.hasAttribute('data-walk')) {
          stats.walk = performance.now() - stats.tap;
          requestAnimationFrame(() => requestAnimationFrame(() => stats.frame = performance.now() - stats.tap));
        }
      }).observe(document.querySelector('.gift-story'), {attributeFilter:['data-phase','data-walk']});
    });
  });
  const tap = selector => page.locator(selector).tap();
  const wait = ms => page.waitForTimeout(ms);
  const shot = async name => {
    await page.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:92,timeout:18000});
    console.log('shot', name);
  };
  const report = async name => log(name, await page.evaluate(() => ({
    marks:stats, character:__ctx.player?.character, pos:__ctx.player?.position.toArray(),
    press:document.querySelector('.walk-switch [aria-pressed=true]')?.dataset.role,
    muted:document.querySelector('.gs-sound').getAttribute('aria-pressed'),
    dialog:document.querySelector('dialog[open]')?.className, tier:__ctx.quality.tier,
    bytes:document.querySelector('.gs-meter').dataset.bytes,
    tags:[...document.querySelectorAll('.gs-nameplate')].map(item => [item.textContent, item.hidden, item.style.transform, item.style.opacity]),
    size:[innerWidth,innerHeight],controlled:!!navigator.serviceWorker.controller,
  })));
  const url = 'http://localhost:' + server.address().port + '/?debug=story&tier=1';
  const open = async name => {
    served = 0;
    const response = await (name === 'first' ? page.goto(url,{waitUntil:'domcontentloaded', timeout:90000}) : page.reload({waitUntil:'domcontentloaded',timeout:90000}));
    if (name === 'first') {
      await page.waitForFunction(() => Number(document.querySelector('.gs-meter')?.getAttribute('aria-valuenow')) >= 4);
      log('loading',await page.locator('.gs-meter').innerText());
      await shot('loading');
    }
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout:120000 });
    await page.evaluate(() => document.fonts.ready);
    await wait(550);
    log('responses', {sw:response.fromServiceWorker(), served});
    await report(name);
    await shot(name);
    if (name === 'offline') assert.ok(response.fromServiceWorker());
  };
  const walk = async name => {
    await tap('.gs-start');
    if (name === 'first') {
      await page.locator('[data-phase=explore]').waitFor();
      await report('dock');
      const skip = page.locator('.gs-mobile[open] [data-act=skip]');
      if (await skip.isVisible()) await skip.tap();
      await wait(500);
      await shot('dock');
      await tap('.gs-walk');
    }
    await page.waitForFunction(() => window.__ctx.player?.active && stats.frame);
    await wait(600);
    await report('walk-'+name);
    await shot('walk-'+name);
    assert.equal(await page.locator('dialog[open]').count(),0);
  };
  try {
    await open('first');
    await walk('first');
    await tap('.wardrobe-trigger');
    await wait(750);
    await shot('wardrobe');
    assert.equal(await page.locator('#wardrobe-title').textContent(), 'Tủ đồ của Công Túa');
    await tap('[data-slot=outfit][data-value=snow]');
    await tap('.wardrobe-apply');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('giang-sinh:wardrobe:1:her')).outfit), 'snow');
    await tap('.walk-switch [data-role=him]');
    await tap('.gs-sound');
    await tap('.qs-bar [aria-label^="Trò chuyện"]');
    await page.locator('.qs-log input').fill('Đi bên nhau nhé');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await wait(1500);
    await shot('chat');
    log('chat', await page.locator('.qs-history').textContent());
    await page.keyboard.down('KeyA'); await wait(790); await page.keyboard.up('KeyA'); await wait(700);
    await report('before reload');
    const expected = await page.evaluate(() => __ctx.player.position.toArray());
    const restored = async () => {
      assert.equal(await page.evaluate(() => __ctx.player.character), 'him');
      assert.equal(await page.locator('.gs-sound').getAttribute('aria-pressed'), 'true');
      const current = await page.evaluate(() => __ctx.player.position.toArray());
      assert.ok(Math.hypot(current[0]-expected[0],current[2]-expected[2]) < .05);
    };
    await open('return');
    await walk('return');
    await tap('.walk-switch [data-role=her]');
    await tap('.wardrobe-trigger');
    assert.equal(await page.locator('[data-slot=outfit][aria-pressed=true]').getAttribute('data-value'),'snow');
    await tap('.wardrobe header button');
    await tap('.walk-switch [data-role=him]');
    await restored();
    log('cache',await page.evaluate(async () => {
      const store = await caches.open((await caches.keys())[0]);
      const list = (await store.keys()).map(req => new URL(req.url).pathname);
      return {count:list.length, config:list.includes('/gift/config.json'), ui:list.filter(name => name.startsWith('/ui/')).length,
        wardrobe:list.filter(name => name.startsWith('/wardrobe/')).length, modules:list.filter(name => name.endsWith('.js')).length};
    }));
    await context.setOffline(true);
    await open('offline');
    await walk('offline');
    await restored();
    await open('reread');
    await tap('.gs-reread');
    await tap('.gs-skip');
    await wait(650);
    await shot('letter');
    await report('letter');
    assert.equal(await page.locator('.gift-story').getAttribute('data-phase'), 'letter');
  } catch (error) {
    await shot('failure').catch(()=>{});
    throw error;
  } finally { await context.close(); }
}
server.listen(0,'127.0.0.1',async () => {
  let browser;
  try {
    browser = await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--mute-audio']});
    log('Chrome',browser.version());
    await run(browser);
  } catch (error) { console.error(error); process.exitCode=1; }
  finally { await browser?.close(); server.close(); }
});
