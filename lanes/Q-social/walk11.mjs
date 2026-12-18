import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { enter, startWalk } from '../../tests/e2e/harness.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const label = process.argv[2] ?? 'after';
assert(['before', 'after'].includes(label));
const output = 'assets-src/social/r11/' + label;
await mkdir(output, { recursive: true });

function walk() {
  const { scene, camera, world, canvas, player, uniforms, quality } = __ctx;
  const cast = scene.getObjectByName('character');
  const buddy = cast.getObjectByName(player.character === 'her' ? 'him' : 'her');
  const feet = ['leftFoot','rightFoot'].map(name => buddy.getObjectByName(name));
  const ground = scene.getObjectByName('snow/streets').geometry.attributes.position;
  const segments = Math.sqrt(ground.count) - 1;
  function surface(east, south) {
    const column = (east + 80) * segments / 160, row = (south + 80) * segments / 160;
    const left = Math.floor(row) * (segments + 1) + Math.floor(column), right = left + segments + 2;
    const across = column % 1, down = row % 1;
    const first = ground.getY(left + 1), second = ground.getY(right - 1);
    return across + down <= 1 ? (1 - across - down) * ground.getY(left) + across * first + down * second
      : (across + down - 1) * ground.getY(right) + (1 - down) * first + (1 - across) * second;
  }
  const zone = document.querySelector('.walk-zone');
  function touch(type, horizontal = 0, vertical = 0) {
    zone.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', bubbles: true,
      clientX: 99 + horizontal, clientY: innerHeight - 92 + vertical, cancelable: true }));
  }
  const route = [
    [-5.55, 6.9, 32], [-5.55, -2.2, 32], [-9.9, -1.1, 32], [-10.1, 6.4, 52],
    [-10, 1.2, 52], [-10, 6.6, 52], [-1, 6.65, 52], [8.5, 6.6, 32], [10.45, 1.02, 32],
    [23, .9, 52], [15, .1, 52], [10, 0, 32], [7.2, 5.8, 32], [0, 7, 52],
  ];
  const frames = [], pictures = [], stops = [];
  const point = player.position.clone(), herd = world.colliders.filter(item => item.tag === 'santa').slice(4);
  const villagers = ['villagers/near', 'villagers/far'].map(name => scene.getObjectByName(name));
  const start = uniforms.uTime.value, previous = scene.onAfterRender;
  let index = 0, wait = 1, down = false, last = -1, began = 0, closest = Infinity;
  scene.onAfterRender = function (...args) {
    previous.apply(this, args);
    const now = uniforms.uTime.value - start;
    if (now === last || args[2] !== camera) return;
    const local = player.position, other = buddy.position;
    const gap = Math.hypot(local.x - other.x, local.z - other.z);
    const deer = Math.min(...herd.map(item => Math.hypot(item.x - other.x, item.z - other.z) - item.r));
    let npc = Infinity;
    for (const mesh of villagers) if (mesh?.visible) {
      for (let row = 0; row < mesh.count; row++) {
        const matrix = mesh.instanceMatrix.array;
        npc = Math.min(npc, Math.hypot(matrix[16 * row + 12] - other.x, matrix[16 * row + 14] - other.z));
      }
    }
    const floor = surface(other.x, other.z);
    const foot = Math.min(...feet.map(bone => bone.getWorldPosition(point).y)) - floor;
    const resolved = world.resolve(other.x, other.z, floor, .32);
    const penetration = Math.hypot(resolved.x - other.x, resolved.z - other.z);
    frames.push({ now, index, leader: [local.x, local.z], buddy: [other.x, other.z], gap, deer, npc, foot,
      floorError: Math.abs(other.y - floor), yaw: buddy.rotation.y, headYaw: buddy.getObjectByName('head').rotation.y, anim: player.anim, penetration });
    if (now >= pictures.length * .5) {
      queueMicrotask(() => {
        const copy = document.createElement('canvas');
        copy.width = innerWidth; copy.height = innerHeight;
        copy.getContext('2d').drawImage(canvas, 0, 0, innerWidth, innerHeight);
        pictures.push({ now, gap, image: copy.toDataURL('image/webp', .94) });
      });
    }
    last = now;
    if (now >= 60) {
      touch('pointerup');
      scene.onAfterRender = previous;
      window.walkResult = { frames, pictures, stops, tier: quality.tier, herd, role: player.character,
        vrm: cast.children.map(body => body.children.some(rig => !!rig.vrm)) };
      return;
    }
    if (now < wait || index >= route.length) return;
    const [east, south, reach] = route[index];
    const distance = Math.hypot(local.x - east, local.z - south);
    if (!down) {
      const basis = Math.atan2(local.x - camera.position.x, local.z - camera.position.z);
      const bearing = basis - Math.atan2(east - local.x, south - local.z);
      touch('pointerdown');
      touch('pointermove', Math.sin(bearing) * reach, -Math.cos(bearing) * reach);
      down = true;
      began = now;
      closest = Infinity;
    } else if (distance < .24 || (distance > closest + .12 && closest < 1) || now - began > 6) {
      touch('pointerup');
      down = false;
      stops.push([index, now, local.x, local.z]);
      wait = now + (index === 3 || index === 7 ? 2.3 : .58);
      index++;
    }
    closest = Math.min(closest, distance);
  };
}

const web = await preview({ preview: { host: '127.0.0.1', port: 5281, strictPort: true } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  const viewport = { width: 844, height: 390 };
  const page = await browser.newPage({ viewport, screen: viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'vi-VN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text().split('?')[0]); });
  await page.goto('http://127.0.0.1:5281/?debug=qa&tier=0', { waitUntil: 'domcontentloaded' });
  await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  await enter(page, { mobile: true });
  await startWalk(page);
  await page.waitForFunction(() => __ctx.world.colliders.filter(item => item.tag === 'santa').length >= 12);
  console.log('Chromium', browser.version(), viewport, 'start', errors);
  await page.evaluate(walk);
  await page.waitForFunction(() => window.walkResult, undefined, { timeout: 100000 });
  const data = await page.evaluate(() => window.walkResult);
  for (const [index, picture] of data.pictures.entries()) {
    await writeFile(output + '/' + index + '.webp', Buffer.from(picture.image.split(',')[1], 'base64'));
    delete picture.image;
  }
  const { frames } = data;
  const gaps = frames.map(frame => frame.gap);
  const min = key => Math.min(...frames.map(frame => frame[key] ?? Infinity));
  const max = key => Math.max(...frames.map(frame => frame[key]));
  const stats = { frames: frames.length, min: min('gap'), max: max('gap'), inBand: gaps.filter(gap => gap >= 1.2 && gap <= 2).length,
    close: gaps.filter(gap => gap < .7).length, deer: min('deer'), npc: min('npc'), penetration: max('penetration'), floorError: max('floorError'),
    idleAnkle: Math.max(...frames.filter(frame => frame.anim === 'idle').map(frame => frame.foot)),
    ankleRange: [min('foot'), max('foot')], gaze: [min('headYaw'), max('headYaw')],
    anim: Object.fromEntries(['idle','walk','run'].map(name => [name, frames.filter(frame => frame.anim === name).length])),
    errors, version: browser.version(), vrm: data.vrm };
  await writeFile(output + '/trace.json', JSON.stringify({ ...data, stats }));
  console.log(label, stats, data.stops.map(stop => stop.map(value => +value.toFixed(2))));
  assert.equal(data.tier, 0);
  assert.deepEqual(errors, []);
  assert(stats.anim.run && stats.anim.walk && stats.anim.idle && data.stops.length >= 8);
  if (label === 'after') assert(stats.min >= .7 && stats.deer >= .6 && stats.npc >= .75 && stats.penetration < .001 && stats.floorError < .001);
} finally {
  await browser?.close();
  await web.close();
}
