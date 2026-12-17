import test from 'node:test';
import assert from 'node:assert/strict';
import { readPreferences, savePreferences, setGraphics, setVolume, settingsKey } from './preferences.ts';

const defaults = { music: 100, effects: 100, graphics: 'auto', reduced: false, haptics: true, names: true };

function storage(context, items) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: items, configurable: true });
  context.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
}

test('Tùy chọn lưu cả số 0 và giá trị tắt, không ghi đè tiến trình', context => {
  const values = new Map();
  storage(context, { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
  assert.deepEqual(readPreferences(), defaults);
  const saved = { music: 0, effects: 32, graphics: 'smooth', reduced: true, haptics: false, names: false };
  savePreferences(saved);
  assert.deepEqual([...values.keys()], [settingsKey]);
  assert.deepEqual(readPreferences(), saved);
});

test('Dữ liệu hỏng được bỏ qua theo từng trường, bộ nhớ bị chặn không làm hỏng menu', context => {
  const items = { getItem: () => '{', setItem: () => { throw Error(); } };
  storage(context, items);
  assert.deepEqual(readPreferences(), defaults);
  items.getItem = () => JSON.stringify({ music: '0', effects: 16, reduced: 'yes', haptics: 0, graphics: 'toString' });
  assert.deepEqual(readPreferences(), { ...defaults, effects: 16 });
  items.getItem = () => JSON.stringify({ music: -2, effects: 101, names: false, graphics: 'beautiful' });
  assert.deepEqual(readPreferences(), { ...defaults, names: false, graphics: 'beautiful' });
  items.getItem = () => { throw Error(); };
  assert.deepEqual(readPreferences(), defaults);
  assert.doesNotThrow(() => savePreferences(defaults));
});

test('Báo đúng hai mức âm lượng độc lập, không phát lệnh đổi trạng thái tắt tiếng', () => {
  const bus = new EventTarget();
  const events = [];
  for (const type of ['sound:volume', 'sound:mute']) bus.addEventListener(type, event => events.push(event.detail));
  setVolume(bus, { ...defaults, music: 0 });
  setVolume(bus, { ...defaults, effects: 27 });
  assert.deepEqual(events, [{ music: 0, effects: 1 }, { music: 1, effects: .27 }]);
});

test('Đổi tier trước resize, không đổi pin hoặc scale, Tự động trả đúng tier ban đầu', context => {
  globalThis.window = new EventTarget();
  context.after(() => { delete globalThis.window; });
  const quality = { tier: 1, scale: .82, isMobile: true };
  const tiers = [];
  window.addEventListener('resize', () => tiers.push(quality.tier));
  for (const mode of ['auto', 'smooth', 'smooth', 'beautiful', 'auto']) setGraphics(quality, mode, 1);
  assert.deepEqual(tiers, [0, 2, 1]);
  assert.deepEqual(quality, { tier: 1, scale: .82, isMobile: true });
});
