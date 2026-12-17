import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entryHint, powerSaving, offerCopy } from './arrival.ts';
import { roomPresence } from './walk.ts';

test('show the private handoff in embedded browsers, not native or installed apps', () => {
  for (const marker of ['Zalo/24.4', 'Instagram 350.0', '[FBAN/MessengerForiOS;', 'FB_IAB/MESSENGER', '; wv)']) {
    assert.equal(entryHint('Mozilla/5.0 ' + marker, false), true);
    assert.equal(entryHint('Mozilla/5.0 ' + marker, true), false);
  }
  assert.equal(entryHint('Mozilla/5.0 (iPhone) Version/17 Mobile/15E148 Safari/604.1', false), false);
  assert.equal(entryHint('Mozilla/5.0 (Linux; Android 12) Chrome/136.0 Mobile Safari/537.36', false), false);
});

test('the explicit mobile frame preference wins over the tier', () => {
  assert.equal(powerSaving(1, '30'), true);
  assert.equal(powerSaving(0, '60'), false);
  assert.equal(powerSaving(0, null), true);
  assert.equal(powerSaving(1, null), false);
});

function replace(context, key, value) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  });
}

test('clipboard refusal only exposes the complete private link on an explicit tap', async context => {
  const button = {}, field = { hidden: true, focus() {}, select() { this.selected = true; } };
  const block = { isConnected: true, querySelector: tag => tag === 'input' ? field : button };
  const href = 'https://example.invalid/?r=demo#k=fixture';
  replace(context, 'location', { href });
  replace(context, 'document', { createElement: () => block });
  replace(context, 'navigator', { userAgent: 'Zalo', clipboard: { writeText() { throw Error('denied'); } } });
  replace(context, 'matchMedia', () => ({ matches: false }));
  offerCopy({ querySelector: () => ({ append() {} }) });
  assert.equal(field.value, undefined);
  assert.ok(!block.innerHTML.includes(href));
  await button.onclick();
  assert.equal(field.hidden, false);
  assert.equal(field.value, href);
  assert.ok(field.selected);
});

test('late room rejection is distinct from offline, replacement or a busy room; observer is detached', context => {
  const dot = { dataset: { state: 'solo' } };
  const label = { toggleAttribute() {} };
  const controller = new AbortController();
  let update, stopped = false, rejected = 0;
  replace(context, 'document', { querySelector: () => dot });
  replace(context, 'MutationObserver', class {
    constructor(callback) { update = callback; }
    observe() {}
    disconnect() { stopped = true; }
  });
  roomPresence({ bus: new EventTarget() }, label, controller.signal, () => rejected++);
  for (const state of ['connected', 'full', 'replaced', 'solo']) {
    dot.dataset.state = state;
    update();
    assert.equal(label.hidden, state !== 'connected');
    assert.equal(rejected, 0);
  }
  dot.dataset.state = 'wrong';
  update();
  assert.equal(rejected, 1);
  assert.ok(label.hidden);
  controller.abort();
  assert.ok(stopped);
});
