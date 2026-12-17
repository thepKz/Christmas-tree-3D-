import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';
import { run, ready, enter, startWalk, shot } from '../../tests/e2e/harness.mjs';

const port = 5259;
const origin = `http://localhost:${port}`;
const directory = await mkdtemp(join(tmpdir(), 'gift-q9-'));
const server = createRoomServer({ directory, origin });
const names = ['carry', 'gift', 'stars', 'kiss'];
const snap = (page, name) => shot(page, 'q9-' + name);
async function choose(page, kind, capture = false) {
  await page.locator('.qs-together').tap();
  await page.locator('[data-action=more]').tap();
  if (capture) await snap(page, 'menu');
  const bounds = await page.locator('.qs-activities').evaluate(node => ({ overflow: node.scrollHeight - node.clientHeight,
    heights: [...node.querySelectorAll('button')].map(item => item.getBoundingClientRect().height) }));
  assert.ok(bounds.overflow <= 1 && bounds.heights.every(height => height >= 46), JSON.stringify(bounds));
  await page.locator('.qs-menu [data-action=' + kind + ']').tap();
}
async function setup(page, url) {
  page.setDefaultTimeout(18000);
  await ready(page, url);
  await enter(page, { mobile: true });
  await startWalk(page);
  await page.evaluate(() => {
    window.started = 0;
    new MutationObserver(() => {
      if (document.querySelector('.qs-stop')) window.started = __ctx.uniforms.uTime.value;
    }).observe(document.querySelector('.qs-detail'), {childList: true});
  });
}
async function moment(page, time) {
  await page.waitForFunction(min => window.started && __ctx.uniforms.uTime.value >= window.started + min, time);
}
async function sample(page) {
  return page.evaluate(() => {
    const get = name => __ctx.scene.getObjectByName('character').getObjectByName(name);
    const vec = vector => vector.toArray().map(value => +value.toFixed(3));
    const actor = name => {
      const body = get(name);
      const face = body.getObjectByName('Face');
      const head = body.getObjectByName('head');
      return { position: vec(body.position), head: vec(head.getWorldPosition(body.position.clone())),
        blink: face?.morphTargetInfluences?.[face?.morphTargetDictionary?.blinkLeft],
        blush: face?.material.uniforms?.blush?.value, visible: body.visible };
    };
    return { time: +(__ctx.uniforms.uTime.value - started).toFixed(3), position: vec(__ctx.player.position),
      her: actor('her'), him: actor('him'), camera: vec(__ctx.camera.position),
      sky: __ctx.scene.getObjectByName('Sao băng trên tuyết')?.parent.visible && __ctx.scene.getObjectByName('Sao băng trên tuyết').visible,
      box: __ctx.scene.getObjectByName('Ánh trăng đêm Noel')?.visible, note: document.querySelector('.qs-toast').textContent };
  });
}
const line = 'Bên nhau qua bao mùa tuyết nhé!';
function check(kind, pose) {
  assert(pose.her.visible && pose.him.visible);
  if (kind === 'carry') assert(pose.her.position[1] > pose.him.position[1] + .35);
  if (kind === 'gift') assert(pose.box && pose.note.length);
  if (kind === 'kiss') {
    for (const face of [pose.her, pose.him]) assert(face.blink > .98 && face.blush > .4, JSON.stringify(pose));
  }
  if (kind === 'stars') assert(pose.sky && pose.camera[1] > 1.75 && pose.her.head[1] < .35 && pose.him.head[1] < .35);
}
async function solo(open, data) {
  const page = await open(667,375);
  await setup(page, origin + '/?debug=perf');
  await snap(page,'near');
  assert(await page.locator('.walk-actions button:visible, .qs-together:visible, .qs-arc button:visible').count() <= 3);
  await choose(page, 'gift', true);
  await page.locator('.qs-toast').filter({hasText:'ông già Noel'}).waitFor();
  await page.evaluate(() => {
    __ctx.bus.addEventListener('inventory:add', event => { window.present = event.detail.id; }, {once:true});
    __ctx.player.position.set(-4.25, 0, 5.37);
  });
  await page.getByRole('button', {name:/Gặp ông già Noel/}).tap();
  for (let step = 0; step < 3; step++) await page.locator('.noel-next').tap();
  await page.waitForFunction(() => window.present === 'santa-moonlight');
  await snap(page,'inventory');
  await page.evaluate(() => __ctx.player.position.set(0,0,7));
  data.checks.push('santa');
  for (const kind of names) {
    await choose(page, kind);
    await page.locator('.qs-stop').waitFor();
    const steps = data[kind] = [];
    if (kind === 'carry') await page.keyboard.down('s');
    for (const time of kind === 'gift' ? [.9, 2.1, 3.8] : kind === 'kiss' ? [.85, 2, 4.75] : [1, 1.9, 3]) {
      await moment(page, time);
      steps.push(await sample(page));
      await snap(page, kind + '-' + steps.length);
    }
    if (kind === 'carry') await page.keyboard.up('s');
    if (kind === 'stars') {
      await moment(page, 6.05);
      const repeated = await sample(page);
      assert(repeated.sky);
      data.secondMeteor = repeated.time;
      await snap(page, 'stars-4');
    }
    check(kind, steps[kind === 'gift' ? 2 : 1]);
    if (kind === 'carry') {
      const speed = (steps[2].position[2] - steps[0].position[2]) / (steps[2].time - steps[0].time);
      assert(speed > .4 && speed <= 1.49, String(speed));
      data.speed = speed;
    }
    await page.locator('.qs-stop').tap();
    await page.locator('.qs-together').waitFor();
    data.checks.push(kind);
    assert.equal(await page.locator('.qs-stop').count(), 0);
  }
}
async function online(open, data) {
  const url = new URL(await invite(directory, origin));
  url.searchParams.set('debug','perf');
  const pages = [await open(667,375),await open(667,375)];
  await Promise.all(pages.map(page => setup(page, url.href)));
  const [her, him] = pages;
  await him.locator('.winter-menu').tap();
  await him.locator('button[data-role=him]').tap();
  await him.evaluate(() => __ctx.player.position.set(-.98,0,6.24));
  await Promise.all(pages.map(page => page.locator('.net-dot[data-state=connected]').waitFor({state:'attached'})));
  await Promise.all(pages.map(page => page.evaluate(value => {
    __ctx.config.gifts = [value];
    __ctx.bus.dispatchEvent(new CustomEvent('inventory:add', { detail: { id: 'santa-moonlight' } }));
  }, line)));
  for (const kind of names) {
    const lead = kind === 'gift' || kind === 'kiss' ? him : her;
    const other = lead === him ? her : him;
    await choose(lead,kind);
    if (kind === 'carry') await snap(other, 'invite');
    await other.locator('.qs-yes').tap();
    await Promise.all(pages.map(page => page.locator('.qs-stop').waitFor()));
    if (kind === 'carry') await him.keyboard.down('s');
    await Promise.all(pages.map(page => moment(page,kind === 'gift' ? 3.8 : 1.87)));
    if (kind === 'carry') await him.keyboard.up('s');
    data[kind] = await Promise.all(pages.map(sample));
    for (const pose of data[kind]) {
      check(kind, pose);
      if (kind === 'gift') assert.equal(pose.note, line);
    }
    const [first, second] = data[kind];
    for (const role of ['her','him']) {
      const gap = Math.hypot(...first[role].position.map((value,index) => value - second[role].position[index]));
      assert(gap < (kind === 'carry' ? .45 : .035), kind + ': ' + gap);
    }
    await Promise.all(pages.map((page, index) => snap(page,kind + (index ? '-him' : '-her'))));
    await (kind === 'stars' || kind === 'carry' ? lead : other).locator('.qs-stop').tap();
    await Promise.all(pages.map(page => page.locator('.qs-together').waitFor()));
    data.checks.push(kind);
    for (const page of pages) assert.equal(await page.locator('.qs-stop').count(), 0);
  }
}
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let web;
try {
  const proxy = { '/ws': { target: `ws://127.0.0.1:${server.address().port}`, ws: true } };
  web = await preview({ preview: { host: '127.0.0.1', port, strictPort: true, proxy } });
  await run({ solo, online });
} finally {
  await web?.close();
  server.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
