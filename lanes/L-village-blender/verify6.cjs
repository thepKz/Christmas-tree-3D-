const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const dist = path.resolve(process.argv[2] || 'dist');
const output = path.join(__dirname, 'renders', 'r6');
fs.mkdirSync(output, {recursive:true});
const door = '.winter-prompt[data-kind=door]';
const width = 667, height = 375;

async function visit(browser) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:true, isMobile:true, deviceScaleFactor:1, serviceWorkers:'block'});
  const errors = [];
  let phase = 'startup';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (/GL_INVALID|WebGLProgram:|CONTEXT_LOST|\[gltf\] failed/.test(message.text())) {
      const issue = phase + ': ' + message.text().slice(0,300);
      console.error(issue);
      errors.push(issue);
    }
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:7845') return route.abort();
    const relative = '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.resolve(dist, relative);
    if (file.startsWith(dist + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const contentType = file.endsWith('.glb') ? 'model/gltf-binary' : undefined;
      if (route.request().method() === 'HEAD') return route.fulfill({contentType, body:''});
      return route.fulfill({path:file, contentType});
    }
    return route.fulfill({status:404, body:''});
  });
  await page.goto('http://127.0.0.1:7845/?debug=1&tier=1', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, {timeout:90000});
  await page.evaluate(async () => {
    for (let frame=0; frame<90; frame++) await new Promise(requestAnimationFrame);
  });
  await page.locator('.gs-start').tap({timeout:90000});
  await page.waitForFunction(() => __ctx.uniforms.uReveal.value > .99, null, {timeout:90000});
  phase = 'walk';
  await page.locator('.gs-mobile[open] [data-act=skip]').tap();
  await page.locator('.gs-walk').tap();
  await page.waitForFunction(() => __ctx.player?.active && __ctx.world.colliders.length >= 355);
  console.log('Chromium', browser.version(), width, height);
  await page.evaluate(() => {
    window.houseEvents = [];
    for (const event of ['world:enter','world:exit']) __ctx.bus.addEventListener(event, entry => houseEvents.push(event+entry.detail.house));
  });
  const orbit = async (yaw,pitch=.177)=>{
    const delta = await page.evaluate(({yaw,pitch})=>{
      const {camera} = __ctx;
      const view=camera.getWorldDirection(camera.position.clone());
      const angle=Math.atan2(view.x,view.z)-yaw;
      return [Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))/.0054),Math.round((-Math.asin(view.y)-pitch)/.0045)];
    },{yaw,pitch});
    const startX=Math.round(width*.57),startY=Math.round(height*.39);
    await page.mouse.move(startX,startY);
    await page.mouse.down();
    await page.mouse.move(startX+delta[0],startY+delta[1],{steps:4});
    await page.mouse.up();
    await page.waitForTimeout(390);
  };
  const interact = async inside=>{
    const prompt=page.locator(door);
    await prompt.waitFor();
    if (inside) await page.evaluate(() => {
      window.exterior = [...__ctx.world.colliders];
      window.terrain = __ctx.world.groundHeight;
    });
    await prompt.tap();
    await page.waitForFunction(inside=>document.querySelector('.village-curtain').hidden && __ctx.scene.getObjectByName('village').visible!==inside,inside);
    await page.waitForTimeout(190);
  };
  const rooms = [
    ['01',19,5.8,.137,.395], ['02',45,6.7,.157,.806], ['03',71,6.5,.122,-.538], ['04',109,5.3,.027,.294],
    ['05',135,6.2,.091,-.367], ['06',161,5.9,-.056,.18], ['07',199,7.3,.106,.312], ['08',180,11.2,-.239,0],
  ];
  for (const [label, bearing, depth, pitch, turn] of rooms) {
    phase = label;
    const yaw = bearing*Math.PI/180;
    const radius = (bearing === 45 ? 22.6 : 23.2) - depth/2 - (label === '03' ? .22 : .09) - 1.35;
    const east = label === '08' ? -1.4444 : radius*Math.sin(yaw);
    const south = label === '08' ? -30.96 : radius*Math.cos(yaw);
    await page.evaluate(({east, south}) => {
      const {player, world} = __ctx;
      player.position.set(east, world.groundHeight(east, south), south);
      player.velocity.setScalar(0);
    }, {east, south});
    console.log('Porch', label);
    await interact(true);
    const name = 'interior_'+label;
    await page.waitForFunction(name => !!__ctx.scene.getObjectByName(name)?.getObjectByName('spawn_in'), name);
    const pose = await page.evaluate(name => {
      const {scene, world, player} = __ctx;
      const group = scene.getObjectByName(name);
      const direction = group.getWorldDirection(group.position.clone()).negate();
      const file = performance.getEntriesByType('resource').find(entry => entry.name.endsWith('/'+name+'.glb') && entry.decodedBodySize);
      const spawn = group.getObjectByName('spawn_in');
      return {yaw:Math.atan2(direction.x, direction.z), status:file?.responseStatus, bytes:file?.decodedBodySize,
        mount:spawn.userData.mount, distance:player.position.distanceTo(spawn.getWorldPosition(direction)), boxes:world.colliders.length,
        prints:group.getObjectsByProperty('name','memory-print').length};
    }, name);
    console.log(name, JSON.stringify(pose));
    assert.equal(pose.mount,'spawn');
    assert.equal(pose.status,200);
    assert.equal(pose.bytes,fs.statSync('public/models/village/'+name+'.glb').size);
    assert.ok(pose.distance < .03 && pose.boxes >= 4);
    await page.waitForFunction(({name, expected}) => __ctx.scene.getObjectByName(name)
      .getObjectsByProperty('name','memory-print').length === expected, {name, expected:label === '06' ? 5 : 2});
    await orbit(pose.yaw+turn, pitch);
    const flicker = await page.evaluate(async name => {
      const root = __ctx.scene.getObjectByName(name);
      const lamp = root.getObjectByName('fire_hearth').children.find(item => item.isPointLight);
      const values = [];
      for (let index=0;index<12;index++) {
        await new Promise(requestAnimationFrame);
        values.push(lamp.intensity);
      }
      return [Math.min(...values),Math.max(...values)];
    }, name);
    console.log('Fire', label, flicker);
    assert.ok(flicker[0] > 0 && flicker[1]-flicker[0] > .001);
    await page.mouse.move(0,0);
    await page.waitForTimeout(480);
    await page.screenshot({type:'jpeg', quality:94, path:path.join(output, label+'-web.jpg')});
    await orbit(pose.yaw+Math.PI,.09);
    await page.keyboard.down('w');
    try { await page.locator(door).waitFor({timeout:8000}); }
    finally { await page.keyboard.up('w'); }
    await interact(false);
    const result = await page.evaluate(() => {
      const {world, scene} = __ctx;
      const restored = world.groundHeight === terrain && world.colliders.length === exterior.length && world.colliders.every((entry,index) => entry === exterior[index]);
      return {restored, events:houseEvents.slice(-2), visible:scene.getObjectByName('village').visible,
        terrainReset:world.groundHeight === terrain, before:exterior.length, after:world.colliders.length,
        firstMismatch:world.colliders.findIndex((entry,index) => entry !== exterior[index])};
    });
    assert.deepEqual(result.events,['world:enterhouse_'+label,'world:exithouse_'+label]);
    console.log('Back', label, JSON.stringify(result));
    assert.ok(result.restored && result.visible);
  }
  assert.deepEqual(errors, []);
  console.log('Verified', rooms.length, 'rooms');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PW_EXE, headless:true,
    args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
  try { await visit(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
