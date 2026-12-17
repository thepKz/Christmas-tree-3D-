import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
const root = resolve('dist');
const origin = 'http://127.0.0.1:5190';
const round = process.argv.includes('--round8') ? 8 : 7;
const adult = round === 8 || process.argv.includes('--round7');
const folder = 'lanes/S-char-body/renders/'+(adult?'round'+round:'look');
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
    if (adult) await page.waitForFunction(name => __ctx.scene.getObjectByName('wardrobe:'+name+'-winter'),who);
    const info = await page.evaluate(name=>{
      const body = __ctx.scene.getObjectByName(name+'Body');
      const jacket = __ctx.scene.getObjectByName('wardrobe:'+name+'-winter');
      return [body.geometry.index.count/3, body.skeleton.bones.length, __ctx.scene.getObjectsByProperty('name','Face').length,
        jacket ? jacket.geometry.index.count/3 : 0];
    },who);
    console.log(who,info);
    assert.equal(info[0]+info[3],who==='her'?(adult?9532:9890):9896);
    if (adult) {
      assert.equal(info[3],who==='her'?4444:4048);
      assert.equal(info[1],who==='her'?75:70);
      assert.equal(info[2],2);
      const start = await page.evaluate(()=>__ctx.player.position.toArray());
      await page.keyboard.down('w');
      await page.waitForFunction(([x,,z])=>{
        const {anim,position} = __ctx.player;
        return anim==='walk' && Math.hypot(position.x-x,position.z-z)>.42;
      },start,{timeout:6500});
    }
    await page.screenshot({path:`${folder}/${who}-667.jpg`,quality:96,scale:'css'});
    if (!adult) continue;
    await page.keyboard.up('w');
    if (round === 8) {
      const turn = direction => page.evaluate(sign=>{
        const canvas = __ctx.canvas;
        const send = (type,clientX) => canvas.dispatchEvent(new PointerEvent(type,{pointerId:88,clientX,clientY:176}));
        send('pointerdown',333-291*sign);
        send('pointermove',333+291*sign);
        send('lostpointercapture',333+291*sign);
        canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-760*sign}));
      },direction);
      await turn(1);
      await page.waitForFunction(()=>{
        const {camera,player} = __ctx;
        const delta = camera.position.clone().sub(player.position);
        return delta.z < -1 && Math.abs(delta.x)<.06 && Math.hypot(delta.x,delta.z)<1.48;
      },null,{timeout:8000});
      await page.screenshot({path:`${folder}/${who}-front-667.jpg`,quality:96,scale:'css'});
      await turn(-1);
    }
    await page.locator('.wardrobe-trigger').tap();
    const ready = page.locator('.wardrobe[open] .wardrobe-apply:enabled');
    for (const [outfit,wings,head,scarf] of [['winter','none','none','none'],['snow','ice','crown','mist'],
        ['star','gold','halo','none'],['lantern','silk','muffs','berry']]) {
      for (const [slot,id] of Object.entries({outfit,wings,head,scarf})) {
        if (slot!=='scarf') await page.locator('[data-tab="'+slot+'"]').tap();
        await page.locator('[data-slot="'+slot+'"][data-value="'+id+'"]').tap();
        await ready.waitFor({timeout:12000});
      }
      await page.locator('[data-tab="outfit"]').tap();
      await page.waitForTimeout(450);
      await page.screenshot({path:`assets-src/S-char-body/r${round}/${who}-${outfit}.jpg`,quality:97});
      console.log(who,outfit,wings,head,scarf);
    }
    await page.locator('.wardrobe header button').tap();
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
