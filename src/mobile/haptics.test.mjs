import test from 'node:test';
import assert from 'node:assert/strict';
import { haptics } from './haptics.ts';

test('one pulse per jump, landing and confirmed hug, respecting interruptions and reduced motion', () => {
  const controller = new AbortController();
  const bus = new EventTarget();
  const player = { active: true, anim: 'idle' };
  const uTime = { value: 0 };
  const ctx = { bus, player, uniforms: { uTime } };
  const motion = { matches: false };
  const calls = [];
  globalThis.document = new EventTarget();
  globalThis.matchMedia = () => motion;
  const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  assert.equal(haptics(ctx, controller.signal), undefined);
  navigator.vibrate = pattern => calls.push(pattern);
  const update = haptics(ctx, controller.signal);
  emit('sound:sfx', { name: 'step-snow' });
  emit('sound:sfx', { name: 'jump' });
  for (const anim of ['start', 'air', 'land', 'land', 'idle']) {
    player.anim = anim;
    update();
  }
  emit('social:pair', { kind: 'hug', active: false });
  emit('social:pair', { kind: 'hug', active: true });
  emit('vfx:cue', { kind: 'hug' });
  uTime.value = 2;
  emit('net:emote', { emote: 'hug', local: false });
  player.anim = 'air';
  update();
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  emit('sound:sfx', { name: 'jump' });
  document.hidden = false;
  player.anim = 'land';
  update();
  motion.matches = true;
  emit('sound:sfx', { name: 'jump' });
  motion.matches = false;
  controller.abort();
  emit('sound:sfx', { name: 'jump' });
  assert.deepEqual(calls, [12, 18, [12, 55, 18]]);
});
