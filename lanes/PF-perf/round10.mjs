import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [label, outDir = 'dist', ...rates] = process.argv.slice(2);
assert.match(label, /^[\w-]+$/);
const directory = 'assets-src/PF-perf/r10/' + label;
mkdirSync(directory, { recursive:true });
const iphone = !!process.env.PF_IPHONE;
const viewport = iphone ? { width:844, height:390 } : { width:667, height:375 };
const route = [
  [5.7,5.6], [7.8,0], [5.5,-5.5], [0,-7.6], [-5.5,-5.5], [-9,-1], [-10,5],
  [-10.5,9], [-12,12], [-12,14.6], [-14.7,14.7], [-14.8,12], [-9.6,9.6], [-9.55,7.7], [-7,6.7], [-4,5.5], [0,7],
];

async function measure(points) {
  const { renderer, player, camera, canvas, scene } = window.__ctx;
  const zone = document.querySelector('.walk-zone');
  const gl = renderer.getContext();
  const reset = renderer.info.reset;
  const query = gl.getQueryParameter;
  const times = [], calls = [], triangles = [], gpu = [], reached = [];
  const snapshot = () => ({ feet:player.position.toArray(), camera:camera.position.toArray(), fov:camera.fov,
    actors:scene.getObjectByName('character').children.filter(child => child.visible).map(child => child.name) });
  const pointer = (element, type, clientX, clientY) => element.dispatchEvent(new PointerEvent('pointer' + type,
    { pointerId:element === zone ? 8 : 9, pointerType:'touch', clientX, clientY, button:0, bubbles:true }));
  const from = snapshot();
  const trace = window.pfTrace;
  let last = 0, previous = -1;
  gl.getQueryParameter = function (handle, param) {
    const result = query.call(this, handle, param);
    if (param === gl.QUERY_RESULT) gpu.push(result / 1e6);
    return result;
  };
  renderer.info.reset = function () {
    const now = performance.now();
    trace?.begin(now);
    if (last) {
      times.push(now - last);
      calls.push(renderer.info.render.calls);
      triangles.push(renderer.info.render.triangles);
    }
    last = now;
    reset.call(this);
  };
  if (points) {
    pointer(zone, 'down', 85, 260);
    pointer(canvas, 'down', 450, 180);
  }
  let yaw = Math.PI, offset = 450, step = 0, started = performance.now();
  while (points ? step < points.length : times.length < 220) {
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (!points || previous === last) continue;
    previous = last;
    const [east, south] = points[step];
    const feet = player.position;
    if (performance.now() - started > 9000) throw Error('Stuck on leg ' + step + ': ' + feet.toArray());
    if (Math.hypot(east-feet.x, south-feet.z) < .38) {
      reached.push([times.length, +feet.x.toFixed(2), +feet.z.toFixed(2)]);
      step++;
      started = performance.now();
      continue;
    }
    const market = step >= 6 && step <= 10;
    const target = Math.atan2((market ? -16 : 0)-feet.x, (market ? 16 : 0)-feet.z);
    const turn = Math.atan2(Math.sin(target-yaw), Math.cos(target-yaw));
    yaw += turn;
    offset -= turn / .0054;
    pointer(canvas, 'move', offset, 180);
    const view = Math.atan2(feet.x-camera.position.x, feet.z-camera.position.z);
    const angle = view - Math.atan2(east-feet.x, south-feet.z);
    pointer(zone, 'move', 85 + 32*Math.sin(angle), 260 - 32*Math.cos(angle));
  }
  renderer.info.reset = reset;
  gl.getQueryParameter = query;
  if (points) {
    pointer(zone, 'up', 85, 260);
    pointer(canvas, 'up', offset, 180);
  }
  const toggle = () => dispatchEvent(new KeyboardEvent('keydown', { code:'KeyD', ctrlKey:true, shiftKey:true }));
  toggle();
  document.querySelector('[data-j]').click();
  toggle();
  return { times, calls, triangles, gpu, from, to:snapshot(), reached };
}

function summarize({ times, calls, triangles, gpu }) {
  const pct = (values, fraction = .5) => values.length ?
    +values.toSorted((left,right) => left-right)[Math.floor(values.length*fraction)].toFixed(3) : null;
  const ms = times.reduce((sum, value) => sum + value, 0);
  return { frames:times.length, ms:Math.round(ms), p50:pct(times), p95:pct(times,.95),
    medianFps:+(1000/pct(times)).toFixed(2), fps:+(1000*times.length/ms).toFixed(2),
    over50:times.filter(value => value > 50).length, worst:+Math.max(...times).toFixed(2),
    calls:[pct(calls), Math.max(...calls)], triangles:[pct(triangles), Math.max(...triangles)], gpuMs:pct(gpu) };
}

async function run(browser, url, rate) {
  assert([1,4,6].includes(rate));
  const context = await browser.newContext({ viewport, screen:viewport, hasTouch:true, isMobile:true,
    deviceScaleFactor:iphone ? 3 : 2, locale:'vi-VN', serviceWorkers:'block',
    userAgent:iphone ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1' : undefined });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  const cdp = await context.newCDPSession(page);
  const prefix = directory + '/' + rate + 'x';
  const shot = name => page.screenshot({ path:prefix + '-' + name + '.jpg', quality:95 });
  const data = { rate, chromium:browser.version(), errors:[], spots:{} };
  const save = () => writeFileSync(prefix+'.json',JSON.stringify(data,null,2)+'\n');
  page.on('pageerror', error => data.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || /\[boot\]|\[gltf\]|\[VRM\]/.test(message.text())) data.errors.push(message.text().slice(0,180));
  });
  async function record(name, points = null) {
    const [message, sample] = await Promise.all([
      page.waitForEvent('console', { predicate:item => item.text().startsWith('[perf]') }),
      page.evaluate(measure, points),
    ]);
    const report = await message.args()[1].jsonValue();
    const { from, to, reached } = sample;
    const summary = summarize(sample);
    data.spots[name] = { summary, report, from, to, reached };
    writeFileSync(prefix+'-'+name+'.json',JSON.stringify(sample));
    console.log(rate, name, JSON.stringify(summary), report.cpu.totalMs, report.cpu.renderMs);
    save();
    assert.equal(report.cpu.count,220);
    if (points) assert.equal(reached.length,points.length);
    else assert(Math.hypot(...from.camera.map((value,index) => value-to.camera[index])) < .05, 'camera moved');
    if (name === 'tree') assert(from.actors.includes('her') && from.actors.includes('him'));
    if (name === 'close') assert(to.fov < 45);
  }
  const reset = () => page.evaluate(() => {
    __ctx.emit('mode:change',{ mode:'story' });
    __ctx.emit('mode:change',{ mode:'walk' });
  });
  try {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await page.goto(url+'?debug=perf'+(process.env.PF_TIER1 ? '&tier=1' : ''),{ waitUntil:'domcontentloaded' });
    await page.locator('[data-j]').waitFor();
    await page.keyboard.press('Control+Shift+d');
    for (const selector of ['.gs-envelope','.gs-mobile[open] [data-act=skip]','.gs-walk']) await page.locator(selector).tap();
    await page.waitForFunction(() => __ctx.player?.active && __ctx.scene.getObjectByName('santa')?.children.length);
    await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(4500);
    await page.keyboard.up('ShiftLeft');
    data.device = await page.evaluate(() => {
      const { renderer, canvas, quality } = __ctx;
      const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      const cast = __ctx.scene.getObjectByName('character');
      const bodies = cast.children.map(actor => {
        const meshes = [];
        const skins = new Set();
        actor.traverseVisible(mesh => {
          if (!mesh.isSkinnedMesh) return;
          skins.add(mesh.skeleton);
          meshes.push({ name:mesh.name, triangles:(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3 });
        });
        return { name:actor.name, meshes, palettes:skins.size };
      });
      const files = performance.getEntriesByType('resource').filter(item => item.name.endsWith('.vrm'))
        .map(item => new URL(item.name).pathname);
      return { bodies, files, gpu:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER), tier:quality.tier,
        nativeDpr:devicePixelRatio, dpr:renderer.getPixelRatio(), scale:quality.scale,
        width:innerWidth, height:innerHeight, buffer:[canvas.width, canvas.height], shadows:renderer.shadowMap.enabled };
    });
    console.log(rate, data.device);
    assert.equal(data.device.width,viewport.width);
    assert.equal(data.device.height,viewport.height);
    if (iphone || process.env.PF_TIER1) assert.equal(data.device.tier,1);
    for (const who of ['her','him']) {
      assert(data.device.files.some(path => path.endsWith('/'+who+'.vrm')));
      const body = data.device.bodies.find(actor => actor.name === who);
      const knit = body.meshes.find(mesh => mesh.name === 'WinterKnit');
      assert.equal(knit?.triangles,who === 'her' ? 1377 : 640);
      assert.equal(body.meshes.reduce((sum,mesh) => sum + mesh.triangles,0) - knit.triangles,who === 'her' ? 19584 : 17460);
    }
    if (process.env.PF_TRACE) {
      const { traceWalk } = await import('./trace12.mjs');
      await traceWalk(browser, page, prefix, () => record('walk',route));
      assert.deepEqual(data.errors,[]);
      data.complete = true;
      return;
    }
    await record('walk',route);
    if (process.env.PF_WALK_ONLY) {
      assert.deepEqual(data.errors,[]);
      data.complete = true;
      return;
    }
    await reset();
    await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(1800);
    await record('tree');
    await shot('tree');
    await page.evaluate(() => __ctx.canvas.dispatchEvent(new WheelEvent('wheel',{ deltaY:-120 })));
    await page.waitForTimeout(2400);
    await record('close');
    await shot('her');
    await page.evaluate(() => { __ctx.player.character = 'him'; });
    await page.waitForTimeout(800);
    await shot('him');
    await page.evaluate(() => { __ctx.player.character = 'her'; });
    await reset();
    for (const [name,east,south] of [['market',-16.3,18.5], ['santa',-4,5.5]]) {
      await page.evaluate(([east,south]) => __ctx.player.position.set(east,__ctx.world.groundHeight(east,south),south).toArray(),[east,south]);
      await page.waitForTimeout(1000);
      await shot(name);
    }
    assert.deepEqual(data.errors,[]);
    data.complete = true;
  } catch (error) {
    await shot('error').catch(() => {});
    console.error(data.errors,error);
    process.exitCode = 1;
  } finally {
    save();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate:1 });
    await context.close();
  }
}

const server = await preview({ build:{ outDir }, preview:{ host:'127.0.0.1',port:5287,strictPort:true } });
try {
  for (const rate of rates.length ? rates : [4,6]) {
    const browser = await chromium.launch({ executablePath:process.env.QA_CHROME });
    try { await run(browser,server.resolvedUrls.local[0],Number(rate)); }
    finally { await browser.close(); }
    if (process.exitCode) break;
  }
} finally { await server.close(); }
