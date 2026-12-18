import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { production } from '../../tests/e2e/production.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [label, mode = 'slow'] = process.argv.slice(2);
assert.match(label, /^[\w-]+$/);
assert(['slow','restore','retry','direct'].includes(mode));
const slow = mode === 'slow' || mode === 'direct';
const desktop = mode === 'restore';
const viewport = desktop ? {width:1366,height:768} : {width:844,height:390};
const target = `assets-src/PF-perf/r13/${label}-${mode}`;
mkdirSync(target,{recursive:true});
const report = {label,mode,viewport,requests:[],errors:[],warnings:[]};

function observe() {
  performance.setResourceTimingBufferSize(2000);
  const stamp = () => Math.round(performance.now());
  const marks = window.marks = {}, previous = {};
  addEventListener('scene-ready', () => marks.ready = stamp());
  function tick() {
    if (!marks.envelope && document.querySelector('.gs-envelope:enabled')) marks.envelope = stamp();
    const player = window.__ctx?.player;
    if (player?.active && !marks.walk) marks.walk = stamp();
    const actors = window.__ctx?.scene.getObjectByName('character');
    if (actors) for (const actor of actors.children) {
      const who = actor.name;
      if (marks[who]) continue;
      if (actor.getObjectByName('J_Bip_C_Head')) {
        marks[who] = {ms:stamp(),previous:previous[who],position:actor.position.toArray(),motion:player?.anim};
      }
      previous[who] = actor.position.toArray();
    }
    if (!marks.walk || !marks.her || !marks.him) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function traceDeletes() {
  const resources = new WeakMap(), proto = WebGL2RenderingContext.prototype;
  const log = window.restoreLog = {events:[],stale:{},traces:{}};
  let generation = 0;
  addEventListener('webglcontextlost', () => log.events.push('lost'), true);
  addEventListener('webglcontextrestored', () => { generation++; log.events.push('restored'); }, true);
  for (const kind of ['Texture','Buffer','Framebuffer','Renderbuffer','VertexArray','Shader','Program','Query','Sampler','TransformFeedback']) {
    const create = proto['create'+kind], dispose = proto['delete'+kind];
    proto['create'+kind] = function (...args) {
      const resource = create.apply(this,args);
      if (resource) resources.set(resource, {generation,gl:this});
      return resource;
    };
    proto['delete'+kind] = function (resource) {
      const owner = resources.get(resource);
      if (owner && (owner.generation !== generation || owner.gl !== this)) {
        log.stale[kind] = (log.stale[kind] || 0) + 1;
        const stack = Error().stack.replaceAll(/https:\/\/localhost:\d+/g,'').split('\n').slice(1,11);
        log.traces[kind] ??= [];
        if (!log.traces[kind].some(trace => trace.join() === stack.join())) log.traces[kind].push(stack);
      }
      return dispose.call(this,resource);
    };
  }
}

function sample() {
  const {player, renderer, quality, scene} = __ctx;
  const {calls, triangles} = renderer.info.render;
  const files = performance.getEntriesByType('resource').map(entry => ({
    url:new URL(entry.name).pathname, start:Math.round(entry.startTime), end:Math.round(entry.responseEnd),
    transfer:entry.transferSize, size:entry.decodedBodySize, worker:!!entry.workerStart,
  })).filter(file => /\.vrm$|\.glb$|sleigh|ending|interior|sw\.js/.test(file.url));
  return {ms:Math.round(performance.now()),marks,files,position:player?.position.toArray(),
    heads:scene.getObjectByName('character').children.filter(actor => actor.getObjectByName('J_Bip_C_Head')).map(actor => actor.name),
    calls,triangles,tier:quality.tier,lost:renderer.getContext().isContextLost(),time:__ctx.uniforms.uTime.value};
}

async function restore(page,shot) {
  await page.evaluate(() => {
    const gl = __ctx.renderer.getContext(), extension = gl.getExtension('WEBGL_lose_context');
    gl.canvas.addEventListener('webglcontextlost', () => setTimeout(() => extension.restoreContext(),10500), {once:true});
    extension.loseContext();
  });
  await page.locator('.gs-mobile[open][data-view=recovery]').waitFor();
  await shot('lost');
  await page.waitForFunction(() => restoreLog.events.includes('restored'));
  await page.waitForTimeout(3000);
  await shot('restored');
  report.restored = await page.evaluate(sample);
  report.gl = await page.evaluate(() => ({...restoreLog,error:__ctx.renderer.getContext().getError()}));
  console.log(report.gl);
  assert.deepEqual(report.gl.events,['lost','restored']);
  assert(!report.restored.lost && report.restored.calls && report.restored.time > report.reload.time);
  if (label !== 'before') {
    assert.deepEqual(report.gl.stale,{});
    assert.equal(report.gl.error,0);
  }
}

await production(async (url,args) => {
  const browser = await chromium.launch({executablePath:process.env.QA_CHROME,args});
  try {
    report.chromium = browser.version();
    const page = await browser.newPage({viewport,screen:viewport,hasTouch:!desktop,isMobile:!desktop,
      serviceWorkers:mode === 'direct' ? 'block' : 'allow',
      deviceScaleFactor:desktop ? 1 : 2,locale:'vi-VN'});
    page.setDefaultTimeout(40000);
    const shot = name => page.screenshot({path:`${target}/${name}.jpg`,quality:94,scale:'css'});
    const clean = text => text.replace(/([?#&](?:r|k|token)=)[\w-]+/g,'$1…');
    page.on('pageerror', error => report.errors.push(clean(error.message)));
    page.on('console', message => {
      if (message.type() === 'error' || /INVALID_|WebGL:.*error/i.test(message.text())) report.errors.push(clean(message.text()));
      else if (message.type() === 'warning') report.warnings.push(clean(message.text()));
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    cdp.on('Network.requestWillBeSent', ({request}) => {
      const path = new URL(request.url).pathname;
      if (/\.vrm$|sleigh|ending|interior|sw\.js/.test(path)) report.requests.push({path,priority:request.initialPriority});
    });
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      if (/\.vrm$/.test(path)) report.requests.push({path,status:response.status(),sw:response.fromServiceWorker()});
    });
    if (slow) {
      report.profile = {offline:false,latency:400,downloadThroughput:50000,uploadThroughput:50000,connectionType:'cellular3g'};
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',report.profile);
    }
    await page.addInitScript(observe);
    if (desktop) await page.addInitScript(traceDeletes);
    if (mode === 'retry') {
      await page.addInitScript(() => localStorage.setItem('giang-sinh:wardrobe:1:her',JSON.stringify({
        outfit:'winter',wings:'none',head:'none',scarf:'mist',dye:'aqua',
      })));
      let attempts = 0;
      await page.route('**/characters/vrm/her.vrm', async route => {
        attempts++;
        if (attempts === 1) return route.abort();
        if (attempts === 2) return route.fulfill({status:503,body:''});
        await page.waitForFunction(() => window.marks?.walk);
        await page.waitForTimeout(1800);
        return route.continue();
      });
    }
    await page.goto(url,{waitUntil:'commit'});
    if (slow) await page.waitForTimeout(5000);
    const hit = selector => desktop ? page.locator(selector).click() : page.locator(selector).tap();
    await page.locator('.gs-envelope:enabled').waitFor();
    await shot('envelope');
    await hit('.gs-envelope');
    await page.waitForFunction(() => marks.ready,null,{timeout:90000});
    if (!desktop) await hit('.gs-mobile[open] [data-act=skip]');
    await hit('.gs-walk');
    await page.waitForFunction(() => marks.walk);
    console.log('walk',await page.evaluate(() => marks));
    if (mode === 'retry') await page.keyboard.down('d');
    if (slow) await page.waitForTimeout(3500);
    await shot('village');
    if (label === 'before' && mode === 'slow') {
      await page.waitForFunction(() => performance.now() > marks.ready + 96000,null,{timeout:125000});
    } else {
      await page.waitForFunction(() => marks.her && marks.him,null,{timeout:240000});
      await shot('swap');
      if (mode === 'retry') await page.keyboard.up('d');
      await page.waitForTimeout(1300);
    }
    report.cold = await page.evaluate(sample);
    console.log('cold',report.cold.marks,report.cold.files.filter(file => file.url.endsWith('.vrm')));
    if (slow && label !== 'before') {
      const vrms = report.cold.files.filter(file => file.url.endsWith('.vrm'));
      assert.deepEqual(vrms.map(file => file.url),['/characters/vrm/her.vrm','/characters/vrm/him.vrm']);
      assert(vrms[0].end <= vrms[1].start && vrms.every(file => file.size > 1e6));
      assert(report.cold.files.filter(file => /sleigh|interior|ending/.test(file.url)).every(file => file.start >= vrms[1].end));
      if (mode === 'direct') assert(vrms.every(file => file.transfer > 1e6 && !file.worker));
    }
    await shot('pair');
    if (mode === 'retry') {
      report.fit = await page.evaluate(() => {
        const hero = __ctx.scene.getObjectByName('character').getObjectByName('her');
        const colors = new Set();
        hero.traverse(node => {
          for (const pass of Array.isArray(node.material) ? node.material : [node.material]) {
            const dye = pass?.uniforms?.garmentDye?.value;
            if (dye) colors.add(dye.getHexString());
          }
        });
        return {colors:[...colors],knit:!!hero.getObjectByName('WinterKnit')};
      });
      const {position,previous,motion} = report.cold.marks.her;
      assert(['walk','run'].includes(motion));
      assert(Math.hypot(...position.map((item,index) => item-previous[index])) < .3);
      assert(report.fit.knit && report.fit.colors.includes('7cf6ed'));
    }
    if (desktop || (mode === 'slow' && label !== 'before')) {
      report.cache = await page.evaluate(async () => {
        const files = [];
        for (const key of await caches.keys()) for (const req of await (await caches.open(key)).keys()) {
          const path = new URL(req.url).pathname;
          if (path.endsWith('.vrm')) files.push({key,path,bytes:(await (await caches.match(req)).arrayBuffer()).byteLength});
        }
        return {controlled:!!navigator.serviceWorker.controller,files};
      });
      console.log('cache',report.cache);
      await page.reload({waitUntil:'commit'});
      await page.waitForFunction(() => marks.ready,null,{timeout:90000});
      await page.locator('.gs-welcome').waitFor();
      await hit('.gs-start');
      await page.waitForFunction(() => marks.walk && marks.her && marks.him,null,{timeout:65000});
      await page.waitForTimeout(1400);
      report.reload = await page.evaluate(sample);
      await shot('reload');
      console.log('reload',report.reload.marks);
      if (desktop) await restore(page,shot);
      else {
        const hits = report.reload.files.filter(file => file.url.endsWith('.vrm'));
        assert.equal(hits.length,2);
        assert(hits.every(file => file.worker && file.transfer === 0));
      }
    }
    if (label !== 'before') {
      const unexpected = report.errors.filter(error => mode !== 'retry' || !/Failed to load resource: .*(503|net::ERR_FAILED)/.test(error));
      assert.deepEqual(unexpected,[]);
    }
  } finally {
    writeFileSync(`${target}/log.json`,JSON.stringify(report,null,2)+'\n');
    await browser.close();
  }
});
