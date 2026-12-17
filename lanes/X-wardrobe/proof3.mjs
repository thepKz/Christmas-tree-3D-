import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const path = 'lanes/X-wardrobe/shots3/';
const host = '127.0.0.1';

async function game(page,url,width,tier) {
  const wait = page.locator('.wardrobe[open] .wardrobe-apply:enabled');
  const click = selector=>page.locator(selector).click();
  const shot = async name=>{
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.wardrobe img')].map(image=>image.decode()));
      for (let count=0;count<8;count++) await new Promise(requestAnimationFrame);
    });
    if (name.endsWith('accessories') || name.endsWith('panel')) {
      const overflow = await page.locator('.wardrobe-scroll').evaluate(list=>({
        x:list.scrollWidth-list.clientWidth, y:list.scrollHeight-list.clientHeight,
        small:[...list.querySelectorAll('button')].filter(button=>button.offsetWidth<46 || button.offsetHeight<46).length,
      }));
      console.log('grid',width,name,overflow);
      assert.equal(overflow.x+overflow.y+overflow.small,0);
    }
    await page.screenshot({path:path+name+'-'+width+'.jpg',quality:95,scale:'css'});
  };
  const choose = async (slot,id)=>{
    await click('[data-tab='+slot+']');
    await click('[data-slot='+slot+'][data-value='+id+']');
    await wait.waitFor();
  };
  await page.goto(url+'?debug=perf&tier='+tier,{waitUntil:'domcontentloaded'});
  await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
  if (await page.locator('[data-j]').isVisible()) await page.keyboard.press('Control+Shift+d');
  await click('.gs-envelope');
  await page.locator('.gift-story[data-phase="explore"]').waitFor({state:'attached'});
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  if (await skip.isVisible()) await skip.click();
  await click('.gs-walk');
  await page.waitForFunction(()=>window.__ctx.player?.active);
  for (const who of ['her','him']) {
    const head = who==='her' ? 'rose' : 'glasses';
    const wings = who==='her' ? 'ice' : 'gold';
    if (who==='him') await click('[data-role=him]');
    await page.waitForFunction(name=>window.__ctx.player.character===name &&
      window.__ctx.scene.getObjectByName(name+'Body')?.skeleton?.bones.some(bone=>bone.name==='hair_side_left_2') &&
      window.__ctx.scene.getObjectByName('wardrobe:'+name+'-winter'),who);
    const joints = await page.evaluate(name=>window.__ctx.scene.getObjectByName(name+'Body').skeleton.bones.length,who);
    assert.equal(joints,who==='her' ? 75 : 70);
    await click('.wardrobe-trigger');
    await wait.waitFor();
    await choose('outfit','wool');
    await choose('head',head);
    await shot(who+'-accessories');
    await click('[data-tab=outfit]');
    await shot(who+'-panel');
    await choose('wings',wings);
    await shot(who+'-wings');
    await click('.wardrobe-apply');
    const saved = await page.evaluate(name=>JSON.parse(localStorage.getItem('giang-sinh:wardrobe:1:'+name)),who);
    assert.deepEqual(saved,{outfit:'wool',head,wings,scarf:'none',dye:'original'});
    await page.getByText('Đi thêm một vòng nhé?',{exact:false}).first().waitFor({state:'hidden',timeout:60000});
    await page.keyboard.down('w');
    await page.waitForFunction(()=>window.__ctx.player.anim==='walk');
    await shot(who+'-walk');
    await page.keyboard.up('w');
    await page.evaluate(()=>{
      window.flights = [];
      for (const event of ['wings:open','wings:close']) {
        window.__ctx.bus.addEventListener(event,()=>window.flights.push(event),{once:true});
      }
    });
    if (tier===1) await page.locator('.walk-jump').tap();
    else await page.keyboard.press('Space');
    await page.waitForFunction(()=>window.__ctx.player.anim==='air' && window.__ctx.player.velocity.y<0);
    const state = await page.evaluate(([name,kind])=>{
      const {scene,player} = window.__ctx;
      const wing = scene.getObjectByName(name).getObjectByName('wardrobe:'+kind);
      return [wing.scale.x,player.velocity.y];
    },[who,wings]);
    assert(state[0]>.9 && state[1]>=-1.351);
    await page.screenshot({path:path+who+'-glide-'+width+'.jpg',quality:95,scale:'css'});
    await page.waitForFunction(()=>window.flights.includes('wings:close'));
    assert.deepEqual(await page.evaluate(()=>window.flights),['wings:open','wings:close']);
    console.log('glide',width,who,state);
    console.log('game',width,who,joints,saved.outfit,head,wings,await page.evaluate(()=>window.__ctx.quality.tier));
  }
}

const browser = await chromium.launch({executablePath:process.env.X_CHROME, headless:true});
const errors = [];
const vite = await createServer({cacheDir:'assets-src/X-wardrobe/vite3',logLevel:'error',
  server:{host,port:54731,hmr:false}});
await mkdir(path,{recursive:true});
try {
  await vite.listen();
  console.log(browser.version());
  for (const [width,height,tier] of [[667,375,1],[1366,768,2]]) {
    const page = await browser.newPage({viewport:{width,height},isMobile:tier===1,hasTouch:tier===1,serviceWorkers:'block'});
    page.setDefaultTimeout(45000);
    page.on('pageerror',error=>{errors.push(error.message); console.error(error.message.slice(0,500));});
    page.on('console',message=>{
      if (message.type()==='error' || /WebGL:|Shader Error|Không thể thử đồ/.test(message.text())) {
        errors.push(message.text()); console.error(message.text().slice(0,500));
      }
    });
    const url = vite.resolvedUrls.local[0];
    if (!process.argv.includes('--studio')) {
      try { await game(page,url,width,tier); }
      catch (error) {
        await page.screenshot({path:'assets-src/X-wardrobe/break-'+width+'.jpg'});
        console.error(await page.locator('body').innerText().then(value=>value.slice(-600)));
        throw error;
      }
    }
    if (process.argv.includes('--game')) { await page.close(); continue; }
    await page.route('**/fixture',route=>route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><body>'}));
    await page.goto(url+'fixture');
    await page.evaluate(async tier=>{
      const { studio } = await import('/lanes/X-wardrobe/studio3.mjs');
      window.render = await studio(tier);
    },tier);
    for (const who of ['her','him']) for (const mode of ['outfits','poses','details']) {
      const jpeg = await page.evaluate(([name,mode])=>window.render(name,mode),[who,mode]);
      const file = path+who+'-'+mode+'-'+width+'.jpg';
      await writeFile(file,Buffer.from(jpeg,'base64'));
      console.log(file);
    }
    await page.close();
  }
  assert.equal(errors.length,0);
  console.log('Browser errors:',errors.length);
} finally {
  await browser.close();
  await vite.close();
}
