import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , label, root = 'dist'] = process.argv;
assert.match(label, /^[\w-]+$/);
const output = 'assets-src/PF-perf/pf6/' + label;
mkdirSync(output, { recursive:true });
const files = new Set(readdirSync(root, { recursive:true }).map(file => file.replaceAll('\\', '/')));
assert(files.has('index.html.br'), 'Run npx vite build && node deploy/prepare.mjs first');
const types = { html:'text/html', js:'application/javascript', json:'application/json', css:'text/css',
  webp:'image/webp', jpg:'image/jpeg', png:'image/png', glb:'model/gltf-binary', woff2:'font/woff2',
  mp3:'audio/mpeg', svg:'image/svg+xml', webmanifest:'application/manifest+json', wasm:'application/wasm' };
const profile = process.env.PF_LOCAL ? { latency:0, bytesPerSecond:1e10, cpu:4 }
  : { latency:562.5, bytesPerSecond:180000, cpu:4 };
const requests = [], packets = [], pending = new Set();
const epoch = Date.now() - performance.now();
const now = () => epoch + performance.now();
const server = createServer((request, response) => {
  const file = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1)) || 'index.html';
  if (!files.has(file) || file.includes('..') || file.includes('\\')) return response.writeHead(404).end();
  const encoded = files.has(file + '.br') && /\bbr\b/.test(request.headers['accept-encoding']);
  const body = readFileSync(join(root, file + (encoded ? '.br' : '')));
  const cache = file.startsWith('assets/') ? 'public,max-age=31536000,immutable' :
    /^(models|textures|characters|sound|wardrobe)\//.test(file) ? 'public,max-age=604800' : 'no-cache';
  response.setHeader('Content-Type', types[file.split('.').pop()] || 'application/octet-stream');
  if (encoded) response.setHeader('Content-Encoding', 'br');
  response.setHeader('Content-Length', body.length);
  response.setHeader('Cache-Control', cache);
  const row = { file, start:now(), size:body.length, bytes:0 };
  requests.push(row);
  const item = { response, body, row };
  pending.add(item);
  response.on('close', () => pending.delete(item));
});
let previous = now();
const ticker = setInterval(() => {
  const time = now();
  const ready = [...pending].filter(({ row }) => time - row.start >= profile.latency);
  const slice = Math.floor((time - previous) * profile.bytesPerSecond / 1000 / ready.length);
  previous = time;
  for (const item of ready) {
    const { response, body, row } = item;
    const chunk = body.subarray(row.bytes, row.bytes + slice);
    response.write(chunk);
    row.bytes += chunk.length;
    packets.push([time, chunk.length, row]);
    if (row.bytes === body.length) {
      row.end = time;
      response.end();
      pending.delete(item);
    }
  }
}, 10);
await once(server.listen(0, '127.0.0.1'), 'listening');
const browser = await chromium.launch({ executablePath:process.env.QA_CHROME,
  args:['--host-resolver-rules=MAP localhost 127.0.0.1'] });
try {
  const viewport = { width:667, height:375 };
  const context = await browser.newContext({ viewport, screen:viewport, hasTouch:true, isMobile:true,
    deviceScaleFactor:2, locale:'vi-VN', serviceWorkers:'allow' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /\[(boot|gltf|plaza|memories)\]/.test(message.text())) errors.push(message.text().slice(0, 150));
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate:profile.cpu });
  if (process.env.PF_PROFILE) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
  }
  await page.addInitScript(() => {
    const load = window.pf6 = { modules:[], stalls:[] };
    new PerformanceObserver(list => {
      for (const event of list.getEntries()) if (event.duration > 150) load.stalls.push([Math.round(event.startTime),Math.round(event.duration)]);
    }).observe({ type:'longtask', buffered:true });
    addEventListener('boot-progress', event => load.modules.push([event.detail.done, Math.round(performance.now()), Math.round(event.detail.ms)]));
    addEventListener('scene-ready', () => {
      load.ready = performance.now();
      requestAnimationFrame(() => {
        if (document.querySelector('.gs-start:enabled')) load.enabled = performance.now();
      });
    });
    function observe() {
      if (!load.envelope && document.querySelector('#gs-postcard figure')?.getClientRects().length) {
        requestAnimationFrame(() => { load.envelope = performance.now(); });
      }
      if (document.querySelector('[data-walk]') && window.__ctx?.player?.active) {
        requestAnimationFrame(() => { load.walk = performance.now(); });
      } else requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  });
  const shot = name => page.screenshot({ path:output+'/'+name+'.jpg', quality:92, timeout:15000 });
  const save = async () => {
    const data = await page.evaluate(() => {
      const context = window.__ctx;
      const render = context?.renderer.info.render;
      const gl = context?.renderer.getContext();
      const debug = gl?.getExtension('WEBGL_debug_renderer_info');
      return { origin:performance.timeOrigin, ...pf6, fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        seal:performance.getEntriesByName('story:seal')[0]?.startTime, tier:context?.quality.tier,
        dock:performance.getEntriesByName('story:dock')[0]?.startTime,
        gpu:debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), position:context?.player?.position.toArray(),
        mobile:context?.quality.isMobile, timing:performance.getEntriesByType('navigation')[0].responseStart,
        pack:!!document.querySelector('#plaza-pack'),
        calls:render?.calls, triangles:render?.triangles, groups:context?.scene.children.map(item => item.name) };
    });
    const marks = {};
    for (const key of ['fcp','envelope','enabled','seal','walk','detailed']) {
      if (!data[key]) continue;
      const end = data.origin + data[key];
      marks[key] = { ms:Math.round(data[key]), bytes:packets.reduce((sum, [time, length]) => sum + (time <= end ? length : 0), 0),
        started:requests.filter(row => row.start <= end).length, complete:requests.filter(row => row.end <= end).length };
    }
    const sent = new Map();
    for (const [time, length, row] of packets) {
      if (time <= data.origin + data.walk) sent.set(row, (sent.get(row) ?? 0) + length);
    }
    const waterfall = requests.map(row => ({ ...row, start:Math.round(row.start - data.origin),
      end:row.end && Math.round(row.end - data.origin), byWalk:sent.get(row) ?? 0 }));
    const result = { browser:browser.version(), profile, natural:!!process.env.PF_NATURAL,
      stills:!!process.env.PF_STILLS, marks, data, errors, waterfall };
    writeFileSync(output+'/waterfall.json', JSON.stringify(result, null, 2) + '\n');
    console.log(marks, data.modules, errors);
  };
  try {
    await page.goto('http://localhost:'+server.address().port+'/?debug=pf6', { waitUntil:'commit' });
    await page.waitForFunction(() => pf6.envelope);
    if (process.env.PF_STILLS) await shot('envelope');
    await page.waitForFunction(() => pf6.enabled, null, { timeout:150000 });
    if (process.env.PF_STILLS) await shot('enabled');
    async function tap(selector) {
      const point = await page.waitForFunction(value => {
        const button = document.querySelector(value);
        if (!button || button.disabled || !button.getClientRects().length) return;
        const box = button.getBoundingClientRect();
        const point = [box.x + box.width / 2, box.y + box.height / 2];
        if (button.contains(document.elementFromPoint(...point))) return point;
      }, selector, { timeout:30000 });
      await page.touchscreen.tap(...await point.jsonValue());
    }
    await tap('.gs-start');
    await page.waitForFunction(() => performance.getEntriesByName('story:seal').length);
    if (!process.env.PF_NATURAL) {
      const skip = await page.waitForFunction(() => {
        const button = document.querySelector('.gs-advance');
        if (button.hidden) return 'finished';
        const rect = button.getBoundingClientRect();
        const point = [rect.x + rect.width / 2, rect.y + rect.height / 2];
        if (button.contains(document.elementFromPoint(...point))) return point;
      });
      const point = await skip.jsonValue();
      if (Array.isArray(point)) await page.touchscreen.tap(...point);
    }
    await tap('.gs-mobile[open] [data-act="skip"]');
    await tap('.gs-walk');
    await page.waitForFunction(() => pf6.walk, null, { timeout:10000 });
    await page.evaluate(() => {
      const { calls, triangles } = __ctx.renderer.info.render;
      pf6.firstWalk = { calls, triangles, colliders:__ctx.world.colliders.length };
    });
    if (process.env.PF_STILLS) await shot('walk');
    const start = await page.evaluate(() => __ctx.player.position.z);
    await page.keyboard.down('KeyW');
    await page.waitForFunction(z => Math.abs(__ctx.player.position.z - z) > .15, start);
    await page.keyboard.up('KeyW');
    await page.evaluate(z => { pf6.moved = Math.abs(__ctx.player.position.z - z); }, start);
    await page.waitForTimeout(1000);
    await shot('moving');
    await save();
    if (process.env.PF_PROFILE) {
      const {profile} = await cdp.send('Profiler.stop');
      writeFileSync(output+'/profile.json',JSON.stringify(profile));
    }
    if (process.env.PF_SETTLE) {
      await page.waitForFunction(() => {
        const scene = __ctx.scene;
        return ['her','him'].every(who => scene.getObjectByName('character').getObjectByName(who).getObjectByName('Face')) &&
          scene.getObjectByName('house_01/glb') && scene.getObjectByName('memory-0');
      }, null, { timeout:150000 });
      await page.waitForTimeout(1200);
      await shot('detailed');
      await page.evaluate(() => {
        pf6.detailed = performance.now();
        pf6.detail = { colliders:__ctx.world.colliders.length, prints:__ctx.interactive.filter(mesh => /^memory-/.test(mesh.name)).length };
      });
    }
  } finally { await save(); }
} finally {
  clearInterval(ticker);
  await browser.close();
  server.close();
}
