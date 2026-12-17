import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';

const host = '127.0.0.1', port = 54721, origin = 'http://' + host + ':' + port;
const click = (page,selector) => page.locator(selector).click();
const ready = page => page.locator('.wardrobe[open] .wardrobe-apply:enabled').waitFor();
const tab = (page,name) => click(page,'[data-tab='+name+']');
const shot = (page,name,folder = 'lanes/X-wardrobe/shots') => page.screenshot({
  path: folder+'/'+name+'-'+page.viewportSize().width+'.jpg', type:'jpeg', quality:93,
});
const waitFrames = (page,count = 3) => page.evaluate(async frames => {
  for (let index=0;index<frames;index++) await new Promise(requestAnimationFrame);
},count);
async function enter(page,link,tier) {
  const url = new URL(link);
  url.searchParams.set('tier',tier);
  url.searchParams.set('debug','1');
  if (page.url()==='about:blank') await page.goto(url.href,{waitUntil:'domcontentloaded'});
  else await page.reload({waitUntil:'domcontentloaded'});
  await click(page,'.gs-start:not(:disabled)');
  await page.waitForFunction(() => document.querySelector('.gs-explore')?.inert === false);
  const skip = page.locator('dialog[open] [data-act=skip]');
  await page.waitForTimeout(500);
  if (await skip.isVisible()) await skip.click();
  await click(page,'.gs-walk');
  await page.locator('.wardrobe-trigger').waitFor();
  await page.waitForFunction(() => ['her','him'].every(who => window.__ctx.scene.getObjectByName(who+'Body')));
  await page.evaluate(() => {
    window.probe = { packets:[], wings:[] };
    const {bus} = window.__ctx;
    bus.addEventListener('net:event',({detail}) => {
      if (detail.action==='wardrobe') window.probe.packets.push(detail);
    });
    for (const event of ['wings:open','wings:close']) bus.addEventListener(event,()=>window.probe.wings.push(event));
  });
  await waitFrames(page);
}
async function open(page) {
  await click(page,'.wardrobe-trigger');
  await ready(page);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.wardrobe img')].map(image=>image.decode())));
  await waitFrames(page,5);
}
async function choose(page,slot,value) {
  await click(page,'[data-slot='+slot+'][data-value='+value+']');
  await ready(page);
}
const profile = who => 'giang-sinh:wardrobe:1:'+who;
async function checkHud(page) {
  const result = await page.evaluate(() => {
    const trigger = document.querySelector('.wardrobe-trigger'), box = trigger.getBoundingClientRect();
    const overlaps = [...document.querySelectorAll('button')].filter(node=>{
      if (node===trigger || !node.checkVisibility({checkOpacity:true})) return false;
      const rect = node.getBoundingClientRect();
      return rect.right>box.left && rect.left<box.right && rect.bottom>box.top && rect.top<box.bottom;
    });
    return {overlaps:overlaps.map(node=>node.className),fill:getComputedStyle(trigger.querySelector('svg')).backgroundColor};
  });
  assert.deepEqual(result,{overlaps:[],fill:'rgba(0, 0, 0, 0)'});
}
async function save(page,peer,who) {
  const count = await peer.evaluate(()=>window.probe.packets.length);
  await click(page,'.wardrobe-apply');
  const look = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),profile(who));
  await peer.waitForFunction(({who,count,look})=>{
    const packets = window.probe.packets, last = packets.at(-1);
    const world = window.__ctx.scene.getObjectByName(who);
    const mesh = name => world.getObjectByName('wardrobe:'+name);
    return !window.__ctx.scene.getObjectByName('net:traveller')?.visible && world.visible &&
      packets.length>count && last.character===who && last.self===false &&
      Object.keys(look).every(key=>last.look[key]===look[key]) && mesh(who+'-'+look.outfit) &&
      [look.wings,look.head,look.scarf].every(id=>id==='none'||mesh(id));
  },{who,count,look});
  assert.equal(await peer.evaluate(key=>localStorage.getItem(key),profile(who)),null);
  await waitFrames(peer);
  console.log('peer received',who,Object.values(look).join('/'));
}
async function jump(page,who,name) {
  await page.evaluate(()=>{ window.probe.wings=[]; });
  if (who==='him') await page.locator('.walk-jump').tap();
  else await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__ctx.player.anim==='air' && window.__ctx.player.velocity.y<-.1);
  const state = await page.evaluate(({who,name})=>{
    const {scene,player} = window.__ctx;
    const wing = scene.getObjectByName(who).getObjectByName('wardrobe:'+name);
    return {anim:player.anim,dy:player.velocity.y,span:wing.scale.x,trail:scene.getObjectByName('wardrobe:trail').visible};
  },{who,name});
  await shot(page,'glide-'+name);
  assert.equal(state.anim,'air');
  assert.equal(state.trail,false);
  assert(state.span>.9 && state.dy<0 && state.dy>=-1.351);
  await page.waitForFunction(()=>window.probe.wings.includes('wings:close'));
  assert.deepEqual(await page.evaluate(()=>window.probe.wings),['wings:open','wings:close']);
  console.log('jump',who,name,state,'paired');
}
async function panels(page,who) {
  await checkHud(page);
  await open(page);
  assert.equal(await page.locator('.wardrobe.ui-panel .ui-tab').count(),4);
  assert.equal(await page.locator('.wardrobe .ui-card').count(),4);
  await shot(page,'panel');
  const canvas = page.locator('.wardrobe canvas');
  const viewport = await canvas.boundingBox();
  const left = viewport.x+viewport.width*.4, top = viewport.y+viewport.height*.5;
  await page.mouse.move(left,top);
  await page.mouse.down();
  await page.mouse.move(left+75,top,{steps:5});
  await page.mouse.up();
  await canvas.press('ArrowLeft');
  await choose(page,'outfit','star');
  await tab(page,'wings');
  await choose(page,'wings','gold');
  await waitFrames(page,12);
  await shot(page,'turn');
  await canvas.press('ArrowRight');
  await page.mouse.move(left,top);
  await page.mouse.down();
  await page.mouse.move(left-76,top,{steps:4});
  await page.mouse.up();
  await waitFrames(page);
  await shot(page,'wings');
  await tab(page,'head');
  await choose(page,'head','crown');
  await choose(page,'scarf','berry');
  await waitFrames(page,4);
  await shot(page,'head');
  await tab(page,'dye');
  await choose(page,'dye','blush');
  await waitFrames(page,3);
  await shot(page,'dye');
  await page.keyboard.press('Escape');
  await page.waitForFunction(who=>window.__ctx.scene.getObjectByName('wardrobe:'+who+'-winter')!==undefined,who);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),profile(who)),null);
  console.log('panel',who,'HUD clear, drag, arrows, cancel OK');
}
async function gallery(page,peer,who) {
  await panels(page,who);
  for (const style of ['winter','snow','star','lantern']) {
    await open(page);
    await choose(page,'outfit',style);
    await save(page,peer,who);
    await click(page,'.walk-icon[data-role=home]');
    await page.keyboard.down('q');
    await page.waitForFunction(()=>window.__ctx.player.yaw>5.98);
    await page.keyboard.up('q');
    await waitFrames(page,3);
    await shot(page,who+'-'+style);
    await shot(peer,style==='lantern' ? 'partner-'+who : 'partner-'+who+'-'+style);
  }
  await click(page,'.walk-icon[data-role=home]');
  for (const [wing,style,head] of [['ice','snow','halo'],['gold','star','crown'],['silk','lantern','muffs']]) {
    await open(page);
    await choose(page,'outfit',style);
    await tab(page,'head');
    await choose(page,'head',head);
    await tab(page,'wings');
    await choose(page,'wings',wing);
    await save(page,peer,who);
    await waitFrames(page,9);
    if (wing==='gold') await shot(page,'folded');
    await jump(page,who,wing);
  }
}
export async function run(browser) {
  const directory = await mkdtemp(join(tmpdir(),'x-wardrobe-'));
  const room = createRoomServer({directory,origin});
  const link = await invite(directory,origin);
  const pages = [], errors = [];
  let vite;
  try {
    room.listen(0,host);
    await once(room,'listening');
    const target = 'http://'+host+':'+room.address().port;
    vite = await createServer({ logLevel:'error', cacheDir:'assets-src/X-wardrobe/vite',
      server:{host,port,strictPort:true,hmr:false,proxy:{'/ws':{target,ws:true}}} });
    await vite.listen();
    for (const [width,height,tier] of [[1366,768,2],[844,390,1]]) {
      const page = await browser.newPage({ viewport:{width,height},isMobile:tier===1,hasTouch:tier===1 });
      pages.push(page);
      page.setDefaultTimeout(45000);
      page.on('pageerror',error => { errors.push(error.message); console.error(error.message.slice(0,400)); });
      page.on('console',message => {
        if (message.type()==='error' || /thử đồ|skipped|WebGL:|Shader Error/.test(message.text())) {
          errors.push(message.text()); console.log('page',width,message.text().slice(0,800));
        }
      });
      try {
        await enter(page,link,tier);
        if (tier===1) await click(page,'.walk-switch [data-role=him]');
        console.log('entered',width,await page.evaluate(()=>window.__ctx.quality.tier));
      } catch (error) {
        await shot(page,'issue','assets-src/X-wardrobe');
        throw error;
      }
    }
    const [desktop,mobile] = pages;
    await gallery(desktop,mobile,'her');
    await gallery(mobile,desktop,'him');
    await enter(desktop,link,2);
    await desktop.waitForFunction(()=>window.__ctx.scene.getObjectByName('her').getObjectByName('wardrobe:silk')!==undefined);
    console.log('reload OK, browser errors:',errors.length);
    assert.equal(errors.length,0);
  } finally {
    await Promise.all(pages.map(page=>page.close()));
    await vite?.close();
    room.close();
    await unlink(join(directory,new URL(link).searchParams.get('r')));
    await rmdir(directory);
  }
}
if (import.meta.main) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({headless:true, executablePath:process.env.X_CHROME,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  try { await run(browser); } finally { await browser.close(); }
}
