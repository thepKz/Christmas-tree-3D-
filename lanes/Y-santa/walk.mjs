import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

async function studyTeam(page, directory, width) {
  for (const [name,phase] of [['nuzzle',12.3],['nose',15.39]]) {
    await page.waitForFunction(start => {
      const time = window.__ctx.uniforms.uTime.value%18;
      return time>=start && time<start+.34;
    },phase,{timeout:65000});
    const frame = await page.evaluate(() => {
      const { scene,renderer,camera } = window.__ctx;
      const study = camera.clone();
      study.fov = 35;
      study.updateProjectionMatrix();
      study.position.set(-7.05,1.42,-3.03);
      study.lookAt(-7.05,1.23,-.77);
      renderer.render(scene.getObjectByName('santa'),study);
      return renderer.domElement.toDataURL('image/jpeg',.96);
    });
    await writeFile(directory+'/'+width+'-'+name+'.jpg',Buffer.from(frame.split(',')[1],'base64'));
  }
}

export async function capture(browser, url, tier, directory, baseline = false) {
  const viewport = tier === 2 ? {width:1366,height:768} : {width:667,height:375};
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
      items:santa?.userData.inventory?.length,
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
    const meet = page.locator('.noel-meet');
    const dialog = page.locator('.noel-talk');
    await meet.waitFor({state:'visible'});
    const walkSeconds = +((await clock())-start).toFixed(3);
    assert.ok(walkSeconds>0 && walkSeconds<10);
    const frames = {};
    async function record(name,target) {
      if (target) await until(target-.02);
      frames[name] = await state();
      await shot(name);
    }
    async function drag(horizontal,vertical) {
      const left = Math.floor(viewport.width*.64), top = Math.floor(viewport.height*.42);
      await page.mouse.move(left,top);
      await page.mouse.down();
      await page.mouse.move(left+horizontal,top+vertical,{steps:4});
      await page.mouse.up();
    }
    await record('prompt',await clock()+.61);
    const activate = async () => tier === 2 ? page.keyboard.press('g') : meet.tap();
    await activate();
    await dialog.waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await meet.waitFor({state:'visible'});
    if (tier === 2) {
      await drag(-59,0);
      await page.mouse.wheel(0,-226);
    }
    await activate();
    const lines = [];
    const name = await page.evaluate(()=>window.__ctx.config.herName);
    for (let line=1;line<=3;line++) {
      await dialog.waitFor({state:'visible'});
      await page.waitForTimeout(375);
      const text = await dialog.locator('p').innerText();
      assert.ok(text && !/[\u00b7\u2014]/u.test(text));
      if (line === 1) assert.ok(text.includes(name));
      assert.ok(await dialog.locator('img').evaluate(image=>image.naturalWidth>=140));
      assert.ok(await dialog.evaluate(panel=>panel.scrollHeight<=panel.clientHeight && panel.scrollWidth<=panel.clientWidth));
      lines.push(text);
      await record('talk'+line);
      const next = dialog.getByRole('button',{name:line === 3 ? 'Nhận quà' : 'Tiếp'});
      if (tier === 2) await next.press('Enter');
      else await next.tap();
    }
    assert.equal(new Set(lines).size,3);
    await dialog.waitFor({state:'hidden'});
    const accept = await clock();
    await record('give',accept+.74);
    await record('gift',accept+1.84);
    const {gift,hand} = frames.gift;
    assert.ok(gift && hand && Math.hypot(...gift.map((value,index)=>value-hand[index])) < .17);
    await record('lift',accept+2.67);
    await record('bag',accept+3.55);
    assert.equal(frames.bag.items,1);
    const overlaps = await page.locator('.noel-pocket').evaluate(pocket=>{
      const regions = [...pocket.children].map(element=>element.getBoundingClientRect());
      return [...document.querySelectorAll('button')].filter(control=>{
        if (!control.checkVisibility({opacityProperty:true,visibilityProperty:true})) return false;
        const button = control.getBoundingClientRect();
        return regions.some(bounds=>button.right > bounds.left && button.left < bounds.right &&
          button.bottom > bounds.top && button.top < bounds.bottom);
      }).map(control=>[control.className,control.getBoundingClientRect().toJSON()]);
    });
    assert.deepEqual(overlaps,[],'inventory must not cover visible controls: '+JSON.stringify(overlaps));
    assert.equal(await page.locator('.noel-pocket span').innerText(),'Đã cất vào túi quà');
    await record('wave',accept+4.27);
    if (tier === 2) await page.mouse.wheel(0,226);
    await page.waitForFunction(()=>window.__ctx.scene.getObjectByName('santa').getObjectByName('Ánh sao').material.uniforms.flight.value);
    const launch = (await state()).birth;
    await drag(0,68);
    await record('takeoff',launch+1.53);
    await record('orbit',launch+2.18);
    assert.equal(frames.orbit.colliders,0);
    await until(launch+11.57);
    await drag(40,-18);
    await page.mouse.wheel(0,610);
    await record('moon',launch+13.7);
    assert.ok(frames.moon.gap<.6 && frames.orbit.coach[1]>4);
    await until(launch+18.1);
    const departed = await state();
    assert.equal(departed.colliders,0);
    assert.equal(departed.items,1);
    assert.ok(!await meet.isVisible());
    await page.locator('.walk-icon[data-role="letter"]').click();
    await page.locator('.gs-skip').click();
    await page.locator('.gs-wish').click();
    await page.waitForFunction(()=>window.__ctx.scene.getObjectByName('santa').getObjectByName('Ánh sao').material.uniforms.flight.value);
    const finale = (await state()).birth;
    assert.ok(finale>launch+18);
    await record('finale',finale+13.7);
    assert.ok(frames.finale.gap<.6);
    await until(finale+18.1);
    const landed = await state();
    assert.deepEqual(landed.coach,spawn.coach);
    assert.equal(landed.colliders,spawn.colliders);
    assert.equal(requested.length,6);
    await studyTeam(page,directory,viewport.width);
    assert.deepEqual(errors,[]);
    return {tier,viewport,assets,walkSeconds,spawn,frames,landed,errors,warnings};
  } catch (error) {
    console.error({tier,errors,warnings,requested,frame:await state().catch(()=>null)});
    await shot('error');
    throw error;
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
    for (const tier of [1,2]) console.log(JSON.stringify(await capture(browser,'http://127.0.0.1:48927/',tier,'lanes/Y-santa/renders/r3')));
  } finally {
    await browser.close();
    await server.close();
  }
}
