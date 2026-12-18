import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [label, outDir = 'dist'] = process.argv.slice(2);
assert.match(label, /^[\w-]+$/);
const folder = `assets-src/PF-perf/r14/${label}`;
mkdirSync(folder, { recursive:true });
const viewport = { width:844, height:390 };
const phones = [
  ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1', 4],
  ['android', 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 8],
  ['low', 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36', 4],
];

function observe(breakdown) {
  const { renderer, scene, camera, quality, canvas } = window.__ctx;
  const gl = renderer.getContext();
  const render = renderer.render;
  const draws = [];
  if (breakdown) {
    const submit = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (eye, world, geometry, material, mesh, group) {
      const { calls, triangles } = renderer.info.render;
      submit.call(this,eye,world,geometry,material,mesh,group);
      const path = [];
      for (let part = mesh; part; part = part.parent) if (part.name) path.unshift(part.name);
      draws.push([path.join('/') || material.name || mesh.type, renderer.info.render.calls - calls,
        renderer.info.render.triangles - triangles, material.isOutline || false]);
    };
  }
  window.framing = null;
  renderer.render = function (root, eye) {
    if (root === scene && eye === camera) {
      draws.length = 0;
      const pose = window.framing;
      if (pose) {
        camera.position.fromArray(pose.eye);
        camera.lookAt(...pose.aim);
        camera.zoom = 1;
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
      }
      const target = renderer.getRenderTarget();
      const proxies = scene.children.filter(child => child.name === 'Snow globe');
      const cast = scene.getObjectByName('character');
      const outlines = cast.children.flatMap(actor => actor.skins ?? []).flatMap(mesh => mesh.material)
        .filter(pass => pass.isOutline && pass.visible).length;
      window.frame = {
        tier:quality.tier, scale:quality.scale, dpr:renderer.getPixelRatio(),
        canvas:[canvas.width,canvas.height], buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        color:[target?.width,target?.height], proxies:proxies.length, visible:proxies.filter(child => child.visible).length,
        camera:camera.position.toArray(), fov:camera.fov, outlines, draws:breakdown ? draws : undefined,
      };
    }
    return render.call(renderer, root, eye);
  };
}

async function run(browser, url, [name, userAgent, cores]) {
  const page = await browser.newPage({ viewport, screen:viewport, isMobile:true, hasTouch:true,
    locale:'vi-VN', deviceScaleFactor:3, userAgent, serviceWorkers:'block' });
  page.setDefaultTimeout(60000);
  const cdp = await page.context().newCDPSession(page);
  const data = { name, userAgent, chromium:browser.version(), shots:{}, errors:[] };
  const output = `${folder}/${name}`;
  page.on('pageerror', error => data.errors.push(error.message));
  page.on('console', msg => {
    if (msg.type() === 'error' || /\[boot\].*(skip|fail)|INVALID_|WebGL:.*error/i.test(msg.text())) data.errors.push(msg.text().slice(0,200));
  });
  let device;
  async function shoot(view, pose = null) {
    await page.evaluate(value => { window.framing = value; }, pose);
    await page.waitForTimeout(700);
    const frame = data.shots[view] = await page.evaluate(() => ({...window.frame,
      calls:__ctx.renderer.info.render.calls, triangles:__ctx.renderer.info.render.triangles,
      error:__ctx.renderer.getContext().getError() }));
    const image = await page.screenshot({ scale:'device' });
    await sharp(image).webp({quality:94}).toFile(`${output}-${view}.webp`);
    console.log(name, view, frame.tier, frame.scale, frame.dpr, frame.color, frame.proxies, frame.calls, frame.triangles);
    assert.deepEqual(frame.color, frame.buffer);
    assert.deepEqual(frame.canvas, frame.buffer);
    assert.equal(frame.error, 0);
    if (pose) assert.deepEqual(frame.camera, pose.eye);
    if (label !== 'before') {
      assert(frame.scale >= .75 && frame.dpr >= device.dpr * .75);
      if (name !== 'low') {
        assert(frame.tier >= 1);
        assert.equal(frame.proxies, 0);
      }
    }
  }
  try {
    await cdp.send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency:cores });
    await cdp.send('Network.enable');
    const network = {offline:false, downloadThroughput:-1, uploadThroughput:-1};
    await cdp.send('Network.emulateNetworkConditions', {...network, latency:190});
    await page.goto(url+'?debug=perf', {waitUntil:'domcontentloaded'});
    await cdp.send('Network.emulateNetworkConditions', {...network, latency:0});
    await page.locator('[data-j]').waitFor();
    await page.keyboard.press('Control+Shift+d');
    device = data.device = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      return { viewport:[innerWidth,innerHeight], dpr:devicePixelRatio, cores:navigator.hardwareConcurrency,
        memory:navigator.deviceMemory, latency:Math.round(nav.responseStart-nav.requestStart),
        pack:!!document.querySelector('#plaza-pack'), tier:__ctx.quality.tier };
    });
    console.log(name, device);
    assert(device.pack);
    assert.deepEqual(device.viewport,[844,390]);
    assert.equal(device.dpr,3);
    await page.locator('.gs-envelope').tap();
    await page.locator('.gs-mobile[open] :is([data-act=install],[data-act=skip]):visible').first().tap();
    await page.locator('.gs-walk').tap();
    await page.waitForFunction(() => {
      const { scene, player } = window.__ctx;
      return player?.active && scene.getObjectByName('santa')?.children.length &&
        !scene.getObjectByName('village')?.userData.preview &&
        scene.getObjectByName('character').children.filter(actor => actor.getObjectByName('J_Bip_C_Head')).length === 2;
    });
    await page.waitForTimeout(3600);
    await page.evaluate(observe,!!process.env.PF_DRAWS);
    await shoot('walk');
    await page.evaluate(() => __ctx.canvas.dispatchEvent(new WheelEvent('wheel',{ deltaY:-120 })));
    await page.waitForTimeout(1900);
    await shoot('portrait');
    await page.evaluate(() => __ctx.emit('mode:change',{ mode:'story' }));
    await shoot('wide', { eye:[0,3.9,17.4], aim:[0,4.55,0], fov:44 });
    await shoot('sign', { eye:[3.7,1.55,5.45], aim:[4.35,1,1.37], fov:39 });
    await page.evaluate(() => {
      window.framing = null;
      __ctx.emit('mode:change',{ mode:'walk' });
    });
    await page.waitForFunction(() => __ctx.player.active);
    await page.keyboard.down('s');
    await page.waitForFunction(() => __ctx.player.anim === 'walk');
    await shoot('motion');
    await page.keyboard.up('s');
    if (name === 'low' && label !== 'before') {
      assert.equal(data.shots.motion.tier,0);
      assert(data.shots.motion.visible > 0);
      assert(data.shots.motion.outlines < data.shots.portrait.outlines);
    }
    assert.deepEqual(data.errors,[]);
  } catch (error) {
    console.error(data.errors, await page.locator('body').innerText().then(text => text.slice(0,320)));
    await page.screenshot({ path:output+'-error.jpg', scale:'css' });
    throw error;
  } finally {
    writeFileSync(output+'.json', JSON.stringify(data,null,2)+'\n');
    await page.close();
  }
}

const server = await preview({ build:{ outDir }, preview:{ host:'127.0.0.1',port:5294,strictPort:true } });
try {
  const browser = await chromium.launch({ executablePath:process.env.QA_CHROME });
  try {
    for (const device of phones) await run(browser,server.resolvedUrls.local[0],device);
  } finally { await browser.close(); }
} finally { await server.close(); }
