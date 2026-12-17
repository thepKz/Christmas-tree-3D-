import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';
import { run, ready, enter, startWalk, shot, output } from '../../tests/e2e/harness.mjs';

const port = 5238;
const origin = `http://localhost:${port}`;
const directory = await mkdtemp(join(tmpdir(), 'gift-q8-'));
const server = createRoomServer({ directory, origin });
const messages = [
  ['short', 'Đi thêm một vòng nhé?', 1],
  ['long', 'Đêm nay mình cùng đón tuyết rơi dưới ánh đèn Giáng sinh nhé!', 2],
  ['accents', 'Ước gì mùa đông nào mình cũng được ở bên nhau.', 2],
  ['limit', 'Ễ'.repeat(200), 2],
];

async function send(page, text) {
  await page.getByRole('button', { name: /^Trò chuyện/ }).tap();
  const input = page.locator('.qs-log input');
  await input.fill(text);
  await input.press('Enter');
  await page.getByRole('button', { name: 'Đóng trò chuyện' }).tap();
}

function measure(node) {
  const box = node.getBoundingClientRect();
  const copy = node.querySelector('.qs-copy');
  const inner = copy.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(copy.firstChild);
  const rows = [...range.getClientRects()].filter(rect => rect.width);
  const head = __ctx.scene.getObjectByName('character').getObjectByName('him').position.clone();
  head.y += 1.83;
  head.project(__ctx.camera);
  const tail = getComputedStyle(node, '::after');
  const headX = (head.x + 1) * innerWidth / 2;
  const tip = box.left + parseFloat(getComputedStyle(node).transformOrigin);
  const controls = document.querySelectorAll('.walk-controls button, .qs button, .gs-expand, .gs-sound');
  return {
    width: innerWidth, height: innerHeight, left: box.left, top: box.top, w: box.width, h: box.height,
    lines: inner.height / parseFloat(getComputedStyle(copy).lineHeight),
    fits: rows.every(rect => rect.left >= inner.left - 1 && rect.right <= inner.right + 1 &&
      rect.top >= inner.top - 1 && rect.bottom <= inner.bottom + 1) && copy.scrollHeight <= copy.clientHeight + 1,
    clamp: getComputedStyle(copy).webkitLineClamp, headX, tip, tail: tail.clipPath.startsWith('polygon('),
    overlaps: [...controls].filter(button => {
      const rect = button.getBoundingClientRect();
      return rect.width && rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top;
    }).map(button => button.className),
  };
}

function edgeBoxes(node) {
  const hud = document.createElement('section');
  hud.className = 'qs';
  hud.dataset.tier = '0';
  hud.style.cssText = '--safe-left:44px;--safe-right:34px;--safe-top:20px;--safe-bottom:21px;--vv-left:7px;--vv-right:5px';
  const stack = node.parentElement.cloneNode(false);
  const copy = node.cloneNode(true);
  stack.append(copy);
  hud.append(stack);
  document.body.append(hud);
  const cases = [[innerWidth / 2, 0], [70, innerHeight - 100], [innerWidth - 65, innerHeight + 10]];
  const boxes = cases.map(([headX, headY]) => {
    stack.style.setProperty('--head-x', `${headX}px`);
    stack.style.setProperty('--head-y', `${headY}px`);
    const box = copy.getBoundingClientRect();
    const tip = box.left + parseFloat(getComputedStyle(copy).transformOrigin);
    return { width: innerWidth, height: innerHeight, headX, headY, tip,
      left: box.left, right: box.right, top: box.top, bottom: box.bottom };
  });
  hud.remove();
  return boxes;
}

async function bubbles(open, data) {
  assert.equal(Array.from(messages[1][1]).length, 60);
  const room = new URL(await invite(directory, origin));
  room.searchParams.set('debug', 'perf');
  const pages = [await open(667, 375), await open(844, 390)];
  await Promise.all(pages.map(page => ready(page, room.href)));
  await Promise.all(pages.map(page => page.locator('.net-dot[data-state="connected"]').waitFor({ state: 'attached' })));
  await Promise.all(pages.map(page => enter(page, { mobile: true })));
  await Promise.all(pages.map(startWalk));
  const [receiver, sender] = pages;
  await sender.locator('button[data-role=him]').tap();
  await sender.evaluate(() => __ctx.player.position.set(-.98, 0, 6.24));
  await receiver.locator('.qs-bar [data-call]').waitFor();
  data.boxes = [];
  data.edges = [];
  const firstFrame = receiver.locator('.qs-stack:not(.qs-mine) .qs-speech').first().evaluate(node => ({
    text: node.textContent, width: node.offsetWidth, height: node.offsetHeight,
  }), undefined, { timeout: 15000 });
  for (const [name, text, lines] of messages) {
    await send(sender, text);
    await Promise.all(pages.map(async page => {
      const selector = `${page === sender ? '.qs-mine' : '.qs-stack:not(.qs-mine)'} .qs-speech:last-child`;
      await page.waitForFunction(({ selector, text }) => {
        const node = document.querySelector(selector);
        return node?.textContent === text && node.querySelector('.qs-draft:empty') &&
          node.getAnimations().every(animation => animation.playState === 'finished');
      }, { selector, text }, { timeout: 15000 });
      const bubble = page.locator(selector);
      const box = await bubble.evaluate(measure);
      data.boxes.push({ name, ...box });
      await shot(page, `q8-${name}-${box.width}`);
      if (name === 'long' || name === 'limit') {
        await page.screenshot({ path: `${output}/q8-${name}-detail-${box.width}.png`, clip: {
          x: Math.floor(box.left - 10), y: Math.floor(box.top - 10), width: Math.ceil(box.w + 20), height: Math.ceil(box.h + 30),
        } });
      }
      assert.equal(await page.locator('.qs-history p:last-child span').textContent(), text);
      assert(Math.abs(box.lines - lines) < .02, JSON.stringify(box));
      assert.equal(box.fits, name !== 'limit', JSON.stringify(box));
      assert.equal(box.clamp, '2');
      assert(box.w <= box.width * .42 + 1 && (lines > 1 || box.w < box.width * .35));
      assert(box.left >= 5 && box.left + box.w + 5 <= box.width && box.top >= 7 && box.top + box.h + 13 <= box.height);
      assert(box.tail && Math.abs(box.tip - box.headX) <= 1, JSON.stringify(box));
      assert.deepEqual(box.overlaps, []);
      if (name === 'short' && page === receiver) {
        data.first = await firstFrame;
        assert.deepEqual(data.first, { text, width: Math.round(box.w), height: Math.round(box.h) });
      }
      if (name === 'long') data.edges.push(...await bubble.evaluate(edgeBoxes));
    }));
    data.checks.push(name);
  }
  for (const edge of data.edges) {
    assert(edge.left >= 44 + 7 + 5 && edge.right <= edge.width - 34 - 5 - 5, JSON.stringify(edge));
    assert(edge.top >= 20 + 7 && edge.bottom + 13 <= edge.height - 21, JSON.stringify(edge));
    assert(Math.abs(edge.tip - edge.headX) <= 1, JSON.stringify(edge));
  }
  data.checks.push('safe edges');
  await send(receiver, 'Ừ!');
  await receiver.waitForFunction(() => document.querySelector('.qs-mine .qs-speech')?.getAnimations()
    .every(animation => animation.playState === 'finished'));
  await shot(receiver, 'q8-pair-667');
  data.pair = await receiver.evaluate(() => [...document.querySelectorAll('.qs-speech:last-child')].map(node => {
    const rect = node.getBoundingClientRect();
    return [rect.left, rect.right];
  }).sort((first, second) => first[0] - second[0]));
  assert.equal(data.pair.length, 2);
  assert(data.pair[0][1] + 10 <= data.pair[1][0]);
  data.checks.push('two speakers');
}

server.listen(0, '127.0.0.1');
await once(server, 'listening');
let web;
try {
  const proxy = { '/ws': { target: `ws://127.0.0.1:${server.address().port}`, ws: true } };
  web = await preview({ preview: { host: '127.0.0.1', port, strictPort: true, proxy } });
  await run({ bubbles });
} finally {
  await web?.close();
  server.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
