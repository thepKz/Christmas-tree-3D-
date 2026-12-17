import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const hooks = process.argv.includes('--hooks');
const output = 'assets-src/U-ui-art/r7/' + (hooks ? 'with-hooks' : 'qa');
const root = path.resolve(hooks ? 'assets-src/U-ui-art/r7/candidate/dist' : 'dist');
const config = JSON.parse(await readFile('dist/gift/config.json', 'utf8'));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
console.log('Chromium', browser.version());

async function check(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'vi-VN', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36' });
  page.setDefaultTimeout(14000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.text().includes('[boot]')) console.log(message.text().slice(0, 130)); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
    if (url.hostname !== 'ui.test') return route.abort();
    const file = decodeURIComponent(url.pathname).slice(1) || 'index.html';
    if (file === 'gift/config.json') return route.fulfill({ json: { ...config, passcode: '', herName: 'Công Túa', hisName: 'Anh' } });
    const base = hooks && file !== 'index.html' && !file.startsWith('assets/') ? path.resolve('public') : root;
    const target = path.resolve(base, file);
    if (!target.startsWith(base + path.sep)) return route.abort();
    try { await route.fulfill({ path: target }); } catch {
      if (file.startsWith('ui/')) failures.push('Missing ' + file);
      await route.fulfill({ status: 404 });
    }
  });
  const locator = selector => page.locator(selector).first();
  const tap = selector => locator(selector).tap();
  const visible = selector => locator(selector).waitFor({ state: 'visible' });
  const panel = '.winter-settings[open]';
  const shoot = async name => {
    await page.screenshot({ path: output + '/' + width + '-' + name + '.png' });
    console.log(width, name);
  };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('winter:settings:1')));
  const open = async menuShot => {
    await tap('.winter-menu');
    await visible('.winter-adjust');
    if (menuShot) {
      await page.evaluate(async () => {
        const icon = new Image();
        icon.src = '/ui/clockwork.webp';
        await icon.decode();
      });
      await shoot('menu');
    }
    await tap('.winter-adjust');
    await visible(panel);
    assert.equal(await page.locator('dialog[open]').count(), 1);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      const jewel = new Image();
      jewel.src = '/ui/cabochon.webp';
      await jewel.decode();
    });
  };
  async function bounds() {
    const info = await locator(panel).evaluate(dialog => {
      const rect = dialog.getBoundingClientRect();
      const hit = [...dialog.querySelectorAll('button:not([hidden]), input')].map(control => {
        const {x, y, width, height} = control.getBoundingClientRect();
        return { label: control.value || control.className, width, height,
          clear: control.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
      });
      return { width: rect.width, height: rect.height, overflow: [dialog.scrollWidth-dialog.clientWidth, dialog.scrollHeight-dialog.clientHeight],
        count: hit.length, problems: hit.filter(item => !item.clear || item.width < 46 || item.height < 46) };
    });
    console.log(width, JSON.stringify(info));
    assert.deepEqual(info.overflow, [0, 0]);
    assert.deepEqual(info.problems, []);
  }
  async function enter() {
    await page.waitForSelector('.gs-start:enabled', { timeout: 90000 });
    await tap('.gs-start');
    await visible('.winter-menu');
    await page.evaluate(() => document.fonts.ready);
  }
  const tier = () => page.evaluate(() => window.__ctx.quality.tier);
  const quality = async (mode, expected) => {
    await tap('.ws-mix input[value=' + mode + ']');
    assert.equal(await tier(), expected);
    assert.equal((await saved()).graphics, mode);
  };
  try {
    if (hooks) await page.addInitScript(() => {
      window.trims = [];
      const original = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function(value, start, duration) {
        if (duration === .018) window.trims.push(value);
        return original.call(this, value, start, duration);
      };
    });
    await page.addInitScript(seen => {
      const key = 'gift:visit:1:/?r=';
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ opened: true, moments: seen ? ['letter','finale'] : [] }));
      localStorage.setItem('winter:first-steps:1', 'walk,jump,heart,trail');
      window.pulses = [];
      Object.defineProperty(navigator, 'vibrate', { value: pattern => { window.pulses.push(pattern); return true; } });
    }, width === 844);
    await page.goto('https://ui.test/?debug=hud&tier=1', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await enter();
    await page.evaluate(() => {
      window.levels = [];
      window.__ctx.bus.addEventListener('sound:volume', event => window.levels.push(event.detail));
    });
    await open(true);
    assert.equal(await locator('.ws-finale').isVisible(), width === 844);
    await shoot('sheet');
    await bounds();
    await quality('beautiful', 2);
    await quality('auto', 1);
    await quality('smooth', 0);
    const music = locator('.ws-level [name=music]');
    await music.tap({ position: { x: 95, y: 23 } });
    const effects = locator('.ws-level [name=effects]');
    await effects.press('Home');
    assert.equal(await effects.inputValue(), '0');
    await effects.press('End');
    for (const name of ['reduced', 'names', 'haptics']) await tap('.ws-toggles [name=' + name + ']');
    const wanted = await saved();
    assert.ok(wanted.music > 0 && wanted.music < 100);
    assert.deepEqual(wanted, { music: Number(await music.inputValue()), effects: 100, graphics: 'smooth', reduced: true, haptics: false, names: false });
    assert.deepEqual(await page.evaluate(() => window.levels.at(-1)), { music: wanted.music / 100, effects: 1 });
    if (hooks) {
      const trims = await page.evaluate(() => window.trims.slice(-8));
      console.log(width, 'AudioParam', trims.join(','));
      assert.deepEqual(trims, [wanted.music / 100, 0, 0, 0, wanted.music / 100, 1, 1, 1]);
    }
    console.log(width, JSON.stringify(wanted));
    await shoot('choices');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.winter-menu:focus');
    assert.equal(await locator('.winter-name').isVisible(), false);
    await page.evaluate(() => { window.pulses.length = 0; });
    if (hooks) await tap('.walk-jump');
    await open();
    assert.deepEqual(await page.evaluate(() => window.pulses), []);
    await tap('.winter-replay');
    await visible('.winter-hint[data-step=walk]');
    await shoot('guide');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enter();
    assert.equal(await tier(), 0);
    assert.deepEqual(await saved(), wanted);
    await open();
    assert.equal(await music.inputValue(), String(wanted.music));
    assert.equal(await locator('[value=smooth]').isChecked(), true);
    for (const name of ['reduced','haptics','names']) {
      assert.equal(await locator('.ws-toggles [name=' + name + ']').isChecked(), wanted[name]);
      await tap('.ws-toggles [name=' + name + ']');
    }
    await quality('auto', 1);
    await tap('.ws-close');
    await visible('.winter-menu .winter-name');
    assert.ok((await page.evaluate(() => window.pulses)).includes(8));
    if (hooks) {
      await tap('.walk-jump');
      await page.waitForFunction(() => window.pulses.includes(12));
    }
    if (width === 667) {
      await open();
      await page.goBack();
      await page.waitForSelector(panel, { state: 'hidden' });
      await visible('.winter-menu');
      await tap('.winter-menu');
      await tap('#gs-map[data-next=letter] .gs-route');
      await visible('.gs-letter:not([inert])');
      if (await locator('.gs-skip').isVisible()) await tap('.gs-skip');
      await tap('.gs-wish');
      await tap('.noel-film[open] .noel-skip');
      await tap('.noel-stay');
      await visible('.winter-menu');
      await open();
      await visible('.ws-finale');
      await bounds();
      await shoot('unlocked');
      await tap('.ws-intro');
      await visible('.gift-story[data-phase=intro] .gs-envelope');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.gs-intro')).opacity === '1' &&
        getComputedStyle(document.querySelector('.gs-explore')).opacity === '0');
      await shoot('envelope');
    } else {
      await open();
      await tap('.ws-finale');
      await visible('.noel-film[open] .noel-skip');
      assert.equal(await locator('.gift-story').getAttribute('data-phase'), 'finale');
      await shoot('finale');
      await tap('.noel-skip');
      await visible('.noel-film[open] .noel-card:not([inert]) h2');
      await tap('.noel-stay');
      await visible('.winter-menu');
    }
    assert.deepEqual(failures, []);
    console.log(width, 'ok');
  } catch (error) {
    console.error(failures, await page.evaluate(() => ({ dialogs: [...document.querySelectorAll('dialog[open]')].map(el => el.className),
      phase: document.querySelector('.gift-story')?.dataset.phase, focus: document.activeElement.className })));
    await shoot('failure');
    throw error;
  } finally { await page.close(); }
}

try {
  for (const size of [[667, 375], [844, 390]]) await check(...size);
} finally { await browser.close(); }
