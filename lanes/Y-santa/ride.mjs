import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const output = 'lanes/Y-santa/renders/r4/';
const film = process.argv.includes('--film');
const frames = await mkdtemp(join(tmpdir(),'santa-y4-'));
console.log('frames',frames);
await mkdir(output,{recursive:true});
const executablePath = process.env.CHROMIUM_PATH ?? join(homedir(),'AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe');
const browser = await chromium.launch({headless:true,executablePath,args:['--enable-gpu']});
const server = await preview({preview:{host:'127.0.0.1',port:48927,strictPort:true}});
const page = await browser.newPage({viewport:{width:667,height:375},isMobile:true,hasTouch:true});
const errors = [], warnings = new Set(), assets = [];
page.on('pageerror',error => errors.push(error.stack));
page.on('console',message => {
  if (message.type()==='warning') warnings.add(message.text().slice(0,120));
  if (message.type()==='error') errors.push(message.text());
});
page.on('response',response => {
  const path = new URL(response.url()).pathname;
  if (response.status()>=400) errors.push(path+':'+response.status());
  if (path.includes('/models/santa/') || path.includes('/assets/visit-')) assets.push(path);
});
const shot = name => page.screenshot({path:output+name+'.jpg',quality:94});
const tap = selector => page.locator(selector).tap({timeout:15000});
const until = target => page.waitForFunction(time=>window.__ctx.uniforms.uTime.value>=time,target);
const sample = () => page.evaluate(() => {
    const {uniforms,camera,scene,world} = window.__ctx;
    let calls = 0, triangles = 0;
    scene.getObjectByName('santa').traverseVisible(item=>{
      if (!item.geometry) return;
      calls++;
      if (item.isMesh) triangles += (item.geometry.index?.count ?? item.geometry.attributes.position.count)*(item.count ?? 1)/3;
    });
  const wagon = scene.getObjectByName('Xe trượt tuyết');
  const vector = point => point.toArray().map(value=>+value.toFixed(2));
  const centre = wagon.localToWorld(wagon.position.clone().set(0,1.08,2.13));
  let moon;
  scene.traverse(item=>{moon ??= item.material?.uniforms?.moonDirection?.value;});
  const right = camera.matrixWorld.elements;
  return {time:uniforms.uTime.value,coach:vector(wagon.position),centre:vector(centre.project(camera)),
    roll:Math.asin(right[1])*180/Math.PI, moon:vector(moon.clone().add(camera.position).project(camera)),
    calls,triangles,items:scene.getObjectByName('santa').userData.inventory.length,
    skaters:scene.getObjectByName('ice/reflections')?.count,blocks:world.colliders.filter(item=>item.tag==='santa').length};
});
try {
  await page.goto('http://127.0.0.1:48927/?debug&tier=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='1',null,{timeout:60000});
  await tap('.gs-start');
  await tap('.gs-mobile[open] [data-act="skip"]');
  assert.equal(assets.length,0);
  await tap('.gs-walk');
  await page.waitForFunction(()=>window.__ctx.player?.active && window.__ctx.scene.getObjectByName('Xe trượt tuyết'));
  await page.evaluate(() => {
    window.sleighEvents = [];
    window.__ctx.bus.addEventListener('net:send',event => {
      if (event.detail.action === 'sleigh') window.sleighEvents.push(event.detail);
    });
  });
  await page.keyboard.down('a');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>window.__ctx.player.position.x < -3.27,null,{timeout:12000});
  await page.keyboard.up('a');
  await page.keyboard.up('w');
  await tap('.winter-prompt[aria-label="Gặp ông già Noel"]');
  for (let index=0;index<3;index++) await tap('.noel-next');
  await page.getByText('Ngồi xe tuần lộc nhé?').waitFor({timeout:14000});
  await page.waitForTimeout(800);
  await shot('invite');
  const before = await sample();
  console.log('offer',before,assets);
  await tap('.noel-next');
  const flight = page.locator('.noel-ride[open] button');
  await flight.waitFor({timeout:3000});
  const start = await page.evaluate(()=>window.__ctx.scene.getObjectByName('Ánh sao').material.uniforms.birth.value);
  const at = [0,2,4,6,8,10,12,14,16,17,18,20,22,23,24,26,28,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,46,48,50,52,54,56,58,60,61,62,64,66,68,70,72,73,74,75];
  const times = film ? Array.from({length:304},(_,index)=>index/4) : at;
  for (const [index,time] of times.entries()) {
    await until(start+time);
    const state = await sample();
    state.time = +(state.time-start).toFixed(2);
    console.log(JSON.stringify(state));
    const name = film ? 'f'+String(index).padStart(3,'0') : String(time).padStart(2,'0');
    await page.screenshot({path:join(frames,name+'.jpg'),quality:94});
    assert.ok(state.calls<=before.calls+4);
    assert.ok(await flight.isVisible() && state.blocks===0 && state.items===1 && Math.abs(state.roll)<10);
  }
  await until(start+76.4);
  const after = await sample();
  console.log('landing',after);
  await shot('landing');
  assert.deepEqual(after.coach,before.coach);
  assert.equal(after.blocks,12);
  assert.equal(after.items,1);
  assert.equal(await flight.count(),0);
  assert.deepEqual(await page.evaluate(()=>window.sleighEvents.map(message=>message.phase)),['start','exit']);
  await page.evaluate(()=>{
    const ctx = window.__ctx;
    ctx.emit('mode:change',{mode:'story'});
    ctx.emit('mode:change',{mode:'walk'});
    window.peer = detail => ctx.bus.dispatchEvent(new CustomEvent('net:event',{detail:{action:'sleigh',self:false,id:'pair-2',phase:'start',...detail}}));
    window.peer({self:true});
    window.peer({elapsed:95});
  });
  assert.equal(await page.locator('.noel-talk[open]').count(),0);
  await page.evaluate(()=>window.peer({elapsed:3}));
  await page.getByText('Ngồi xe tuần lộc nhé?').waitFor({timeout:3000});
  await page.evaluate(()=>window.peer({phase:'exit'}));
  assert.equal(await page.locator('.noel-talk[open]').count(),0);
  await page.evaluate(()=>window.peer({id:'pair-3',elapsed:37}));
  await tap('.noel-next');
  await flight.waitFor({timeout:3000});
  await page.waitForTimeout(450);
  const remote = await sample();
  assert.ok(remote.coach[1]>12 && remote.blocks===0 && remote.items===0);
  await shot('peer');
  await tap('.noel-ride button');
  const dismount = await sample();
  assert.equal(dismount.blocks,12);
  assert.deepEqual(dismount.coach,before.coach);
  assert.equal(await flight.count(),0);
  await page.evaluate(()=>window.peer({id:'pair-3',elapsed:40}));
  assert.equal(await page.locator('.noel-talk[open]').count(),0);
  await page.evaluate(()=>window.peer({id:'pair-4',elapsed:18}));
  await tap('.noel-next');
  await page.keyboard.press('Escape');
  assert.equal(await flight.count(),0);
  assert.equal((await sample()).blocks,12);
  assert.equal(await page.evaluate(()=>window.sleighEvents.length),2);
  console.log('peer and exit',remote,dismount);
  assert.equal(assets.length,6);
  assert.deepEqual(errors,[]);
  if (film) {
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','16','-i',join(frames,'f%03d.jpg'),
      '-vf','pad=668:376:0:0','-pix_fmt','yuv420p','-crf','21','-c:v','libx264','-movflags','+faststart',output+'ride.mp4']);
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(frames,'f%03d.jpg'),
      '-vf','select='+[0,2,8,14,22,26,32,37,43,48,52,56,62,68,73,75].map(time=>'eq(n\\,'+time*4+')').join('+')+',tile=2x8:padding=4:color=0x0B1930',
      '-frames:v','1','-q:v','2',output+'strip.jpg']);
  }
} catch (error) {
  await page.screenshot({path:join(frames,'error.jpg')});
  throw error;
} finally {
  console.log('errors',errors,'warnings',[...warnings]);
  await browser.close();
  await server.close();
}
