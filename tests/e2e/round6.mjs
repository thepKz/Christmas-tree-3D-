import assert from 'node:assert/strict';
import { run, ready, dev, enter, perf, shot, startWalk } from './harness.mjs';

async function tree(open, data, tier) {
  const page = tier === 2 ? await open(1366, 768, false) : await open(667, 375);
  data.load = await ready(page, dev + '&tier=' + tier);
  await enter(page, { mobile: data.load.mobile });
  data.explore = await perf(page);
  assert.equal(data.explore.tier, tier);
  await shot(page, data.name + '-normal');
  const { STAR_Y, radius } = await page.evaluate(async () => {
    const { STAR_Y, radiusAt } = await import('/src/tree/profile.ts');
    const { scene, camera } = __ctx;
    const previous = scene.onBeforeRender;
    scene.onBeforeRender = function (...args) {
      previous.apply(this, args);
      if (args[2] !== camera || !window.qaView) return;
      camera.fov = 40;
      camera.position.fromArray(qaView.eye);
      camera.lookAt(...qaView.target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
    return { STAR_Y, radius: radiusAt(1.75) };
  });
  const views = [
    ['street', [0, 1.75, radius + 2], [0, 1.75, 0]],
    ['star', [0, STAR_Y, 2.12], [0, STAR_Y, 0]],
    ['cookie', [-.78, 1.75, 3.4], [-.56, 1.75, 2.5]],
    ['soldier', [.81, 1.69, 3.54], [.56, 1.69, 2.5]],
    ['gifts', [0, .56, 4.1], [0, .34, 0]],
    ['train', [0, .44, 3.88], [0, .23, 2.34]],
  ];
  data.views = [];
  for (const [name, eye, target] of views) {
    await page.evaluate(view => { window.qaView = view; }, { eye, target });
    await page.waitForFunction(eye => __ctx.camera.position.toArray().every((value, index) => Math.abs(value - eye[index]) < .001), eye);
    await page.waitForTimeout(550);
    if (name === 'train') {
      await page.waitForFunction(() => {
        const engine = __ctx.scene.getObjectByName('Đầu tàu');
        const point = engine.getWorldPosition(engine.position.clone());
        return point.z > 1.6 && point.x > .15 && point.x < .38;
      }, null, { timeout: 36000 });
    }
    await shot(page, data.name + '-' + name);
    const draw = await page.evaluate(() => {
      const { calls, triangles } = __ctx.renderer.info.render;
      return { calls, triangles, time: __ctx.uniforms.uTime.value };
    });
    assert(draw.calls && draw.triangles);
    data.views.push({ name, eye, target, ...draw });
  }
  data.checks.push('normal view and six inspection cameras');
}

export function meter() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (node, ...rest) {
    const result = connect.call(this, node, ...rest);
    if (this instanceof WaveShaperNode && node === this.context.destination) {
      window.ceiling = this.context.createAnalyser();
      connect.call(this, ceiling);
    }
    return result;
  };
}

export async function listen(page, data, step, muted) {
  await page.waitForFunction(() => window.ceiling?.context.state === 'running', null, { timeout: 15000 });
  await page.waitForTimeout(600);
  const sample = await page.evaluate(async () => {
    const values = new Float32Array(ceiling.fftSize);
    const start = ceiling.context.currentTime;
    let peak = 0;
    for (let index = 0; index < 20; index++) {
      await new Promise(resolve => setTimeout(resolve, 40));
      ceiling.getFloatTimeDomainData(values);
      for (const value of values) peak = Math.max(peak, Math.abs(value));
    }
    const sound = document.querySelector('.gs-sound');
    const stored = JSON.parse(localStorage.getItem('gift:visit:1:/?r=') || '{}');
    return { peak, seconds: ceiling.context.currentTime - start, title: sound.title,
      pressed: sound.getAttribute('aria-pressed'), saved: stored.muted };
  });
  data.audio.push({ step, muted, ...sample });
  assert.equal(sample.pressed, String(muted));
  assert.equal(sample.title, muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  assert.equal(sample.saved, muted);
  assert(sample.seconds > .5 && (muted ? sample.peak < .00001 : sample.peak > .0001), JSON.stringify(sample));
}

async function phone(open, data, width, height) {
  const page = await open(width, height);
  await page.addInitScript(meter);
  data.load = await ready(page);
  data.audio = [];
  const sound = page.locator('.gs-sound');
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  await sound.tap();
  await sound.tap();
  data.fullscreen = height === 844 || height === 915;
  await enter(page, { mobile: true, fullscreen: data.fullscreen });
  const rotate = page.locator('.gs-mobile[open][data-view=rotate]');
  const turn = async (landscape, name) => {
    const size = landscape ? { width: height, height: width } : { width, height };
    await page.setViewportSize(size);
    await rotate.waitFor({ state: landscape ? 'hidden' : 'visible' });
    await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height &&
      Math.abs(__ctx.camera.aspect - width / height) < .005, size);
    await page.waitForTimeout(700);
    const bounds = await page.evaluate(() => {
      const element = document.querySelector('.gs-mobile[open] section:not([hidden])') ||
        document.querySelector(__ctx.player?.active ? '.walk-jump' : '.gs-walk');
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { width: innerWidth, height: innerHeight, full: !!document.fullscreenElement,
        active: !!__ctx.player?.active, left, top, right, bottom, dialog: document.querySelector('dialog[open]')?.dataset.view };
    });
    data.turns.push({ name, ...bounds });
    await shot(page, data.name + '-' + name);
    assert(bounds.left >= -1 && bounds.right <= size.width + 1 && bounds.top >= -1 && bounds.bottom <= size.height + 1);
    assert.equal(bounds.dialog, landscape ? undefined : 'rotate');
  };
  data.turns = [];
  await turn(false, 'prompt');
  await turn(true, 'explore');
  await listen(page, data, 'on', false);
  await sound.tap();
  await listen(page, data, 'mute', true);
  await shot(page, data.name + '-mute');
  await startWalk(page);
  await turn(false, 'again');
  await turn(true, 'walk');
  await page.locator('.walk-jump').tap();
  await page.waitForFunction(() => __ctx.player.velocity.y > .1);
  await listen(page, data, 'jump', true);
  data.checks.push('portrait to landscape twice, jump');
  for (const [step, muted] of [['persist-mute', true], ['unmute', false], ['persist-on', false]]) {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
    await ready(page, null);
    await page.locator('.gs-welcome').waitFor();
    if (step === 'unmute') await sound.tap();
    assert.equal(await sound.getAttribute('aria-pressed'), String(muted));
    await shot(page, data.name + '-' + step);
    await page.locator('.gs-start:enabled').tap();
    await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
    await listen(page, data, step, muted);
  }
  data.checks.push('audio output and persisted mute/on after reload');
}

const cases = {};
for (const tier of [0, 1, 2]) cases['r6-tree-' + tier] = (open, data) => tree(open, data, tier);
for (const [width, height] of [[320, 568], [375, 667], [390, 844], [412, 915]]) {
  cases['r6-phone-' + height] = (open, data) => phone(open, data, width, height);
}
if (import.meta.main) {
  assert(process.argv.length > 2 && process.argv.slice(2).every(name => Object.hasOwn(cases, name)), 'Specify round 6 cases');
  await run(cases);
}
