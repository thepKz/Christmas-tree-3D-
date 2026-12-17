import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';

registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) specifier += '.ts';
    return next(specifier, context);
  },
});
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
