import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const quick = process.argv.includes('--quick');
const output = quick ? 'assets-src/O-net/r4' : 'lanes/O-net/proof4';
await mkdir(output, { recursive: true });
const host = '127.0.0.1';
const directory = await mkdtemp(join(tmpdir(), 'room4-'));
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
const web = await preview({ logLevel: 'error', preview: { port: 0, host } });
const origin = `http://localhost:${web.httpServer.address().port}`;
const pipes = new Map(), attempts = [], errors = [], results = [];
let server, blocked = '', link;
const elapsed = start => Math.round(performance.now() - start);
const clean = text => text.replace(/([?#&](?:r|k)=)[\w-]+/g, '$1…');
async function start() {
  server = createRoomServer({ origin, directory });
  server.listen(0, host);
  await once(server, 'listening');
}
async function stop() {
  if (!server) return;
  const previous = server;
  server = null;
  for (const pipe of pipes.values()) pipe.close();
  await new Promise(resolve => previous.close(resolve));
}
web.httpServer.on('upgrade', (request, client, head) => {
  if (request.url !== '/ws') return client.destroy();
  const name = request.headers['user-agent'].split(' ').at(-1);
  attempts.push({ name, at: performance.now() });
  if (!server || name === blocked) return client.destroy();
  const upstream = createConnection(server.address().port, host);
  const close = () => {
    if (pipes.get(name)?.client === client) pipes.delete(name);
    client.destroy();
    upstream.destroy();
  };
  pipes.set(name, { client, upstream, close });
  for (const socket of [client, upstream]) socket.on('error', close).on('close', close);
  const headers = Object.entries(request.headers).map(([key, value]) => `${key}: ${value}`);
  upstream.write(`GET /ws HTTP/1.1\r\n${headers.join('\r\n')}\r\n\r\n`);
  upstream.write(head);
  client.pipe(upstream).pipe(client);
});

async function scenario(name, test) {
  const started = performance.now();
  const row = { name, status: 'FAIL' };
  results.push(row);
  console.log('START', name);
  try {
    Object.assign(row, await test());
    assert.deepEqual(errors, []);
    row.status = 'PASS';
  } finally {
    row.ms = elapsed(started);
    console.log(JSON.stringify(row));
  }
}
const shot = (page, name) => page.screenshot({ path: `${output}/${name}.jpg`, quality: 90, timeout: 12000 });
const state = (page, value) => page.locator(`.net-dot[data-state="${value}"]`).waitFor({ state: 'attached' });
const walking = page => page.waitForFunction(() => window.__ctx?.player?.active && !document.querySelector('.walk-controls').hidden);
const position = page => page.evaluate(() => __ctx.player.position.toArray());
const distance = (from, to) => Math.hypot(...from.map((axis, index) => axis - to[index]));
async function phone(role, context) {
  if (!context) {
    const viewport = { width: 667, height: 375 };
    context = await browser.newContext({ viewport, screen: viewport, isMobile: true, hasTouch: true,
      userAgent: `Mozilla/5.0 (Android) AppleWebKit/537.36 Mobile Safari/537.36 ${role}`,
      serviceWorkers: 'allow', locale: 'vi-VN', reducedMotion: 'reduce' });
    await context.addInitScript(character => {
      const key = `gift:visit:1:/?r=${new URL(location.href).searchParams.get('r')}`;
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ opened: true, character, muted: true, hideGuide: true }));
      window.lifecycle = [];
      for (const event of ['pagehide', 'pageshow']) window.addEventListener(event, transition => {
        if (transition.persisted) window.lifecycle.push(event);
      });
    }, role);
  }
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  page.on('pageerror', error => errors.push(clean(error.message)));
  await page.goto(link.href, { waitUntil: 'domcontentloaded' });
  await enter(page, role);
  return page;
}
async function enter(page, role) {
  await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  await state(page, 'connected');
  await page.locator('[data-j]').waitFor();
  await page.keyboard.press('Control+Shift+d');
  await page.evaluate(() => {
    window.peer = window.look = null;
    __ctx.bus.addEventListener('net:partner', event => { window.peer = event.detail; });
    __ctx.bus.addEventListener('net:event', event => {
      if (event.detail.action === 'wardrobe' && !event.detail.self) window.look = event.detail;
    });
  });
  await page.locator('.gs-start:enabled').tap();
  await walking(page);
  assert.equal(await page.evaluate(() => __ctx.player.character), role);
}
async function move(page, key) {
  const before = await position(page);
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(([east, , north]) => Math.hypot(__ctx.player.position.x - east, __ctx.player.position.z - north) > .55, before);
  } finally { await page.keyboard.up(key); }
  await page.waitForFunction(() => __ctx.player.velocity.length() < .02);
  assert.ok(distance(before, await position(page)) > .5);
}
async function dress(page, outfit) {
  await page.locator('.wardrobe-trigger:not([hidden])').evaluate(button => button.click());
  await page.locator(`.wardrobe [data-slot=outfit][data-value=${outfit}]`).tap();
  await page.locator('.wardrobe-apply:enabled').tap();
  await page.locator('.wardrobe').waitFor({ state: 'hidden' });
}
async function match(observer, actor, outfit) {
  const expected = await actor.evaluate(() => ({ role: __ctx.player.character, position: __ctx.player.position.toArray() }));
  await observer.waitForFunction(({ role, position, outfit }) => {
    if (window.peer?.opacity !== 1 || peer.character !== role || !document.querySelector('.gs-room[data-together]')) return false;
    if (outfit && (window.look?.character !== role || look.look.outfit !== outfit)) return false;
    const current = peer.position;
    return Math.hypot(current.x - position[0], current.y - position[1], current.z - position[2]) < .05;
  }, { ...expected, outfit });
}
const both = (left, right, outfit) => Promise.all([match(left, right), match(right, left, outfit)]);
const missing = page => page.locator('.net-waiting').filter({ hasText: 'đang trên đường tới' }).waitFor();
const history = (page, text) => page.locator('.qs-history p span').filter({ hasText: text });
async function delivered(page, text) {
  await history(page, text).first().waitFor({ state: 'attached' });
  assert.equal(await history(page, text).count(), 1);
}
async function chat(page, text) {
  await page.keyboard.press('Enter');
  const input = page.locator('.qs-log input');
  await input.fill(text);
  await input.press('Enter');
  await delivered(page, text);
  await page.keyboard.press('Escape');
}
async function fresh() {
  link = new URL(await invite(directory, origin));
  link.searchParams.set('debug', 'perf');
}
async function closePhones() {
  for (const context of browser.contexts()) await context.close();
}

let her, him;
const greeting = 'Có thấy tuyết rơi không?';
try {
  await start();
  console.log(browser.version(), quick ? 'diagnostic' : 'real time');
  for (const role of quick ? [] : ['her', 'him']) {
    await scenario(`${role} first`, async () => {
      await fresh();
      const first = await phone(role);
      await missing(first);
      await move(first, 'KeyD');
      const other = await phone(role === 'her' ? 'him' : 'her');
      await both(first, other);
      await closePhones();
    });
  }
  await scenario('simultaneous', async () => {
    await fresh();
    [her, him] = await Promise.all([phone('her'), phone('him')]);
    await both(her, him);
    await move(him, 'KeyD');
    await move(her, 'KeyA');
    await dress(her, 'wool');
    await both(her, him, 'wool');
    await chat(him, greeting);
    await delivered(her, greeting);
    await her.waitForFunction(async () => navigator.serviceWorker.controller &&
      await caches.match('/wardrobe/her-snow.glb'), null, { timeout: 40000 });
    await shot(her, 'together');
  });
  await scenario('reload mid-walk', async () => {
    const before = await position(her);
    await her.reload({ waitUntil: 'domcontentloaded' });
    await enter(her, 'her');
    await both(her, him, 'wool');
    await delivered(her, greeting);
    assert.equal(await history(her, greeting).locator('..').locator('strong').innerText(), 'Anh');
    const offset = distance(before, await position(her));
    assert.ok(offset < .05);
    await her.keyboard.press('Enter');
    await her.locator('.qs-log').waitFor();
    await shot(her, 'reload');
    await her.keyboard.press('Escape');
    return { offset };
  });
  for (const seconds of [10, 60]) {
    const duration = quick && seconds === 60 ? 12000 : seconds * 1000;
    await scenario(`drop ${duration / 1000}s`, async () => {
      const outfit = seconds === 10 ? 'snow' : 'star';
      const silent = seconds === 60;
      const missed = 'Gặp nhau ở gốc cây nhé!';
      const started = performance.now();
      const pipe = pipes.get('her');
      blocked = 'her';
      if (silent) {
        pipe.upstream.unpipe(pipe.client);
        await chat(him, missed);
        pipe.client.unpipe(pipe.upstream);
        assert.equal(await history(her, missed).count(), 0);
      } else {
        await her.context().setOffline(true);
        pipe.close();
      }
      await Promise.all([state(her, 'solo'), missing(him), missing(her)]);
      if (quick) await shot(him, 'waiting-test');
      await Promise.all([move(him, 'KeyA'), move(her, 'KeyD')]);
      await dress(her, outfit);
      while (elapsed(started) < duration) await wait(duration - elapsed(started));
      const down = elapsed(started), restored = performance.now();
      blocked = '';
      pipe.close();
      if (!silent) await her.context().setOffline(false);
      await her.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached', timeout: 38000 });
      await both(her, him, outfit);
      await delivered(her, greeting);
      await delivered(him, greeting);
      if (silent) await delivered(her, missed);
      const recovery = elapsed(restored);
      if (silent) {
        await her.keyboard.press('Enter');
        await her.locator('.qs-log').waitFor();
        await shot(her, 'missed');
        await her.keyboard.press('Escape');
      }
      await shot(him, `back-${seconds}`);
      return { down, recovery, outfit };
    });
  }
  await scenario('background', async () => {
    const cdp = await her.context().newCDPSession(her);
    await cdp.send('Debugger.enable');
    const paused = once(cdp, 'Debugger.paused');
    await her.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await cdp.send('Debugger.pause');
    await paused;
    const started = performance.now();
    try {
      await missing(him);
      pipes.get('her')?.close();
      await move(him, 'KeyD');
      await dress(him, 'lantern');
      await shot(him, 'waiting');
      const duration = quick ? 5000 : 300000;
      while (elapsed(started) < duration) await wait(duration - elapsed(started));
    } finally {
      await cdp.send('Debugger.resume');
    }
    const down = elapsed(started), restored = performance.now();
    const events = await her.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      return window.lifecycle;
    });
    assert.deepEqual(events.slice(-2), ['pagehide', 'pageshow']);
    await both(her, him, 'star');
    await match(her, him, 'lantern');
    await delivered(her, greeting);
    const recovery = elapsed(restored);
    await shot(her, 'resumed');
    await cdp.detach();
    return { down, recovery, events };
  });
  await scenario('solo', async () => {
    await closePhones();
    await fresh();
    her = await phone('her');
    await missing(her);
    await move(her, 'KeyA');
    await dress(her, 'wool');
    await shot(her, 'solo');
    await chat(her, 'Dạo một vòng nào!');
    await her.locator('.walk-jump').tap();
    await her.waitForFunction(() => __ctx.player.velocity.y > .1);
    await walking(her);
  });
  await scenario('duplicate tab', async () => {
    him = await phone('him');
    await both(her, him);
    const old = her;
    her = await phone('her', old.context());
    await state(old, 'replaced');
    await old.locator('.net-waiting').filter({ hasText: 'thẻ khác' }).waitFor();
    await shot(old, 'replaced');
    await move(her, 'KeyD');
    await both(her, him, 'wool');
    await state(old, 'replaced');
    await old.close();
  });
  await scenario('restart', async () => {
    attempts.length = 0;
    const started = performance.now();
    await stop();
    await Promise.all([state(her, 'solo'), state(him, 'solo')]);
    await him.evaluate(() => { window.look = null; });
    await wait(4000);
    const restored = performance.now();
    await start();
    await both(her, him, 'wool');
    const recovery = elapsed(restored);
    const retries = ['her', 'him'].map(role => attempts.filter(item => item.name === role).map(item => Math.round(item.at - started)));
    for (const times of retries) assert.ok(times.length >= 3 && times[0] >= 950 && times[1]-times[0] >= 1950 && times[2]-times[1] >= 3950);
    await chat(her, 'Lại thấy nhau rồi!');
    await delivered(him, 'Lại thấy nhau rồi!');
    await shot(him, 'restart');
    return { recovery, retries };
  });
} catch (error) {
  console.error(clean(error.stack));
  process.exitCode = 1;
  for (const [index, context] of browser.contexts().entries()) {
    const page = context.pages()[0];
    if (page) await shot(page, `error-${index}`).catch(() => {});
  }
} finally {
  console.table(results, ['name', 'status', 'ms', 'down', 'recovery']);
  await writeFile(`${output}/results.json`, JSON.stringify({ chromium: browser.version(), quick, results, errors }, null, 2) + '\n');
  await browser.close();
  await stop();
  await web.close();
  for (const name of await readdir(directory)) await unlink(join(directory, name));
  await rmdir(directory);
}
