import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { activate, hud, ready, shot } from './harness.mjs';

const position = page => page.evaluate(() => __ctx.player.position.toArray());
const delta = (left, right) => Math.hypot(...left.map((axis, idx) => axis - right[idx]));
const waiting = page => page.locator('.net-waiting').filter({ hasText: 'đang trên đường tới' }).waitFor();
const history = page => page.locator('.qs-history p').filter({ hasText: 'Đèn trên cây sáng rồi!' });

async function phone(page, character) {
  const session = await page.context().browser().newBrowserCDPSession();
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  await session.detach();
  await page.addInitScript(role => {
    if (location.protocol !== 'http:') return;
    const key = 'gift:visit:1:/?r=' + new URL(location.href).searchParams.get('r');
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ opened: true, character: role, muted: true, hideGuide: true }));
    addEventListener('scene-ready', () => {
      __ctx.bus.addEventListener('net:partner', event => { window.partner = event.detail; });
      __ctx.bus.addEventListener('net:event', ({ detail }) => {
        if (detail.action === 'wardrobe' && !detail.self) window.outfit = detail.look.outfit;
      });
    });
  }, character);
  page.setDefaultTimeout(18000);
  return processInfo.find(item => item.type === 'browser').id;
}

async function enter(page, url) {
  await ready(page, url);
  await page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
  await activate(page, '.gs-start');
  await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
}

async function step(page, key) {
  const start = await position(page);
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(([east, , north]) => Math.hypot(__ctx.player.position.x - east, __ctx.player.position.z - north) > .6, start);
  } finally { await page.keyboard.up(key); }
  await page.waitForFunction(() => __ctx.player.velocity.length() < .02);
  return delta(start, await position(page));
}

async function dress(page, value) {
  await hud(page, '.wardrobe-trigger');
  await activate(page, '.wardrobe[open] [data-slot=outfit][data-value=' + value + ']');
  await activate(page, '.wardrobe-apply:enabled');
  await page.locator('.wardrobe').waitFor({ state: 'hidden' });
}

async function observed(observer, actor, character, outfit) {
  const expected = await position(actor);
  const sample = await observer.waitForFunction(({ expected, character, outfit }) => {
    if (!document.querySelector('.gs-room[data-together]') || window.partner?.opacity !== 1 || partner.character !== character) return;
    if (outfit && window.outfit !== outfit) return;
    const actual = partner.position;
    const error = Math.hypot(actual.x - expected[0], actual.y - expected[1], actual.z - expected[2]);
    if (error < .05) return { character, expected, error, outfit: window.outfit };
  }, { expected, character, outfit });
  return sample.jsonValue();
}

async function received(page) {
  await page.keyboard.press('Enter');
  await history(page).waitFor();
  assert.equal(await history(page).count(), 1);
  assert.equal(await history(page).locator('strong').innerText(), 'Anh');
  await shot(page, 'r6-online-' + (await page.evaluate(() => performance.getEntriesByType('navigation')[0].type)));
  await page.keyboard.press('Escape');
  return 1;
}

export async function peers(open, data, server, invite) {
  const her = await open(667, 375), him = await open(844, 390);
  data.pids = await Promise.all([phone(her, 'her'), phone(him, 'him')]);
  assert.equal(new Set(data.pids).size, 2);
  const both = outfit => Promise.all([observed(him, her, 'her', outfit), observed(her, him, 'him')]);
  const link = async () => {
    const url = new URL(await invite());
    url.searchParams.set('debug', 'perf');
    return url.href;
  };
  for (const [name, first, last] of [['herFirst', her, him], ['himFirst', him, her]]) {
    const url = await link();
    await enter(first, url);
    await waiting(first);
    const metres = await step(first, 'KeyA');
    await shot(first, 'r6-' + name);
    await enter(last, url);
    data[name] = { metres, pair: await both() };
    data.checks.push(name);
    await Promise.all([first.goto('about:blank'), last.goto('about:blank')]);
  }
  const url = await link();
  await Promise.all([enter(her, url), enter(him, url)]);
  await both();
  const moved = await Promise.all([step(her, 'KeyA'), step(him, 'KeyD')]);
  await dress(her, 'wool');
  await him.keyboard.press('Enter');
  await him.locator('.qs-log input').fill('Đèn trên cây sáng rồi!');
  await activate(him, '.qs-log [aria-label="Gửi"]');
  await him.keyboard.press('Escape');
  data.simultaneous = { moved, pair: await both('wool'), received: await received(her) };
  data.checks.push('simultaneous');

  const before = await position(her);
  let socket;
  server.once('upgrade', (_, client) => { socket = client; });
  await her.reload({ waitUntil: 'domcontentloaded' });
  await enter(her, null);
  data.reload = { pair: await both('wool'), offset: delta(before, await position(her)), received: await received(her) };
  assert(data.reload.offset < .05);
  data.checks.push('reload');

  await her.waitForFunction(async () => navigator.serviceWorker.controller && await caches.match('/wardrobe/her-snow.glb'), null, { timeout: 40000 });
  const start = performance.now();
  await her.context().setOffline(true);
  socket.destroy();
  await Promise.all([waiting(her), waiting(him)]);
  assert(!await her.evaluate(() => navigator.onLine));
  const solo = await Promise.all([step(her, 'KeyA'), step(him, 'KeyD')]);
  await dress(her, 'snow');
  await shot(her, 'r6-offline-10');
  while (performance.now() - start < 10000) await wait(10000 - (performance.now() - start));
  const restored = performance.now();
  await her.context().setOffline(false);
  const pair = await both('snow');
  data.offline = { down: Math.round(restored - start), recovered: Math.round(performance.now() - restored), solo, pair };
  assert.equal(await history(her).count(), 1);
  assert(delta(pair[0].expected, pair[1].expected) > 1);
  await him.waitForTimeout(800);
  await shot(him, 'r6-recovered');
  data.checks.push('offline-10s');
}
