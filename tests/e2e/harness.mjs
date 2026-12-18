import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const round = process.argv.slice(2).find(name => /^r(?:[5-9]|10|11)-/.test(name))?.split('-')[0] ?? 'r4';
export const output = 'assets-src/V-qa/' + round;
export const dev = `http://127.0.0.1:${process.env.QA_PORT ?? 5190}/?debug=perf`;
const redact = text => text.replace(/([?#&](?:r|k|token)=)[\w-]+/g, '$1…');
mkdirSync(output, { recursive: true });

export async function run(cases, { twoBrowsers = false, args = [] } = {}) {
  const launch = () => chromium.launch({ executablePath: process.env.QA_CHROME, args });
  const browser = await launch();
  let peer;
  try {
    if (twoBrowsers) peer = await launch();
    for (const [name, test] of Object.entries(cases)) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
      const data = { name, chromium: browser.version(), console: [], checks: [] };
      const contexts = [];
      async function open(width, height, touch = true, serviceWorkers = 'allow') {
        const mobile = Math.min(width, height) < 600;
        const host = peer && contexts.length === 1 ? peer : browser;
        const context = await host.newContext({ viewport: { width, height }, screen: { width, height },
          hasTouch: touch, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1, locale: 'vi-VN', serviceWorkers });
        contexts.push(context);
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        const tab = contexts.length;
        const log = (type, msg) => {
          const text = redact(msg).slice(0, 400);
          const entry = data.console.find(item => item.tab === tab && item.type === type && item.text === text);
          if (entry) entry.count++;
          else data.console.push({ tab, type, text, count: 1 });
        };
        page.on('console', msg => {
          if (['error', 'warning'].includes(msg.type())) log(msg.type(), msg.text());
        });
        page.on('pageerror', err => log('pageerror', err.stack || err.message));
        page.on('response', res => { if (res.status() >= 400) log('http', `${res.status()} ${res.url()}`); });
        page.on('requestfailed', req => log('request', `${req.method()} ${req.failure().errorText} ${req.url()}`));
        await page.addInitScript(() => {
          performance.setResourceTimingBufferSize(2000);
          window.qaEvents = [];
          document.addEventListener('visibilitychange', () => qaEvents.push(document.visibilityState));
          addEventListener('scene-ready', () => {
            window.qaReady = Math.round(performance.now());
            for (const key of ['story:phase', 'mode:change', 'net:emote', 'sound:mute', 'sound:sfx']) {
              window.__ctx?.bus.addEventListener(key, ({ detail }) => {
                if (key !== 'sound:sfx' || ['jump', 'santa'].includes(detail.name)) qaEvents.push([key, detail]);
              });
            }
          });
        });
        return page;
      }
      try {
        await test(open, data);
        assert(!data.console.some(msg => msg.type === 'pageerror'), 'Uncaught page error');
        data.completed = true;
      } catch (error) {
        process.exitCode = 1;
        data.failure = redact(error.stack).slice(0, 1250);
        console.error(data.failure);
        for (const [index, context] of contexts.entries()) {
          const page = context.pages()[0];
          if (page) await shot(page, `${name}-failure-${index}`).catch(() => {});
        }
      } finally {
        for (const context of contexts) await context.close();
        writeFileSync(`${output}/${name}.json`, JSON.stringify(data, null, 2) + '\n');
        console.log(name, data.completed ? 'RECORDED' : 'FAILED', data.checks.join(', '), 'console groups:', data.console.length);
      }
    }
  } finally { await Promise.all([peer?.close(), browser.close()]); }
}

export function shot(page, name) {
  return page.screenshot({ path: `${output}/${name}.jpg`, quality: 92, scale: 'css', timeout: 15000 });
}

export async function activate(page, target) {
  const control = typeof target === 'string' ? page.locator(target) : target;
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await control.tap();
  else await control.click();
}

export async function hud(page, selector) {
  if (!await page.locator(selector).isVisible()) await activate(page, '.winter-menu[aria-expanded=false]');
  await activate(page, selector);
}

export async function ready(page, url = dev) {
  if (url) await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  await page.locator('[data-j]').waitFor();
  await page.keyboard.press('Control+Shift+d');
  await page.locator('[data-j]').waitFor({ state: 'detached' });
  return page.evaluate(() => {
    const gl = __ctx.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { readyMs: qaReady, width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      mobile: __ctx.quality.isMobile, memories: __ctx.config.memories.length };
  });
}

export async function perf(page) {
  await page.waitForTimeout(2500);
  const toggle = () => page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', ctrlKey: true, shiftKey: true }));
  });
  await toggle();
  const [report] = await Promise.all([
    page.waitForEvent('console', msg => msg.text().startsWith('[perf]')),
    page.locator('[data-j]').evaluate(button => button.click()),
  ]);
  const json = await report.args()[1].jsonValue();
  await toggle();
  assert(json.calls > 0 && json.triangles > 0 && json.fps > 0);
  return json;
}

export function phase(page, value) {
  return page.locator(`.gift-story[data-phase="${value}"]`).waitFor({ state: 'attached', timeout: 25000 });
}

export async function enter(page, { mobile, fullscreen, name } = {}) {
  await activate(page, '.gs-envelope');
  await phase(page, 'reveal');
  await phase(page, 'explore');
  if (mobile) {
    await page.locator('.gs-mobile[open] [data-act="enter"]').waitFor();
    if (name) await shot(page, `${name}-prompt`);
    await page.locator(`[data-act="${fullscreen ? 'enter' : 'skip'}"]`).tap();
    if (fullscreen) await page.waitForFunction(() => !!document.fullscreenElement);
    await page.locator('.gs-mobile[open][data-view="fullscreen"]').waitFor({ state: 'detached' });
  }
  await page.waitForFunction(() => __ctx.uniforms.uReveal.value > .99);
  await page.waitForTimeout(700);
}

export async function startWalk(page) {
  await activate(page, '.gs-walk');
  await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
  await page.waitForTimeout(700);
}

export async function back(page, data) {
  data.back = await page.evaluate(() => ({
    display: getComputedStyle(document.querySelector('.gs-explore')).display,
    backVisible: !!document.querySelector('.gs-back').getClientRects().length,
    nearbyVisible: !!document.querySelector('.gs-photo').getClientRects().length,
  }));
  if (data.back.backVisible) await page.locator('.gs-back').tap();
  else {
    await page.locator('[data-role="home"]').tap();
    await page.waitForTimeout(550);
    data.back.stillWalking = await page.evaluate(() => !!__ctx.player?.active);
    await shot(page, `${data.name}-home`);
    if (data.back.stillWalking) {
      data.checks.push('touch back unavailable: Escape workaround');
      await page.keyboard.press('Escape');
    }
  }
  await page.waitForFunction(() => !__ctx.player?.active && !document.querySelector('.gs-walk').hidden);
  await page.waitForTimeout(700);
}
