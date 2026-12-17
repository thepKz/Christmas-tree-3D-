import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const host = '127.0.0.1', port = 54741, origin = 'http://'+host+':'+port;
const path = 'lanes/X-wardrobe/shots4/';
const directory = await mkdtemp(join(tmpdir(),'x4-room-'));
const room = createRoomServer({directory,origin});
const link = new URL(await invite(directory,origin));
link.searchParams.set('debug','1');
link.searchParams.set('tier','1');
const errors = [];
const browser = await chromium.launch({executablePath:process.env.X_CHROME,headless:true});
let vite;
const pages = [];
async function click(page,selector) {
  if (selector.includes('walk-') || selector==='.wardrobe-trigger') {
    const menu = page.locator('.winter-menu[aria-expanded=false]');
    if (await menu.isVisible()) await menu.tap();
  }
  await page.locator(selector).tap();
}
const shot = (page,name)=>page.screenshot({path:path+name+'.jpg',type:'jpeg',quality:95,scale:'css'});
async function open(who) {
  const page = await browser.newPage({viewport:{width:667,height:375},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  pages.push(page);
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message.slice(0,500));});
  page.on('console',message=>{
    if (message.type()==='error' || /WebGL:|Shader Error|Không thể thử đồ|module .* skipped/.test(message.text())) {
      if (errors.length<4) console.error(message.text().slice(0,1500));
      errors.push(message.text());
    }
  });
  page.setDefaultTimeout(35000);
  await page.goto(link.href,{waitUntil:'domcontentloaded'});
  await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
  await click(page,'.gs-envelope');
  await page.locator('.gift-story[data-phase="explore"]').waitFor({state:'attached'});
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  if (await skip.isVisible()) await skip.click();
  await click(page,'.gs-walk');
  await page.waitForFunction(()=>window.__ctx.player?.active && window.__ctx.scene.getObjectByName('herBody'));
  if (who==='him') await click(page,'.walk-switch [data-role=him]');
  await page.evaluate(()=>{
    const {bus} = window.__ctx;
    window.events = [];
    for (const name of ['wings:open','wings:close']) bus.addEventListener(name,()=>window.events.push(name));
    bus.addEventListener('net:partner',({detail})=>{
      window.peer = detail;
      if (!detail) return;
      const actor = window.__ctx.scene.getObjectByName('her');
      if (window.remote && detail.position.y>window.remote.max) window.remote.max = detail.position.y;
      if (window.remote && ['air','jump'].includes(detail.anim)) {
        const wing = actor.getObjectByName('wardrobe:'+window.remote.wing);
        if (wing?.scale.x>.92) window.remote.spread = true;
        if (Math.abs(actor.rotation.z)>.08) window.remote.bank = true;
      }
    });
  });
  console.log('entered',who,await page.evaluate(()=>window.__ctx.quality.tier));
  return page;
}
async function equip(page,wing,outfit) {
  const ready = page.locator('.wardrobe[open] .wardrobe-apply:enabled');
  await click(page,'.wardrobe-trigger');
  await ready.waitFor();
  for (const [slot,item] of [['outfit',outfit],['wings',wing]]) {
    await click(page,'[data-tab='+slot+']');
    await click(page,'[data-slot='+slot+'][data-value='+item+']');
    await ready.waitFor();
  }
  await click(page,'.wardrobe-apply');
  await page.waitForFunction(()=>document.querySelector('.walk-jump').title.includes('bay'));
}
async function route(page,peer,wing,tower=false) {
  const prefix = tower ? 'tower' : wing;
  await click(peer,'.walk-icon[data-role=home]');
  await peer.keyboard.down('a');
  await peer.keyboard.down('s');
  await peer.waitForFunction(()=>window.__ctx.player.position.x< -1.6);
  await peer.keyboard.up('a');
  await peer.keyboard.up('s');
  await click(page,'.walk-icon[data-role=home]');
  await page.waitForFunction(()=>window.__ctx.player.position.z===7);
  if (tower) {
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>window.__ctx.player.position.x>3.2);
    await page.keyboard.up('d');
    await page.waitForFunction(()=>window.__ctx.player.position.z< -5);
    await page.keyboard.down('a');
    await page.waitForFunction(()=>window.__ctx.player.position.x<.28);
    await page.keyboard.up('a');
    await page.waitForFunction(()=>window.__ctx.player.position.z< -14.7);
    await page.keyboard.up('w');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>window.__ctx.player.position.x>3.35);
    await page.keyboard.up('d');
    await page.keyboard.up('Shift');
    await page.waitForFunction(()=>window.__ctx.player.anim==='idle');
    console.log('tower start',await page.evaluate(()=>window.__ctx.player.position.toArray()));
  }
  await page.evaluate(({wing,tower})=>{
    const {player,scene,camera} = window.__ctx;
    const actor = scene.getObjectByName('her');
    const meter = document.querySelector('.wardrobe-stamina');
    const buttons = new Set();
    const key = (code,down)=>{
      if (buttons.has(code)===down) return;
      if (down) buttons.add(code); else buttons.delete(code);
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',{code}));
    };
    window.events = [];
    window.data = {max:0,roll:0,min:100,landed:false,camera:0};
    const data = window.data;
    const steer = ()=>{
      const {x,y,z} = player.position;
      const airborne = ['air','start'].includes(player.anim);
      if (airborne) {
        data.max = Math.max(data.max,y);
        data.min = Math.min(data.min,Number(meter.getAttribute('aria-valuenow')));
        if (y>13) data.roll = Math.max(data.roll,Math.abs(actor.rotation.z));
        const strafe = !tower && (z>2 || (z< -11.7 && x<6.96));
        key('KeyD',strafe);
        key('ShiftLeft',true);
        key('KeyW',z>(tower ? -33.26 : -21.2));
        data.trail = scene.getObjectByName('wardrobe:trail').visible;
        data.camera = Math.max(data.camera,camera.position.distanceTo(player.position));
      } else if (data.max>0) {
        for (const code of buttons) key(code,false);
        data.landed = true;
        data.at = [x,y,z];
        data.refill = Number(meter.getAttribute('aria-valuenow'));
        data.events = [...window.events];
        data.wing = wing;
        return;
      }
      requestAnimationFrame(steer);
    };
    steer();
  },{wing,tower});
  await peer.evaluate(wing=>{window.remote={wing,max:0,spread:false,bank:false};},wing);
  const touch = await page.context().newCDPSession(page);
  const box = await page.locator('.walk-jump').boundingBox();
  const press = async down=>{
    if (wing==='gold') return page.keyboard[down?'down':'up']('Space');
    return touch.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',
      touchPoints:down?[{x:box.x+box.width/2,y:box.y+box.height/2}]:[]});
  };
  await press(true);
  await page.waitForFunction(()=>window.data.max>.56);
  if (!tower) {
    await shot(page,prefix+'-takeoff');
    await peer.waitForFunction(()=>window.remote.spread);
    await shot(peer,prefix+'-peer');
    await page.waitForFunction(()=>window.data.max>8);
    await shot(page,prefix+'-climb');
  }
  await page.waitForFunction(level=>window.data.max>=level,tower ? 18.6 : 16.65);
  await press(false);
  if (!tower) await page.waitForFunction(()=>window.data.roll>.13);
  await shot(page,prefix+(tower?'-approach':'-bank'));
  await page.waitForFunction(()=>window.data.landed);
  await page.waitForFunction(wing=>window.__ctx.scene.getObjectByName('her').getObjectByName('wardrobe:'+wing).scale.x<.50,wing);
  await shot(page,prefix+'-landing');
  const still = await page.evaluate(()=>window.__ctx.player.position.toArray());
  console.log('settled',prefix,JSON.stringify(still));
  assert(still[1]>(tower?17.6:5));
  const data = await page.evaluate(()=>window.data);
  console.log(prefix,JSON.stringify(data));
  await peer.waitForFunction(()=>window.peer?.position.y>5 && !['jump','air'].includes(window.peer.anim));
  const remote = await peer.evaluate(()=>({...window.remote,position:window.peer.position}));
  console.log('partner',JSON.stringify(remote));
  assert.deepEqual(data.events,['wings:open','wings:close']);
  assert(data.min<40 && data.refill===100 && data.trail && data.camera>4.6 && data.at[1]>(tower?17.5:5));
  assert(remote.max>data.max-1 && remote.spread && (tower || remote.bank));
  assert(Math.abs(still[1]-remote.position.y)<.1);
  await touch.detach();
}
try {
  await mkdir(path,{recursive:true});
  room.listen(0,host);
  await once(room,'listening');
  const target = 'http://'+host+':'+room.address().port;
  vite = await createServer({cacheDir:'assets-src/X-wardrobe/vite4',logLevel:'error',
    server:{host,port,strictPort:true,hmr:false,proxy:{'/ws':{target,ws:true}}}});
  await vite.listen();
  console.log(browser.version());
  const [page,peer] = await Promise.all([open('her'),open('him')]);
  await peer.waitForFunction(()=>window.peer?.character==='her');
  if (process.argv.includes('--tower')) await equip(page,'silk','lantern');
  else for (const [wing,outfit] of [['ice','snow'],['gold','star'],['silk','lantern']]) {
    await equip(page,wing,outfit);
    await peer.waitForFunction(wing=>window.__ctx.scene.getObjectByName('her').getObjectByName('wardrobe:'+wing),wing);
    await route(page,peer,wing);
  }
  await route(page,peer,'silk',true);
  console.log('Browser errors:',errors.length);
  assert.equal(errors.length,0);
} catch (error) {
  for (const [index,page] of pages.entries()) {
    await page.screenshot({path:'assets-src/X-wardrobe/break4-'+index+'.jpg'});
    console.log(index,await page.evaluate(()=>({phase:document.querySelector('.gift-story')?.dataset.phase,data:window.data,remote:window.remote,position:window.__ctx?.player?.position})));
  }
  throw error;
} finally {
  await browser.close();
  await vite?.close();
  room.close();
  await unlink(join(directory,link.searchParams.get('r')));
  await rmdir(directory);
}
