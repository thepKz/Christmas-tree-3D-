const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const dist = path.resolve(process.argv[2] || 'dist');
const output = path.join(__dirname, 'renders');
const width = 1280, height = 720;

async function visit(browser) {
  const page = await browser.newPage({viewport:{width,height}, serviceWorkers:'block'});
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
    for (const root of [dist, path.resolve('public')]) {
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
      const contentType = file.endsWith('.glb') ? 'model/gltf-binary' : undefined;
      if (route.request().method() === 'HEAD') return route.fulfill({contentType, body:''});
      return route.fulfill({path:file, contentType});
    }
    return route.fulfill({status:404, body:''});
  });
  await page.goto('http://127.0.0.1:7845/?debug=1&tier=2', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, {timeout:90000});
  await page.locator('.gs-start').click();
  await page.waitForFunction(() => __ctx.uniforms.uReveal.value > .99);
  phase = 'walk';
  await page.locator('.gs-walk').click();
  await page.waitForFunction(() => __ctx.player?.active);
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
    const prompt=page.locator('.village-door');
    await prompt.waitFor();
    await page.keyboard.press('e');
    await page.waitForFunction(inside=>document.querySelector('.village-curtain').hidden && __ctx.scene.getObjectByName('village').visible!==inside,inside);
    await page.waitForTimeout(190);
  };
  for (const [label, east, south, bearing, pitch] of [
    ['02',13.548,13.548,45,.088], ['03',18.655,6.423,71,.074], ['05',13.725,-13.725,135,.092],
    ['06',6.563,-19.062,161,-.477], ['08',-1.4444,-32.31,180,-.127],
  ]) {
    phase = label;
    const yaw = bearing*Math.PI/180;
    await page.evaluate(({east, south, yaw}) => {
      const {player, world} = __ctx;
      const across = east-1.35*Math.sin(yaw), along = south-1.35*Math.cos(yaw);
      player.position.set(across, world.groundHeight(across, along), along);
      player.velocity.setScalar(0);
    }, {east, south, yaw});
    console.log('Porch', label);
    await page.locator('.village-door').waitFor();
    await page.evaluate(() => {
      window.exterior = [...__ctx.world.colliders];
      window.terrain = __ctx.world.groundHeight;
    });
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
    if (label === '06') await page.evaluate(name => {
      const {scene, player} = __ctx;
      const door = scene.getObjectByName(name).getObjectByName('exit_door');
      player.position.lerp(door.getWorldPosition(player.position.clone()), .36);
      player.velocity.setScalar(0);
    }, name);
    await orbit(pose.yaw, pitch);
    await page.mouse.move(0,0);
    await page.waitForTimeout(480);
    await page.screenshot({type:'jpeg', quality:94, path:path.join(output, label+'-web.jpg')});
    if (label === '06') await page.evaluate(name => {
      const {scene, player} = __ctx;
      scene.getObjectByName(name).getObjectByName('spawn_in').getWorldPosition(player.position);
      player.velocity.setScalar(0);
    }, name);
    await orbit(pose.yaw+Math.PI,.09);
    await page.keyboard.down('w');
    try { await page.locator('.village-door').waitFor({timeout:4000}); }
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
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PW_EXE, headless:true,
    args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
  try { await visit(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
