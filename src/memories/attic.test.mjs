import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';

registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !/\.(css|ts)$/.test(specifier)) specifier += '.ts';
    return next(specifier, context);
  },
  load(url, context, next) {
    return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context);
  },
});
const { createMemories } = await import('./index.ts');
const { controls } = await import('../character/input.ts');
const { suspension } = await import('./attic.ts');
const { createLightbox } = await import('./lightbox.ts');

test('one through 24 prints: centred groups, enough space between adjacent clips and no overlap with piano', () => {
  for (let total = 1; total <= 24; total++) {
    const points = Array.from({ length: total }, (_, index) => suspension(index, total));
    for (const [index, { anchor, scale }] of points.entries()) {
      assert.ok(anchor.y - .507 * scale > 1.444);
      assert.ok(Math.abs(anchor.x) < 3.8 && Math.abs(anchor.z) < 3.24);
      if (index < 5) assert.ok(Math.abs(Math.abs(anchor.x) - .626) > .35);
      if (index) assert.ok(anchor.distanceTo(points[index - 1].anchor) > .435 * scale);
    }
  }
});

class Element extends EventTarget {
  style = { setProperty() {} };
  classList = { add() {}, toggle() {}, remove() {} };
  dataset = {};
  children = [];
  clientWidth = 667;
  selectors = new Map();
  querySelector(selector) {
    if (selector === 'video') return this.children.find(child => child instanceof Movie);
    if (!this.selectors.has(selector)) this.selectors.set(selector, new Element());
    return this.selectors.get(selector);
  }
  querySelectorAll(selector) {
    return [0, 1, 2].map(index => this.querySelector(selector + index));
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  contains(child) { return this.children.includes(child); }
  setAttribute(key, value) { this[key] = value; }
  toggleAttribute(key, value) { this[key] = value; }
  removeAttribute(key) { delete this[key]; }
  getAnimations() { return []; }
  getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  closest() { return null; }
  remove() {}
}

class Movie extends Element {
  videoWidth = 720;
  videoHeight = 720;
  play() { this.playing = true; return Promise.resolve(); }
  pause() { this.playing = false; }
  load() {}
}

function setup() {
  globalThis.document = Object.assign(new Element(), {
    body: new Element(), createElement: type => type === 'video' ? new Movie() : new Element(),
  });
  globalThis.HTMLVideoElement = Movie;
  const memories = ['image', 'video', 'image', 'image'].map((type, index) => ({
    type, src: `asset-${index}`, caption: `Ảnh ${index}`, date: index ? undefined : '24.12.2026',
  }));
  const events = [];
  const bus = new EventTarget();
  const ctx = { base: '/', config: { memories }, quality: { tier: 1 }, bus,
    emit: (event, detail) => events.push([event, detail.index ?? detail.name]),
  };
  const prints = memories.map((_, index) => ({ index, available: index !== 2, aspect: 1, frame: new THREE.Group() }));
  const viewer = createLightbox(ctx, prints, { matches: true });
  const [dialog] = document.body.children;
  const mat = dialog.querySelector('.memories-mat');
  return { dialog, mat, viewer, events, bus };
}

test('swipes skip missing photos and the separate film, preserving original indices and clearing missing dates', () => {
  const { viewer, dialog, mat, events } = setup();
  viewer.open(0, new THREE.Group());
  const [date] = dialog.querySelectorAll('.memories-details span');
  assert.equal(date.textContent, '24.12.2026');
  const swipe = { pointerType: 'touch', isPrimary: true, target: mat, clientX: 275, clientY: 90 };
  dialog.onpointerdown(swipe);
  dialog.onpointerup({ ...swipe, clientX: 122 });
  assert.equal(mat.children[0].src, '/gift/asset-3');
  assert.equal(dialog.querySelector('.memories-caption').textContent, 'Ảnh 3');
  assert.equal(date.textContent, '');
  assert.equal(dialog.querySelector('.memories-count').textContent, '02 / 02');
  dialog.querySelector('button2').onclick();
  assert.equal(mat.children[0].src, '/gift/asset-0');
  viewer.dispose();
  assert.deepEqual(events, [['memory:open', 0], ['sound:sfx', 'paper'], ['sound:sfx', 'tick'],
    ['sound:sfx', 'tick'], ['memory:close', 0]]);
});

test('projection uses one unmuted decoder, follows mute, restores poster and releases duck exactly once', () => {
  const { viewer, mat, events, bus } = setup();
  const frames = [];
  const screen = { frame: new THREE.Group(), display: (...args) => frames.push(args) };
  const mute = muted => bus.dispatchEvent(new CustomEvent('sound:mute', { detail: { muted } }));
  for (const reason of ['onended', 'onerror', 'hidden', 'exit']) {
    screen.frame.visible = true;
    viewer.open(1, screen.frame, screen);
    viewer.open(0);
    const [video] = mat.children;
    assert.ok(video.playing && video.playsInline && !video.muted);
    video.onloadeddata();
    const [texture, ratio] = frames.at(-1);
    assert.ok(texture.isVideoTexture && texture.image === video && ratio === 1);
    let disposed = 0;
    texture.addEventListener('dispose', () => disposed++);
    mute(true);
    assert.ok(video.muted);
    mute(false);
    if (reason === 'hidden') {
      document.hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
      document.hidden = false;
    } else if (reason === 'exit') viewer.close();
    else video[reason]();
    viewer.close();
    assert.equal(disposed, 1);
    assert.ok(!video.playing && !video.src && !mat.children.length);
    assert.deepEqual(frames.at(-1), []);
    assert.equal(screen.frame.visible, reason !== 'onerror');
    assert.deepEqual(events.splice(0), [['memory:open', 1], ['sound:sfx', 'tick'], ['memory:close', 1]]);
  }
  viewer.dispose();
});

test('projection ignores the opening click and closes only on a fresh tap, button or Escape', () => {
  const { viewer, dialog, mat, events } = setup();
  const screen = { frame: new THREE.Group(), display() {} };
  const start = { pointerId: 4, isPrimary: true, pointerType: 'touch', button: 0,
    clientX: 591, clientY: 188, target: dialog };
  const click = () => {
    const event = Object.assign(new Event('click', { cancelable: true }), { detail: 1 });
    if (dialog.dispatchEvent(event)) dialog.onclick?.(event);
  };
  try {
    for (const reason of ['tap', 'button', 'Escape']) {
      viewer.open(1, screen.frame, screen);
      const [video] = mat.children;
      click();
      assert.equal(viewer.active, 1, 'click retargeted from the canvas must not stop playback');
      dialog.onpointerdown(start);
      dialog.onpointercancel(start);
      click();
      dialog.onpointerdown(start);
      dialog.onpointermove({ ...start, clientY: 200 });
      dialog.onpointerup(start);
      click();
      dialog.onpointerdown(start);
      dialog.onpointerup({ ...start, pointerId: 5 });
      click();
      assert.ok(video.playing && dialog.open);
      if (reason === 'tap') {
        dialog.onpointerdown(start);
        dialog.onpointerup(start);
        click();
      } else if (reason === 'button') dialog.querySelector('button0').onclick();
      else dialog.onkeydown({ key: reason, preventDefault() {}, stopPropagation() {} });
      assert.ok(!video.playing && !dialog.open);
      assert.deepEqual(events.splice(0), [['memory:open', 1], ['sound:sfx', 'tick'], ['memory:close', 1]]);
    }
  } finally {
    viewer.dispose();
  }
});

test('a blocked play restores the room and a late rejection cannot close a newer memory', async () => {
  const { viewer, mat, events } = setup();
  const screen = { frame: new THREE.Group(), display() {} };
  const play = Movie.prototype.play;
  try {
    Movie.prototype.play = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    viewer.open(1, screen.frame, screen);
    await Promise.resolve();
    assert.equal(viewer.active, -1);
    assert.ok(screen.frame.visible);
    assert.deepEqual(events.at(-1), ['memory:close', 1]);
    viewer.open(1, screen.frame, screen);
    viewer.close();
    viewer.open(0, new THREE.Group());
    await Promise.resolve();
    assert.equal(viewer.active, 0);
    assert.equal(mat.children[0].src, '/gift/asset-0');
  } finally {
    Movie.prototype.play = play;
    viewer.dispose();
  }
});

const captures = [
  [667, 375, [[149, 107], [207, 107], [304, 111], [363, 111], [458, 107], [596, 188]]],
  [844, 390, [[229, 111], [292, 113], [392, 117], [453, 115], [550, 111], [695, 195]]],
];

for (const [width, height, points] of captures) test('V5 touch replay at ' + width + 'x' + height + ': five passes through the attic', async context => {
  const events = [];
  const canvas = new Element();
  const bus = new EventTarget();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, width / height, .025, 200);
  camera.position.set(0, 1.15, 1.02);
  camera.updateMatrixWorld();
  const room = new THREE.Group();
  room.name = 'interior_06';
  room.add(Object.assign(new THREE.Group(), { name: 'photo_ribbon_01' }));
  scene.add(room);
  const memories = Array.from({ length: 6 }, (_, index) => ({
    type: index === 3 ? 'video' : 'image', src: 'file-' + index, poster: 'poster', caption: 'Ảnh ' + index,
  }));
  globalThis.Element = Element;
  globalThis.HTMLVideoElement = Movie;
  globalThis.PointerEvent = class extends Event {
    constructor(type, { bubbles, cancelable, ...data }) {
      super(type, { bubbles, cancelable });
      Object.assign(this, data);
    }
  };
  globalThis.window = new EventTarget();
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => 'serif' });
  globalThis.Path2D = class {};
  let blocked = false;
  globalThis.document = Object.assign(new Element(), {
    documentElement: new Element(), body: new Element(), querySelector: () => blocked ? {} : null,
    createElement: type => type === 'video' ? new Movie() : new Element(),
  });
  context.mock.method(THREE.ImageLoader.prototype, 'loadAsync', async url =>
    url.endsWith('file-0') ? { width: 936, height: 1024 } : { width: 1024, height: 683 });
  context.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
  const module = await createMemories({
    scene, camera, canvas, envMap: null, config: { memories }, quality: { tier: 1 }, base: '/', bus, interactive: [],
    uniforms: { uTime: { value: 1 }, uReveal: { value: 1 }, uWind: { value: 0 } },
    emit: (name, detail) => events.push([name, detail.index ?? detail.name]),
  });
  context.after(() => module.dispose());
  let orbit = 0;
  const movement = controls(canvas, { interrupt() {}, wake() {}, orbit(delta) { orbit += delta; } },
    () => {}, () => {}, () => {}, 'Em');
  context.after(() => movement.dispose());
  movement.visible(true);
  const [dialog, , hud] = document.body.children;
  const zone = hud.querySelector('.walk-zone');
  zone.closest = selector => selector === '.walk-zone' ? zone : null;
  zone.getBoundingClientRect = () => ({ left: 18, top: height * .28, right: width * .46, bottom: height - 18 });
  const enter = () => bus.dispatchEvent(new CustomEvent('world:enter', { detail: { house: 'house_06' } }));
  const send = (target, type, [clientX, clientY], pointerId = 1) => {
    const event = new PointerEvent(type, { clientX, clientY, pointerId, pointerType: 'touch', isPrimary: pointerId === 1,
      button: 0, buttons: 1, bubbles: true, cancelable: true });
    Object.defineProperty(event, 'target', { value: target });
    document.dispatchEvent(event);
    if (!event.cancelBubble) target.dispatchEvent(event);
  };
  const moving = () => {
    const { forward, right } = movement.read();
    return Math.hypot(forward, right) > 0;
  };
  enter();
  for (let pass = 0; pass < 5; pass++) {
    for (const [slot, index] of [0, 1, 2, 4, 5, 3].entries()) {
      const target = slot < 3 ? zone : canvas;
      send(target, 'pointerdown', points[slot]);
      assert.equal(moving(), false, 'tap moved player at slot ' + slot + ', pass ' + pass);
      send(target, 'pointerup', points[slot]);
      dialog.dispatchEvent(Object.assign(new Event('click', { cancelable: true }), { detail: 1 }));
      assert.ok(dialog.open, 'missed slot ' + slot);
      const [media] = dialog.querySelector('.memories-mat').children;
      assert.equal(media.src, '/gift/file-' + index);
      if (index === 3) {
        assert.ok(media.playing);
        media.onloadeddata();
        media.onplaying();
      }
      dialog.querySelector('button0').onclick();
      assert.deepEqual(events.splice(0), [['memory:open', index], ['sound:sfx', index === 3 ? 'tick' : 'paper'], ['memory:close', index]]);
    }
  }
  send(zone, 'pointerdown', points[0]);
  send(zone, 'pointermove', [points[0][0] + 40, points[0][1]]);
  assert.ok(moving());
  send(zone, 'pointerup', points[0]);
  assert.ok(!moving());
  send(canvas, 'pointerdown', points[4]);
  send(canvas, 'pointermove', [points[4][0] - 30, points[4][1]]);
  send(canvas, 'pointerup', points[4]);
  assert.equal(orbit, -30);
  send(zone, 'pointerdown', [32, 225]);
  assert.ok(moving(), 'an empty part of the zone still activates the joystick on contact');
  send(zone, 'pointerup', [32, 225]);
  assert.ok(!moving());
  for (const interrupt of ['pointercancel', 'lostpointercapture']) {
    send(zone, 'pointerdown', points[1]);
    send(zone, interrupt, points[1]);
    send(zone, 'pointerup', points[1]);
  }
  send(zone, 'pointerdown', points[0]);
  send(canvas, 'pointerdown', points[4], 2);
  send(canvas, 'pointerup', points[4], 2);
  send(zone, 'pointerup', points[0]);
  for (const target of [zone, canvas]) {
    send(target, 'pointerdown', points[2]);
    blocked = true;
    send(target, 'pointerup', points[2]);
    send(target, 'pointerdown', points[2]);
    assert.ok(!moving());
    send(target, 'pointerup', points[2]);
    blocked = false;
  }
  send(zone, 'pointerdown', points[0]);
  bus.dispatchEvent(new Event('world:exit'));
  enter();
  send(zone, 'pointerup', points[0]);
  assert.deepEqual(events, []);
});
