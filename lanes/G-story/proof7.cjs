const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const dir = path.resolve(__dirname, 'proof7');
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
  page.setDefaultTimeout(12000);
  const errors = [], missing = new Set();
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  page.on('response', response => { if (response.status() >= 400) missing.add(new URL(response.url()).pathname); });
  page.on('console', msg => { if (msg.text().includes('skipped')) console.log(msg.text().slice(0,130)); });
  const wait = ms => page.waitForTimeout(ms);
  const tap = selector => page.locator(selector).tap();
  const next = async step => {
    await page.waitForFunction(name => document.querySelector('#gs-map')?.dataset.next === name,step);
  };
  const shot = async name => {
    await page.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:92,scale:'css'});
    log(name,await page.evaluate(() => {
      const player = window.__ctx?.player;
      const map = document.querySelector('#gs-map');
      return {size:[innerWidth,innerHeight],next:map?.dataset.next, stars:map?.querySelectorAll('g.lit').length,
        prints:[...document.querySelectorAll('.gs-tracks i')].filter(item=>item.getClientRects().length).length,
        time:Math.round((__ctx.uniforms.uTime.value-(window.birth ?? 0))*100)/100,
        feet:player?.position.toArray().map(value=>Number(value.toFixed(2)))};
    }));
  };
  const menu = async step => {
    await next(step);
    await tap('.winter-menu');
    await page.locator('#gs-map').waitFor();
    await wait(200);
    const bounds = await page.locator('#gs-map').boundingBox();
    const pocket = await page.locator('.noel-pocket span:visible').first().boundingBox({timeout:100}).catch(()=>null);
    assert.ok(bounds.x>=238 && bounds.x+bounds.width<=667 && bounds.y>=80 && bounds.y+bounds.height<= (pocket?350:307),JSON.stringify(bounds));
    if (pocket) assert.ok(bounds.y>=pocket.y+pocket.height,JSON.stringify({bounds,pocket}));
  };
  const move = async (east,south) => {
    await page.evaluate(([east,south])=>{
      const {world,player}=__ctx;
      player.position.set(east,world.groundHeight(east,south),south);
      player.velocity.setScalar(0);
    },[east,south]);
    await wait(900);
  };
  const ready = async () => {
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='1',null,{timeout:120000});
    await page.evaluate(async ()=>{
      await document.fonts.ready;
      window.trace=[];
      const {bus,uniforms}=__ctx;
      for (const key of ['story:letter-read','inventory:add','net:send','world:enter','memory:open','world:exit','finale:heart']) {
        bus.addEventListener(key,event=>{
          const detail=event.detail;
          if (key==='net:send' && detail.action!=='wardrobe') return;
          if (key==='finale:heart') window.birth=uniforms.uTime.value;
          trace.push([key,detail?.house??detail?.id??detail?.action??detail?.index??'',+uniforms.uTime.value.toFixed(2)]);
        });
      }
    });
    await wait(450);
  };
  try {
    await page.goto('http://localhost:'+server.address().port+'/?debug=story&tier=1',{waitUntil:'domcontentloaded'});
    await ready();
    await tap('.gs-start');
    await page.locator('[data-phase=explore]').waitFor();
    const skip = page.locator('.gs-mobile[open] [data-act=skip]');
    if (await skip.isVisible()) await skip.tap();
    await wait(400);
    await tap('.gs-walk');
    await wait(920);
    await shot('01-tree');
    await menu('letter');
    await shot('02-map');
    await tap('.gs-hide');
    await wait(180);
    assert.equal(await page.locator('.gs-tracks i:visible').count(),0);
    await shot('03-hidden');
    await tap('.winter-menu');
    await tap('.gs-guide-toggle');
    if (!(await page.locator('#gs-map').isVisible())) await menu('letter');
    await tap('.gs-route');
    await tap('.gs-skip');
    await wait(730);
    await shot('04-letter');
    await tap('.gs-continue');
    await next('santa');
    await wait(850);
    await shot('05-tracks');
    await page.waitForFunction(()=>__ctx.world.colliders.some(item=>item.tag==='santa' && item.r===.48));
    const host = await page.evaluate(()=>__ctx.world.colliders.find(item=>item.tag==='santa' && item.r===.48));
    await move(host.x+1.6,host.z+.96);
    await tap('.noel-meet');
    await wait(480);
    await shot('06-santa');
    for(let index=0;index<3;index++) await tap('.noel-next');
    await next('outfit');
    await menu('outfit');
    await shot('07-outfit-map');
    await tap('.gs-route');
    await tap('.wardrobe [data-slot=outfit][data-value=snow]');
    await page.locator('.wardrobe-apply:enabled').waitFor();
    await wait(700);
    await shot('08-outfit');
    await tap('.wardrobe-apply');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('giang-sinh:wardrobe:1:her')).outfit), 'snow');
    await next('attic');
    log('before reload',await page.evaluate(()=>trace));
    await page.reload({waitUntil:'domcontentloaded'});
    await ready();
    await tap('.gs-start');
    await wait(900);
    await menu('attic');
    await shot('09-resume');
    await tap('.gs-route');
    await move(3.5,-7);
    await shot('10-tracks');
    const bearing=161*Math.PI/180;
    const radius=23.2-5.9/2-.09-1.18;
    await move(Math.sin(bearing)*radius,Math.cos(bearing)*radius);
    await tap('.village-door[aria-label="Vào phòng áp mái"]');
    await next('memory');
    await wait(1350);
    await shot('11-attic');
    await menu('memory');
    await tap('.gs-route');
    await page.locator('.memories-view[open]').waitFor();
    await wait(970);
    await shot('12-memory');
    await tap('.memories-close');
    await next('dance');
    await wait(530);
    await page.evaluate(()=>{
      const {player,scene}=__ctx;
      const exit=scene.getObjectByName('interior_06').getObjectByName('exit_door').getWorldPosition(player.position.clone());
      player.position.add(exit.sub(player.position).normalize().multiplyScalar(.67));
    });
    await tap('.village-door[data-exit=true]');
    await page.waitForFunction(()=>trace.some(entry=>entry[0]==='world:exit'));
    await wait(730);
    await move(0,6.15);
    await page.locator('.qs-together').waitFor();
    await menu('dance');
    await shot('13-dance-map');
    await tap('.gs-route');
    await tap('.qs-arc [data-action=dance]');
    await page.locator('.qs-stop').waitFor();
    await next('finale');
    await wait(11750);
    await shot('14-dance');
    await tap('.qs-stop');
    await wait(330);
    await menu('finale');
    await shot('15-finale-map');
    await tap('.gs-route');
    await next('complete');
    for (const [seconds,name] of [[3.45,'16-heart'],[6.94,'17-fireworks'],[10.4,'18-stars'],[13.62,'19-sleigh'],[17,'20-closing']]) {
      await page.waitForFunction(time=>__ctx.uniforms.uTime.value-window.birth>=time,seconds);
      await shot(name);
    }
    assert.equal(await page.locator('#gs-map g.lit').count(),6);
    assert.ok(await page.evaluate(()=>document.querySelector('.gs-finale h2').textContent===__ctx.config.finale));
    log('after reload',await page.evaluate(()=>trace));
    await tap('.gs-replay');
    await page.locator('[data-phase=intro]').waitFor();
    await page.setViewportSize({width:1366,height:768});
    await page.emulateMedia({reducedMotion:'reduce'});
    await tap('.gs-start');
    if (await skip.isVisible()) await skip.tap();
    await tap('.gs-walk');
    await tap('.gs-guide-toggle');
    await wait(640);
    await shot('21-desktop');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#gs-map').isHidden());
    assert.ok(await page.evaluate(()=>__ctx.player?.active));
    await page.setViewportSize({width:375,height:812});
    await page.locator('.gs-mobile[open][data-view=rotate]').waitFor();
    await wait(340);
    await shot('22-portrait');
    await page.setViewportSize({width:667,height:375});
    await page.locator('.gs-mobile[open]').waitFor({state:'hidden'});
    await wait(500);
    await menu('complete');
    await shot('23-complete');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#gs-map').isHidden());
    assert.ok(await page.evaluate(()=>__ctx.player?.active));
    log('page errors',errors);
    assert.deepEqual(errors,[]);
  } catch (error) {
    log('trace',await page.evaluate(()=>window.trace).catch(()=>[]));
    await page.screenshot({path:path.resolve('assets-src/G-story/failure-r7.jpg'),scale:'css'}).catch(()=>{});
    console.log(await page.locator('body').ariaSnapshot().then(s=>s.slice(-1250)).catch(()=>''));
    throw error;
  } finally { log('http errors',[...missing]); await context.close(); }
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
