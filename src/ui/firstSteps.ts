import { Vector3 } from 'three';
import type { Ctx } from '../types';
import { isWalkInputBlocked } from './prompts';
import './firstSteps.css';

const steps = ['walk', 'jump', 'heart', 'trail'] as const;
type Step = typeof steps[number];
const storageKey = 'winter:first-steps:1';

export function firstSteps(ctx: Ctx, controls: HTMLElement, signal: AbortSignal) {
  const seen = new Set<string>();
  try {
    const stored = localStorage.getItem(storageKey)?.split(',');
    for (const step of steps) if (stored?.includes(step)) seen.add(step);
  } catch {}
  const tip = document.createElement('div');
  tip.className = 'winter-hint';
  tip.setAttribute('role', 'status');
  tip.hidden = true;
  controls.append(tip);
  const touch = matchMedia('(any-pointer: coarse)');
  const heart = document.querySelector<HTMLElement>('.qs-together');
  const tracks = document.querySelector<HTMLElement>('.gs-tracks');
  const map = document.getElementById('gs-map');
  const origin = new Vector3(), direction = new Vector3(), delta = new Vector3();
  let current: Step | undefined;
  let visibleTime = 0, delay = .6, nextCheck = 0;
  let destination: string | undefined;

  function persist() {
    try { localStorage.setItem(storageKey, [...seen].join(',')); } catch {}
  }
  function dismiss() {
    current = undefined;
    tip.hidden = true;
    tip.textContent = '';
    delay = .65;
  }
  function replay() {
    dismiss();
    seen.clear();
    persist();
  }
  function finish(step: Step) {
    if (current === step) dismiss();
    if (!seen.has(step)) {
      seen.add(step);
      persist();
    }
  }
  ctx.bus.addEventListener('sound:sfx', event => {
    if (ctx.player?.active && (event as CustomEvent).detail.name === 'jump') finish('jump');
  }, { signal });
  const expanded = new MutationObserver(() => {
    if (heart?.ariaExpanded === 'true') finish('heart');
  });
  if (heart) expanded.observe(heart, { attributeFilter: ['aria-expanded'] });
  signal.addEventListener('abort', () => { expanded.disconnect(); tip.remove(); }, { once: true });

  function startTrail(foot: HTMLElement, position: Vector3) {
    const box = foot.getBoundingClientRect();
    origin.copy(position);
    destination = map?.dataset.next;
    direction.set((box.left * 2 + box.width) / innerWidth - 1, 1 - (box.top * 2 + box.height) / innerHeight, 0)
      .unproject(ctx.camera).sub(ctx.camera.position);
    if (direction.y < 0) {
      direction.multiplyScalar((position.y - ctx.camera.position.y) / direction.y).add(ctx.camera.position).sub(origin);
    }
    direction.setY(0).normalize();
  }

  function update(dt: number) {
    if (!current && seen.size === steps.length) return;
    const player = ctx.player as (Ctx['player'] & { anim?: string }) | null;
    if (!player?.active) {
      if (current) dismiss();
      return;
    }
    if (player.anim === 'walk' || player.anim === 'run') finish('walk');
    if (current === 'trail' && (map?.dataset.next !== destination ||
      delta.subVectors(player.position, origin).dot(direction) > .55)) dismiss();
    if (delay > 0) { delay -= dt; return; }
    if (!tip.hidden) visibleTime += dt;
    if (visibleTime >= 10 && current) { dismiss(); return; }
    nextCheck -= dt;
    if (nextCheck > 0) return;
    nextCheck = .12;
    if (isWalkInputBlocked() || document.hidden) { tip.hidden = true; return; }
    const foot = tracks && !tracks.hidden && tracks.querySelector<HTMLElement>('i:not([hidden])');
    const available = (step: Step) => step === 'heart' ? heart && !heart.hidden && !heart.closest('[hidden]') :
      step !== 'trail' || foot;
    if (current && !available(current)) dismiss();
    const step = current ?? steps.find(item => !seen.has(item) && available(item));
    if (!step) { nextCheck = .45; return; }
    if (!current) {
      if (step === 'trail' && foot) startTrail(foot, player.position);
      current = step;
      visibleTime = 0;
      seen.add(step);
      persist();
    }
    const text = {
      walk: touch.matches ? 'Kéo cần để đi' : 'Dùng W A S D để đi',
      jump: touch.matches ? 'Chạm để nhảy' : 'Nhấn phím cách để nhảy',
      heart: 'Chạm tim để mở “Cùng nhau”',
      trail: 'Theo dấu chân vàng tới ngôi sao tiếp theo',
    }[step];
    if (tip.textContent !== text) {
      tip.dataset.step = step;
      tip.textContent = text;
    }
    tip.hidden = false;
  }
  return { update, replay };
}
