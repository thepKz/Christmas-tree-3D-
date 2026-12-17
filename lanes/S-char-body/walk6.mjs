import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
const root = resolve('dist');
const origin = 'http://127.0.0.1:5190';
const folder = 'lanes/S-char-body/renders/look';
try {
  const page = await browser.newPage({viewport:{width:667,height:375}, isMobile:true,
    hasTouch:true, deviceScaleFactor:2, locale:'vi-VN', serviceWorkers:'block'});
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = resolve(root,decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!file.startsWith(root+sep) || !existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  await page.goto(origin+'/?debug=perf',{waitUntil:'domcontentloaded'});
  await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
  if (await page.locator('[data-j]').isVisible()) await page.keyboard.press('Control+Shift+d');
  await page.locator('.gs-envelope').tap();
  await page.locator('.gift-story[data-phase="explore"]').waitFor({state:'attached'});
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  if (await skip.count()) await skip.tap();
  await page.locator('.gs-walk').tap();
  await page.waitForFunction(()=>__ctx.player?.active);
  console.log(browser.version(),await page.evaluate(()=>[innerWidth,innerHeight,__ctx.quality.tier]));
  for (const who of ['her','him']) {
    if (who==='him') await page.locator('[data-role="him"]').tap();
    await page.waitForFunction(name => __ctx.player.character===name &&
      __ctx.scene.getObjectByName(name+'Body')?.skeleton?.bones.some(joint=>joint.name==='hair_side_left_2'),who);
    await page.waitForTimeout(1400);
    const info = await page.evaluate(name=>{
      const body = __ctx.scene.getObjectByName(name+'Body');
      return [body.geometry.index.count/3, body.skeleton.bones.length, __ctx.scene.getObjectsByProperty('name','Face').length];
    },who);
    console.log(who,info);
    assert.equal(info[0],who==='her'?9890:9896);
    await page.screenshot({path:`${folder}/${who}-667.jpg`,quality:96,scale:'css'});
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
