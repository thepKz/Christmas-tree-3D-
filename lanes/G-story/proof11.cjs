const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const [variant = 'after', tier = '0', mode = 'full'] = process.argv.slice(2);
const baseline = variant === 'before';
const dist = path.resolve(baseline ? 'assets-src/G-story/r11/baseline' : 'dist');
const out = path.join(__dirname, 'proof11', variant);
const origin = 'http://localhost';
const viewport = { width: 844, height: 390 };
fs.mkdirSync(out, { recursive: true });

async function capture(browser) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    locale: 'vi-VN', serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (/module .* skipped|Shader Error|WebGL: INVALID/.test(msg.text())) errors.push(msg.text().slice(0, 250));
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(dist, decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!file.startsWith(dist + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      return route.fulfill({ status: 404 });
    }
    await route.fulfill({ path: file });
  });
  const wait = ms => page.waitForTimeout(ms);
  const tap = selector => page.locator(selector).tap();
  const shot = async name => {
    await page.screenshot({ path: path.join(out, name + '.jpg'), scale: 'css', quality: 91 });
    const sample = await page.evaluate(name => {
      if (name === 'sleigh') return window.seat;
      const { scene, uniforms, renderer, camera } = __ctx;
      const cast = scene.getObjectByName('character');
      const point = (node, key) => node.getObjectByName(key).getWorldPosition(camera.position.clone());
      const pair = ['him', 'her'].map(role => {
        const body = cast.getObjectByName(role);
        const arm = 'J_Bip_' + (role === 'her' ? 'R' : 'L') + '_';
        const palm = point(body, arm + 'Middle1').lerp(point(body, arm + 'Hand'), .5);
        const drop = ['L', 'R'].map(side => {
          const joint = 'J_Bip_' + side + '_';
          return point(body, joint + 'UpperArm').y - point(body, joint + 'Hand').y;
        });
        const blink = body.getObjectByName('Face').morphTargetInfluences[13];
        const head = point(body, 'J_Bip_C_Head');
        return { role, drop, blink, palm, head: head.project(camera).toArray(), held: body.held };
      });
      const at = uniforms.uTime.value - (window.birth || 0);
      const { calls, triangles } = renderer.info.render;
      return { at, calls, triangles, visible: cast.visible, gap: pair[0].palm.distanceTo(pair[1].palm), pair };
    }, name);
    console.log(name, JSON.stringify(sample, (key, value) => typeof value === 'number' ? +value.toFixed(4) : value));
    return sample;
  };
  try {
    await page.goto(origin + '/?debug=story&tier=' + tier, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 90000 });
    await page.evaluate(() => {
      const { bus, uniforms } = __ctx;
      bus.addEventListener('finale:heart', () => { window.birth = uniforms.uTime.value; });
    });
    await tap('.gs-start');
    await page.locator('[data-phase=explore]').waitFor();
    const skip = page.locator('.gs-mobile[open] [data-act=skip]');
    if (await skip.isVisible()) await skip.tap();
    await page.waitForFunction(() => ['her', 'him'].every(role => __ctx.scene.getObjectByName('character')
      .getObjectByName(role).getObjectByName('J_Bip_C_Head')));
    console.log('Chrome', browser.version(), await page.evaluate(() => ({ tier: __ctx.quality.tier,
      size: [innerWidth, innerHeight], buffer: [__ctx.canvas.width, __ctx.canvas.height] })));
    if (mode === 'full') await village(page, tap, shot);
    await tap('.gs-read');
    await tap('.gs-skip');
    await wait(720);
    if (mode === 'full') await shot('letter');
    await tap('.gs-wish');
    await page.locator('.noel-film[open]').waitFor();
    await finale(page, shot, tap);
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(errors, await page.evaluate(() => ({ phase: document.querySelector('.gift-story')?.dataset.phase,
      dialogs: [...document.querySelectorAll('dialog[open]')].map(dialog => dialog.className), t: window.__ctx?.uniforms.uTime.value })));
    await page.screenshot({ path: 'assets-src/G-story/r11/error.jpg', scale: 'css' });
    throw error;
  }
}

async function village(page, tap, shot) {
  await page.locator('.memories-enter').first().focus();
  await page.keyboard.press('Enter');
  await page.locator('.memories-view[open]').waitFor();
  await page.waitForTimeout(920);
  await shot('memory');
  await tap('.memories-close');
  await page.waitForTimeout(1400);
  await tap('.gs-walk');
  await tap('.qs-together');
  await tap('.qs-arc [data-action=photo]');
  await page.getByText('Đêm đông', { exact: true }).tap();
  await page.locator('.qs-frame').waitFor();
  await page.waitForTimeout(1700);
  await shot('photo');
  await page.locator('.qs-frame').waitFor({ state: 'hidden' });
  await page.evaluate(() => {
    const { player, world } = __ctx;
    player.position.set(-3.8, world.groundHeight(-3.8, 4.5), 4.5);
    player.velocity.setScalar(0);
  });
  await tap('.winter-prompt[data-kind=santa]');
  await page.waitForTimeout(920);
  await shot('santa');
  for (const text of ['Tiếp', 'Tiếp', 'Nhận quà', 'Lên xe']) await page.locator('.noel-next', { hasText: text }).tap();
  await page.locator('.noel-ride[open]').waitFor();
  await page.evaluate(() => {
    const { scene, camera } = __ctx;
    const after = window.afterRide = scene.onAfterRender;
    scene.onAfterRender = function (...args) {
      if (args[2] === camera) {
        window.seat = ['her', 'him'].map(role => {
          const body = scene.getObjectByName('character').getObjectByName(role);
          const at = key => body.getObjectByName(key).getWorldPosition(camera.position.clone());
          const knee = at('J_Bip_L_LowerLeg').sub(at('J_Bip_L_UpperLeg'));
          const control = at('leftLowerLeg').sub(at('leftUpperLeg'));
          return { role, kneeDrop: -knee.y, controlDrop: -control.y, held: body.held };
        });
      }
      after.apply(this, args);
    };
    const now = performance.now.bind(performance);
    performance.now = () => now() + 36000;
  });
  await page.waitForTimeout(1350);
  const riders = await shot('sleigh');
  if (!baseline) assert.ok(riders.every(actor => !actor.held && Math.abs(actor.kneeDrop - actor.controlDrop) < .01));
  await page.evaluate(() => { __ctx.scene.onAfterRender = window.afterRide; });
  await tap('.noel-ride button');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !__ctx.player?.active);
}

async function finale(page, shot, tap) {
  const state = () => page.evaluate(() => {
    const group = __ctx.scene.getObjectByName('character');
    return ['her', 'him'].map(role => {
      const actor = group.getObjectByName(role);
      const pose = ['hips', 'spine', 'head', 'leftUpperArm', 'rightUpperArm', 'leftHand', 'rightHand'].map(joint => {
        const bone = actor.getObjectByName(joint);
        return [bone.position.toArray(), bone.rotation.toArray()];
      });
      return [group.visible, actor.visible, actor.held, actor.position.toArray(), actor.rotation.toArray(), pose];
    });
  });
  const saved = await state();
  await page.evaluate(() => {
    const now = performance.now();
    performance.now = () => now;
  });
  await page.waitForTimeout(350);
  const origin = await page.evaluate(() => performance.now() - __ctx.uniforms.uTime.value * 1000);
  const seek = async time => {
    await page.evaluate(([start, seconds]) => {
      const frame = start + (window.birth + seconds) * 1000;
      performance.now = () => frame;
    }, [origin, time]);
    await page.waitForFunction(seconds => Math.abs(__ctx.uniforms.uTime.value - window.birth - seconds) < .01, time);
    await page.waitForTimeout(120);
  };
  const beats = mode === 'full' ? [[17.47, 'blink'], [18.9, 'glance']] :
    [[12, 'wide'], [15.85, 'sky'], [16.99, 'his-blink'], [17.47, 'blink'], [18.9, 'glance'], [21.7, 'close']];
  for (const [at, name] of beats) {
    await seek(at);
    const result = await shot(mode === 'full' ? 'walk-' + name : name);
    assert.ok(Math.abs(result.at - at) < .03);
    if (!baseline) {
      assert.ok(result.visible && result.gap < .075);
      for (const actor of result.pair) {
        assert.ok(!actor.held && Math.min(...actor.drop) > .07);
        const closed = name === (actor.role === 'her' ? 'blink' : 'his-blink');
        assert.equal(actor.blink, Number(closed));
      }
    }
  }
  await tap('.noel-skip');
  await page.locator('.noel-card:not([inert])').waitFor();
  assert.deepEqual(await state(), saved);
  if (mode === 'direct') {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tap('.noel-replay');
    await seek(6);
    const still = await shot('reduced');
    if (!baseline) assert.ok(still.visible && still.gap < .075);
    await seek(14.1);
    await page.locator('.noel-card:not([inert])').waitFor();
    assert.deepEqual(await state(), saved);
    await page.evaluate(() => {
      const base = performance.now() - Date.now();
      performance.now = () => base + Date.now();
    });
    await tap('.noel-stay');
    await page.waitForFunction(() => __ctx.player?.active);
    await page.waitForTimeout(300);
    const back = await shot('return');
    assert.ok(back.visible && back.pair.every(actor => Math.min(...actor.drop) > .2));
  }
  console.log('OK', variant, mode, tier);
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--enable-gpu', '--mute-audio'] });
  try { await capture(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
