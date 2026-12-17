import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setImmediate as settle } from 'node:timers/promises';
import { PerspectiveCamera, Vector3 } from 'three';
import { audio } from './audio.ts';

const loader = registerHooks({
  resolve(request, context, next) {
    if (request.endsWith('.css')) return { shortCircuit: true, url: 'data:text/javascript,' };
    if (request.endsWith('social-rules')) return next(request + '.ts', context);
    return next(request, context);
  },
});
const { hud } = await import('./hud.ts');
loader.deregister();

class NodeStub extends EventTarget {
  children = [];
  value = '';
  style = { setProperty() {} };
  classList = { add() {}, remove() {}, toggle() {} };
  dataset = {};
  constructor(tag) { super(); this.tag = tag; }
  append(node) { this.children.push(node); node.parent = this; }
  replaceChildren() { this.children = []; }
  remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
  setAttribute(name, value) { this[name] = value; }
  focus() {}
  requestSubmit() { this.onsubmit(new Event('submit')); }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0]; }
  get tree() { return [this, ...this.children.flatMap(child => child.tree)]; }
}

test('HUD events: NFC, IME, emoji, safe text, stacked bubbles, expiry, invite and dispose', () => {
  const body = new NodeStub('body');
  globalThis.window = new EventTarget();
  globalThis.innerWidth = 375;
  globalThis.innerHeight = 812;
  globalThis.document = { body, createElement: tag => new NodeStub(tag), createElementNS: (_, tag) => new NodeStub(tag) };
  const sent = [], controller = new AbortController();
  const camera = new PerspectiveCamera(43, innerWidth / innerHeight, .1, 100);
  const renderer = { getSize: target => target.set(375, 812) };
  const ctx = { camera, renderer, base: './', quality: { tier: 0 }, uniforms: { uTime: { value: 0 } } };
  const ui = hud(ctx, { chat: value => sent.push(value), press() {}, unlock() {}, accept: text => sent.push(text) }, controller.signal, false);
  ui.show(true);
  const field = body.tree.find(node => node.tag === 'input');
  field.dispatchEvent(new Event('compositionstart'));
  field.value = 'Nhớ em';
  field.parent.requestSubmit();
  field.onkeydown({ key: 'Enter', isComposing: true });
  assert.deepEqual(sent, []);
  field.dispatchEvent(new Event('compositionend'));
  field.onkeydown({ key: 'Enter', preventDefault() {} });
  field.value = '🥰'.repeat(201);
  field.oninput();
  field.parent.requestSubmit();
  assert.deepEqual(sent, ['Nhớ em', '🥰'.repeat(200)]);
  const message = '<img src=x>';
  for (let index = 0; index < 4; index++) ui.say(true, message, 'her');
  ui.say(false, 'Ngắm cây thông nhé!', 'him');
  const update = time => ui.update(time, true, new Vector3(.1, 1, -4), new Vector3(-.1, 1, -4), 0);
  const speech = () => body.tree.filter(node => node.className === 'qs-speech');
  update(.05);
  assert.equal(speech().length, 4);
  const [ink, rest] = speech()[0].firstChild.children;
  assert.equal(ink.textContent, '<i');
  assert.equal(ink.textContent + rest.textContent, message);
  assert.deepEqual(body.tree.filter(node => node.className?.startsWith('qs-stack')).map(stack => stack.dataset.side), ['right', 'left']);
  update(1);
  assert.equal(ink.textContent, message);
  assert.equal(rest.textContent, '');
  ui.update(2, true, new Vector3(.1, 1, -4), new Vector3(-.1, 1, 4), 0);
  assert.equal(speech()[0].parent.dataset.side, '');
  assert.equal(speech().at(-1).parent.hidden, true);
  assert.equal(body.tree.some(node => node.tag === 'img'), false);
  update(6.5);
  assert.equal(speech().length, 0);
  ui.pair({ kind: 'lantern', mine: false, text: 'An lành' });
  const wish = body.tree.find(node => node.tag === 'input' && node !== field);
  wish.value = 'Mình đi cùng nhau';
  wish.parent.requestSubmit();
  assert.equal(sent.at(-1), 'Mình đi cùng nhau');
  controller.abort();
  assert.equal(body.children.length, 0);
});

test('walk HUD: distance, icons, tap vs hold, T selects; Q/E and IME stay untouched', async () => {
  const body = new NodeStub('body');
  globalThis.window = Object.assign(new EventTarget(), { setTimeout });
  globalThis.document = { body, createElement: tag => new NodeStub(tag), createElementNS: (_, tag) => new NodeStub(tag) };
  const sent = [], controller = new AbortController();
  const ctx = { camera: new PerspectiveCamera(), base: './', quality: { tier: 1 } };
  const ui = hud(ctx, { chat: text => sent.push(text), invite: kind => sent.push(kind), unlock() {} }, controller.signal, false);
  const find = name => body.tree.find(node => node.className === name);
  const bar = find('qs-bar'), arc = find('qs-arc'), wheel = find('qs-wheel'), chat = bar.firstChild;
  const key = (code, type = 'keydown', isComposing = false) => !window.dispatchEvent(Object.assign(
    new Event(type, { cancelable: true }), { code, key: code.slice(-1), isComposing }));
  const step = close => ui.update(0, close, new Vector3(), new Vector3(), 0);
  ui.show(true);
  step(false);
  assert.ok(arc.hidden);
  step(true);
  assert.ok(!arc.hidden);
  assert.deepEqual(arc.children.map(button => button.dataset.action), ['hug', 'hands', 'dance', 'sit', 'throw', 'photo', 'more']);
  assert.ok([...bar.children, ...arc.children].every(button => button['aria-label'] && !button.textContent));
  arc.firstChild.onclick();
  assert.deepEqual(sent, ['hug']);
  assert.ok(!key('KeyQ') && !key('KeyE') && !key('KeyT', 'keydown', true) && wheel.hidden);
  assert.ok(key('KeyT') && !wheel.hidden && arc.hidden);
  key('Digit2');
  key('KeyT', 'keyup');
  assert.deepEqual(sent, ['hug', 'Lại đây nè']);
  chat.setPointerCapture = () => {};
  const event = { pointerId: 7, button: 0, type: 'pointerup' };
  chat.onpointerdown(event);
  chat.onpointerup(event);
  chat.onclick();
  const log = body.tree.find(node => node.dataset.mobileChat === '');
  assert.ok(!log.hidden && wheel.hidden);
  chat.onclick();
  chat.onpointerdown(event);
  chat.onpointerup({ ...event, pointerId: 1 });
  await new Promise(resolve => setTimeout(resolve, 350));
  chat.onpointerup(event);
  chat.onclick();
  assert.ok(!wheel.hidden && log.hidden);
  key('Escape');
  assert.ok(wheel.hidden && !arc.hidden);
  ui.pair({ mine: true, active: true, kind: 'sit' });
  assert.ok(arc.hidden);
  ui.pair();
  step(false);
  assert.ok(arc.hidden);
  controller.abort();
});

test('compact wheel follows proximity and bench, yields to dialogs and resets on resize', () => {
  const body = new NodeStub('body'), compact = Object.assign(new EventTarget(), { matches: true });
  globalThis.window = Object.assign(new EventTarget(), { matchMedia: () => compact });
  globalThis.document = { body, createElement: tag => new NodeStub(tag), createElementNS: (_, tag) => new NodeStub(tag) };
  const sent = [], controller = new AbortController();
  const ctx = { camera: new PerspectiveCamera(), base: './', quality: { tier: 1 } };
  const ui = hud(ctx, { invite: kind => sent.push(kind), press() {}, unlock() {} }, controller.signal, true);
  const step = (close, bench) => ui.update(0, close, new Vector3(), new Vector3(), 0, bench);
  const heart = body.tree.find(node => node['aria-controls'] === 'qs-actions');
  const arc = body.tree.find(node => node.id === 'qs-actions');
  ui.show(true);
  assert.ok(heart.hidden && arc.hidden);
  step(true, false);
  assert.ok(!heart.hidden && arc.hidden);
  assert.match(heart['aria-label'], /Ôm nhau/);
  heart.onclick();
  assert.deepEqual(sent, []);
  assert.equal(heart['aria-expanded'], 'true');
  step(true, true);
  assert.match(heart['aria-label'], /Ngồi bên nhau/);
  assert.ok(!arc.hidden);
  arc.children.find(node => node.dataset.action === 'sit').onclick();
  assert.deepEqual(sent, ['sit']);
  assert.ok(arc.hidden);
  heart.onclick();
  window.dispatchEvent(new Event('pointerdown'));
  assert.ok(arc.hidden && !heart.hidden);
  heart.onclick();
  window.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Escape' }));
  assert.ok(arc.hidden && !heart.hidden);
  heart.onclick();
  ui.pair({ mine: false, kind: 'hug' });
  assert.ok(arc.hidden && heart.hidden);
  ui.pair();
  assert.ok(arc.hidden && !heart.hidden);
  heart.onclick();
  step(false, false);
  assert.ok(arc.hidden && heart.hidden);
  step(true, false);
  compact.matches = false;
  compact.dispatchEvent(new Event('change'));
  assert.ok(!arc.hidden && heart.hidden);
  compact.matches = true;
  compact.dispatchEvent(new Event('change'));
  assert.ok(arc.hidden && !heart.hidden);
  controller.abort();
});

test('mic refusal is silent, tracks granted after keyup are stopped', async () => {
  const packets = [];
  let stopped = false, allow = false;
  globalThis.window = new EventTarget();
  globalThis.AudioContext = window.AudioContext = class { async close() {} };
  window.RTCPeerConnection = class {};
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
    async getUserMedia() {
      if (!allow) throw new Error('denied');
      return { getTracks: () => [{ stop() { stopped = true; } }] };
    },
  } });
  const voice = audio(op => { packets.push(op); return true; }, () => {});
  voice.toggle();
  await settle();
  allow = true;
  voice.press(true);
  voice.press(false);
  await settle();
  assert.ok(stopped);
  assert.deepEqual(packets, []);
  voice.dispose();
});
