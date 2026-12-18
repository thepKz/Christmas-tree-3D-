import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
const round18 = process.argv.includes('r18');
const round17 = process.argv.includes('r17');
const round16 = round18 || round17 || process.argv.includes('r16');
const round15 = round16 || process.argv.includes('r15');
const origin = 'http://127.0.0.1:5190';
const round10 = process.argv.includes('r10');
const round11 = process.argv.includes('r11');
const round14 = process.argv.includes('r14');
const round13 = round14 || process.argv.includes('r13');
const round12 = round15 || round13 || process.argv.includes('r12');
const round = round18 ? 'r18' : round17 ? 'r17' : round16 ? 'r16' : round15 ? 'r15' : round14 ? 'r14' : round13 ? 'r13' : round12 ? 'r12' : round11 ? 'r11' : round10 ? 'r10' : 'r9';
const root = resolve(round15 && process.argv.includes('before') ? `assets-src/S-char-body/${round}/dist-before` : 'dist');
const tier = round15 || round14 ? Number(process.env.QA_TIER ?? 1) : 1;
assert([0,1,2].includes(tier));
const output = `assets-src/S-char-body/${round}/${process.argv.includes('before')?'before':tier!==1?'tier'+tier:'game'}`;
mkdirSync(output,{recursive:true});
try {
  const page = await browser.newPage({viewport:{width:667,height:375}, isMobile:!round15,
    hasTouch:!round15, deviceScaleFactor:round15?1:2, locale:'vi-VN', serviceWorkers:'block'});
  const press = button => round15 ? button.click() : button.tap();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = resolve(root,decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!file.startsWith(root+sep) || !existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  if (round10) page.on('console',entry=>{ if (entry.text().startsWith('[boot]')) console.log(entry.text()); });
  await page.goto(origin+'/?debug=perf'+(round11 || round12?'&tier='+tier:''),{waitUntil:'domcontentloaded'});
  await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
  if (await page.locator('[data-j]').isVisible()) await page.keyboard.press('Control+Shift+d');
  await press(page.locator('.gs-envelope'));
  await page.locator('.gift-story[data-phase="explore"]').waitFor({state:'attached'});
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  if (await skip.count()) await press(skip);
  await press(page.locator('.gs-walk'));
  await page.waitForFunction(()=>__ctx.player?.active);
  console.log(browser.version(),await page.evaluate(()=>[innerWidth,innerHeight,__ctx.quality.tier]));
  if (round14) assert.equal(await page.evaluate(()=>__ctx.quality.tier),tier);
  async function menuTap(selector) {
    const button = page.locator(selector);
    const menu = page.locator('.winter-menu[aria-expanded=false]');
    if (!await button.isVisible() && await menu.isVisible()) await press(menu);
    await press(button);
  }
  if (round15) {
    const { capture } = await import('./capture15.mjs');
    await capture(page,output,menuTap,tier);
  } else if (round12) {
    const { sequences } = await import('./sequences12.mjs');
    await sequences(page,output,menuTap);
  } else if (round11) {
    const { pairs } = await import('./pairs11.mjs');
    await pairs(page,output,menuTap);
  } else for (const who of round10 ? ['him'] : ['her','him']) {
    if (who==='him') await menuTap('[data-role="him"]');
    await page.waitForFunction(name => __ctx.player.character===name &&
      __ctx.scene.getObjectByName(name+'Body')?.skeleton?.bones.some(joint=>joint.name==='hair_side_left_2'),who);
    await page.waitForFunction(name => __ctx.scene.getObjectByName('wardrobe:'+name+'-winter'),who);
    if (round10 && !process.argv.includes('plates')) {
      const { sequences } = await import('./sequences10.mjs');
      await sequences(page,output,menuTap);
      if (process.argv.includes('motion')) break;
    }
    await menuTap('.wardrobe-trigger');
    const ready = page.locator('.wardrobe[open] .wardrobe-apply:enabled');
    const choose = async (slot,id) => {
      await page.locator('[data-tab="'+slot+'"]').tap();
      await page.locator('[data-slot="'+slot+'"][data-value="'+id+'"]').tap();
      await ready.waitFor();
      await page.waitForTimeout(260);
    };
    for (const [index,style] of ['winter','snow','star','lantern','wool'].entries()) {
      const label = who+'-'+style;
      await choose('outfit',style);
      await page.waitForFunction(name => __ctx.scene.getObjectByName('wardrobe:'+name),label);
      const capture = async (angle,view,wings=false) => {
        const shot = await page.evaluate(({who,angle,wings})=>{
          const {renderer,scene,camera} = __ctx;
          const actor = scene.getObjectByName(who+'Body').parent;
          const focus = actor.getWorldPosition(camera.position.clone());
          const rotation = actor.getWorldQuaternion(camera.quaternion.clone());
          focus.y += wings ? 1.34 : .89;
          const lens = camera.clone();
          lens.aspect = 667/375;
          lens.fov = 32;
          lens.zoom = 1;
          lens.updateProjectionMatrix();
          const radians = angle*Math.PI/180;
          lens.position.set(Math.sin(radians),.032,Math.cos(radians)).multiplyScalar(wings?5.35:3.61).applyQuaternion(rotation).add(focus);
          lens.lookAt(focus);
          const peer = scene.getObjectByName(who==='her'?'himBody':'herBody').parent.parent;
          const visible = peer.visible;
          peer.visible = false;
          try { renderer.render(scene,lens); }
          finally { peer.visible = visible; }
          const frame = document.createElement('canvas');
          frame.width = 667;
          frame.height = 375;
          frame.getContext('2d').drawImage(renderer.domElement,0,0,667,375);
          return frame.toDataURL('image/png').split(',')[1];
        },{who,angle,wings});
        writeFileSync(output+'/'+label+'-'+view+'.png',Buffer.from(shot,'base64'));
      };
      for (const angle of [0,45,180]) await capture(angle,angle);
      if (round10) { console.log(label,'OK'); continue; }
      await page.screenshot({path:output+'/'+label+'-ui.png',scale:'css'});
      const wings = ['gold','ice','gold','silk','ice'][index];
      await choose('wings',wings);
      await page.waitForFunction(({who,wings})=>__ctx.scene.getObjectByName(who+'Body').skeleton.getBoneByName('upperChest').children.filter(mesh=>mesh.name==='wardrobe:'+wings).length===2,{who,wings});
      await page.waitForTimeout(600);
      await capture(163,'wing',true);
      await choose('wings','none');
      console.log(label,wings,'OK');
    }
    await page.locator('.wardrobe header button').tap();
  }
  assert.deepEqual(errors,[]);
  console.log('Page errors:',errors.length);
} finally {
  await browser.close();
}
