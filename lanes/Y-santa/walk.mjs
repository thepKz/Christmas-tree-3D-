import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

export async function capture(browser, url, tier, directory, baseline = false) {
  const viewport = tier === 2 ? {width:1366,height:768} : {width:844,height:390};
  const page = await browser.newPage({viewport, isMobile:tier !== 2, hasTouch:tier !== 2});
  const errors = [], warnings = {}, requested = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    const value = message.text().replace(/WebGL-0x[0-9a-f]+/gi,'WebGL');
    if (message.type() === 'warning') warnings[value] = (warnings[value] ?? 0)+1;
    if (message.type() === 'error') errors.push(value);
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + new URL(response.url()).pathname);
  });
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/models/santa/') || path.includes('/assets/visit-')) requested.push(path);
  });
  const shot = name => page.screenshot({path:directory + '/' + viewport.width + '-' + name + '.jpg',quality:94});
  const clock = () => page.evaluate(() => window.__ctx.uniforms.uTime.value);
  const until = time => page.waitForFunction(target => window.__ctx.uniforms.uTime.value >= target,time);
  const state = () => page.evaluate(() => {
    const {camera,player,scene,world,renderer,uniforms} = window.__ctx;
    const santa = scene.getObjectByName('santa');
    const coach = santa?.getObjectByName('Xe trượt tuyết');
    const gift = santa?.getObjectByName('Quà Noel');
    const sparks = santa?.getObjectByName('Ánh sao');
    const hand = player && scene.getObjectByName('character').getObjectByName(player.character).getObjectByName('leftHand');
    const vec = point => point?.toArray().map(value=>+value.toFixed(3));
    let gap;
    if (sparks?.material.uniforms.flight.value) {
      let moon;
      scene.traverse(object=>{ moon ??= object.material?.uniforms?.moonDirection?.value; });
      const centre = coach.localToWorld(coach.position.clone().set(0,.94,2.15));
      gap = +(centre.sub(camera.position).angleTo(moon)*180/Math.PI).toFixed(3);
    }
    const {calls, triangles} = renderer.info.render;
    return {time:+uniforms.uTime.value.toFixed(3), player:vec(player?.position), camera:vec(camera.position),
      gift:gift?.visible ? vec(gift.position) : null, hand:hand && vec(hand.getWorldPosition(camera.position.clone())),
      coach:vec(coach?.position), birth:sparks?.material.uniforms.birth.value, trail:sparks?.material.uniforms.trail.value,
      colliders:world.colliders.filter(item=>item.tag==='santa').length, gap, calls, triangles};
  });
  try {
    await page.goto(url+'?debug&tier='+tier,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='1');
    await page.locator('.gs-start').click();
    if (tier !== 2) await page.locator('.gs-mobile[open] [data-act="skip"]').click({timeout:14000});
    await page.locator('.gs-walk').waitFor({state:'visible'});
    assert.deepEqual(requested,[]);
    await page.locator('.gs-walk').click();
    await page.waitForFunction(control=>window.__ctx.player?.active && (control || !!window.__ctx.scene.getObjectByName('santa')?.children.length),baseline);
    await page.waitForTimeout(500);
    const spawn = await state();
    assert.deepEqual([...spawn.player],[0,0,7]);
    if (baseline) {
      await page.waitForTimeout(5000);
      return {tier,spawn,errors,warnings};
    }
    assert.equal(spawn.trail,true);
    assert.equal(spawn.colliders,12);
    const assets = await page.evaluate(()=>performance.getEntriesByType('resource')
      .filter(entry=>entry.name.includes('/models/santa/') || entry.name.includes('/assets/visit-'))
      .map(entry=>[entry.name.split('/').pop(),entry.encodedBodySize,entry.decodedBodySize]));
    assert.equal(assets.length,6);
    assert.equal(assets.filter(([file])=>file.endsWith('_lod1.glb')).length,tier===2 ? 0 : 3);
    const start = await clock();
    await Promise.all([page.keyboard.down('a'),page.keyboard.down('w')]);
    try {
      await page.waitForFunction(()=>window.__ctx.player.position.x < -1.3);
      await shot('approach');
      await page.waitForFunction(()=>window.__ctx.player.position.x < -3.29);
    } finally {
      await Promise.all([page.keyboard.up('w'),page.keyboard.up('a')]);
    }
    const greet = (await state()).birth - 3.68;
    const walkSeconds = +(greet-start).toFixed(3);
    assert.ok(walkSeconds>0 && walkSeconds<10);
    const frames = {};
    async function record(name,target) {
      await until(target-.02);
      frames[name] = await state();
      await shot(name);
    }
    await record('wave',greet+1.18);
    await record('give',greet+4.22);
    await record('gift',greet+5.77);
    const {gift,hand} = frames.gift;
    assert.ok(gift && hand && Math.hypot(...gift.map((value,index)=>value-hand[index])) < .17);
    await page.locator('.walk-icon[data-role="letter"]').click();
    await page.locator('.gs-skip').click();
    await page.locator('.gs-wish').click();
    await page.waitForFunction(()=>window.__ctx.scene.getObjectByName('santa').getObjectByName('Ánh sao').material.uniforms.flight.value);
    const launch = (await state()).birth;
    await record('orbit',launch+5.18);
    await record('moon',launch+13.7);
    assert.ok(frames.moon.gap<.6 && frames.orbit.coach[1]>4);
    assert.equal(frames.moon.colliders,0);
    await until(launch+18.1);
    const landed = await state();
    assert.deepEqual(landed.coach,spawn.coach);
    assert.equal(landed.colliders,spawn.colliders);
    assert.equal(requested.length,6);
    assert.deepEqual(errors,[]);
    return {tier,viewport,assets,walkSeconds,spawn,frames,landed,errors,warnings};
  } finally {
    await page.context().close();
  }
}

if (import.meta.main) {
  const { preview } = await import('vite');
  const {chromium} = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH, args:['--enable-gpu']});
  const server = await preview({preview:{host:'127.0.0.1',port:48927,strictPort:true}});
  try {
    for (const tier of [1,2]) console.log(JSON.stringify(await capture(browser,'http://127.0.0.1:48927/',tier,'lanes/Y-santa/renders')));
  } finally {
    await browser.close();
    await server.close();
  }
}
