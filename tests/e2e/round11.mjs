import assert from 'node:assert/strict';
import { preview } from 'vite';
import { activate, enter, hud, perf, phase, ready, run, shot } from './harness.mjs';
import { listen, meter } from './round6.mjs';
import { home, move as steer } from './round7.mjs';
import { visitRooms } from './doors.mjs';

const sizes = [[667, 375], [844, 390], [932, 430], [390, 844], [1366, 768], [1920, 1080]];
const walking = page => page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);

async function move(page, data, mobile) {
  const sample = () => page.evaluate(() => ({ position: __ctx.player.position.toArray(),
    speed: Math.hypot(__ctx.player.velocity.x, __ctx.player.velocity.z), time: __ctx.uniforms.uTime.value }));
  const start = await sample();
  let walk, run;
  await page.keyboard.down('d');
  try {
    await page.waitForTimeout(520);
    walk = await sample();
    await page.keyboard.down('Shift');
    await page.waitForTimeout(520);
    run = await sample();
  } finally {
    await page.keyboard.up('d');
    await page.keyboard.up('Shift');
  }
  await page.waitForTimeout(380);
  const floor = (await sample()).position[1];
  if (mobile) await activate(page, '.walk-jump');
  else await page.keyboard.press('Space');
  await page.waitForFunction(base => __ctx.player.position.y > base + .35, floor);
  const jump = await sample();
  await shot(page, data.name + '-jump');
  await page.waitForFunction(base => __ctx.player.position.y < base + .1, floor);
  data.motion = { start, walk, run, jump, ground: await sample() };
  const distance = Math.hypot(run.position[0] - start.position[0], run.position[2] - start.position[2]);
  assert(walk.speed > 0 && run.speed > walk.speed && distance > 1);
  await hud(page, '[data-role=home]');
  data.checks.push('walk, sprint, jump, land');
}

async function loss(page, data) {
  const sample = () => page.evaluate(() => ({ lost: __ctx.renderer.getContext().isContextLost(),
    calls: __ctx.renderer.info.render.calls, time: __ctx.uniforms.uTime.value, events: window.glEvents }));
  data.gl = { before: await sample() };
  await page.evaluate(timeout => {
    window.glEvents = [];
    const gl = __ctx.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context');
    gl.canvas.addEventListener('webglcontextlost', () => {
      glEvents.push('lost');
      setTimeout(() => ext.restoreContext(), timeout);
    }, { once: true });
    gl.canvas.addEventListener('webglcontextrestored', () => glEvents.push('restored'), { once: true });
    ext.loseContext();
  }, data.load.mobile ? 1800 : 10500);
  await page.waitForFunction(() => glEvents.includes('lost'));
  const dialog = page.locator('.gs-mobile[open][data-view=recovery]');
  await dialog.waitFor({ timeout: 1300 });
  await shot(page, data.name + '-lost');
  if (!data.load.mobile) {
    await dialog.locator('[data-reload]').waitFor({ timeout: 9500 });
    await shot(page, data.name + '-retry');
  }
  await page.waitForFunction(() => glEvents.includes('restored'), null, { timeout: 20000 });
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForTimeout(2600);
  data.gl.after = await sample();
  await shot(page, data.name + '-restored');
  const { time, calls, lost } = data.gl.after;
  assert(!lost && time > data.gl.before.time && calls > 0);
  await walking(page);
  data.checks.push('context restored');
}

async function visit(open, data, width, height, url) {
  const mobile = Math.min(width, height) < 600, portrait = width < height;
  const page = await open(width, height, mobile);
  page.setDefaultTimeout(14000);
  const snap = step => shot(page, data.name + '-' + step);
  const code = '2612';
  const field = page.locator('.gs-lock input');
  const turn = async vertical => {
    const size = vertical ? { width, height } : { width: height, height: width };
    await page.setViewportSize(size);
    await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height &&
      Math.abs(__ctx.camera.aspect - width / height) < .005, size);
    await page.waitForTimeout(600);
  };
  await page.route('**/gift/config.json', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), passcode: code } });
  });
  await page.addInitScript(meter);
  data.load = await ready(page, url);
  assert.equal(data.load.memories, 6);
  await page.locator('.gs-envelope:enabled').waitFor();
  await page.waitForTimeout(550);
  await snap('first');
  if (portrait) await turn(false);
  data.errors = [];
  for (const value of ['', '0001']) {
    await field.fill(value);
    await activate(page, '.gs-start');
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    data.errors.push(await page.locator('#gs-error').innerText());
  }
  assert.deepEqual(data.errors, ['Nhập mật mã để mở quà nhé.', 'Chưa đúng rồi, thử lại nhé.']);
  await snap('wrong');
  await field.fill(code);
  await enter(page, { mobile, name: data.name, fullscreen: width === 844 });
  await snap('tree');
  await activate(page, '.gs-read');
  await phase(page, 'letter');
  await activate(page, '.gs-skip');
  await page.locator('.gs-continue').waitFor();
  await page.waitForTimeout(560);
  await snap('letter');
  await activate(page, '.gs-continue');
  await walking(page);
  data.audio = [];
  await listen(page, data, 'start', false);
  await snap('walk');
  data.checks.push('passcode, envelope, letter, sound, village');
  if (portrait) {
    const prompt = page.locator('.gs-mobile[open][data-view=rotate]');
    await turn(true);
    await prompt.waitFor();
    await snap('rotate');
    await turn(false);
    await prompt.waitFor({ state: 'hidden' });
    await walking(page);
    data.checks.push('rotate and resume');
  }
  data.perf = await perf(page);
  if (portrait) await turn(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  data.repeat = await ready(page, null);
  await page.locator('.gs-welcome').waitFor();
  assert.match(await page.locator('.gs-welcome').innerText(), /Chào mừng trở lại/);
  assert.equal(await field.inputValue(), '');
  await page.waitForTimeout(600);
  await snap('return');
  if (portrait) await turn(false);
  await activate(page, '.gs-start');
  assert.equal(await field.getAttribute('aria-invalid'), 'true');
  await snap('return-error');
  await field.fill(code);
  await activate(page, '.gs-start');
  await walking(page);
  await listen(page, data, 'return', false);
  await snap('direct');
  data.checks.push('welcome, relock, direct entry, sound');
  if (width === 844 || width === 1366) await loss(page, data);
  await move(page, data, mobile);
  if (width === 667) {
    await hud(page, '.wardrobe-trigger');
    await activate(page, '.wardrobe [data-tab=outfit]');
    const message = await page.locator('.wardrobe-scroll p').innerText();
    assert(!message.includes('VRM') && message.includes('đổi màu áo'));
    await page.waitForTimeout(600);
    await snap('outfit');
    data.checks.push('wardrobe copy');
  }
}

async function doors(open, data, url) {
  const page = await open(667, 375);
  data.load = await ready(page, url);
  await enter(page, { mobile: true });
  await activate(page, '.gs-walk');
  await walking(page);
  await page.waitForFunction(() => __ctx.world.colliders.some(item => item.tag === 'santa'), null, { timeout: 25000 });
  data.plazaColliders = await page.evaluate(() => ({ total: __ctx.world.colliders.length,
    santa: __ctx.world.colliders.filter(item => item.tag === 'santa').length }));
  const directions = { w: 'north', a: 'west', s: 'south', d: 'east' };
  const navigate = async (page, route) => {
    await home(page);
    const door = '.winter-prompt[data-kind=door]';
    for (const [index, [key, target]] of route.entries()) {
      if (await page.locator(door).isVisible()) break;
      await steer(page, directions[key], index === route.length - 1 ? door : target);
    }
    await page.waitForTimeout(400);
  };
  await visitRooms(page, data, 'r11-', { navigate });
  assert.equal(data.visits.length, 8);
}

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } });
try {
  const url = server.resolvedUrls.local[0] + '?debug=perf';
  const cases = Object.fromEntries(sizes.map(([width, height]) =>
    ['r11-' + width, (open, data) => visit(open, data, width, height, url)]));
  cases['r11-doors'] = (open, data) => doors(open, data, url);
  assert(process.argv.length > 2 && process.argv.slice(2).every(name => Object.hasOwn(cases, name)));
  await run(cases);
} finally { await server.close(); }
