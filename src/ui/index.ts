import { Group } from 'three';
import type { Ctx, SceneModule } from '../types';
import { characterNames } from '../story/names';
import { mountPrompts } from './prompts';
import { firstSteps } from './firstSteps';
import { cameraTool } from './camera';
import './feedback';

function closeMenuFirst(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.isComposing || !document.documentElement.hasAttribute('data-winter-open')) return;
  const menu = document.querySelector<HTMLButtonElement>('.winter-menu');
  if (!menu) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  menu.click();
  menu.focus({ preventScroll: true });
}
window.addEventListener('keydown', closeMenuFirst, true);
import.meta.hot?.dispose(() => window.removeEventListener('keydown', closeMenuFirst, true));

function nameTag(button: HTMLButtonElement, name: string) {
  const label = document.createElement('span');
  label.className = 'winter-name';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = name;
  button.append(label);
  return label;
}

export async function createWalkHud(ctx: Ctx): Promise<SceneModule> {
  const module = { name: 'walk-hud', object: new Group() };
  const controls = document.querySelector<HTMLElement>('.walk-controls');
  if (!controls) return module;
  const root = document.documentElement;
  const controller = new AbortController();
  const { signal } = controller;
  const names = characterNames(ctx.config);
  const crests = controls.querySelectorAll<HTMLButtonElement>('.walk-switch button');

  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'winter-menu walk-icon';
  const tag = nameTag(menu, '');
  mountPrompts(ctx, signal);
  const hints = firstSteps(ctx, controls, signal);
  const tools = document.createElement('div');
  tools.className = 'winter-tools';
  tools.innerHTML = '<button type="button" class="winter-replay">Xem lại hướng dẫn</button>';
  tools.querySelector('button')!.onclick = () => {
    hints.replay();
    menu.focus({ preventScroll: true });
  };
  ctx.canvas.addEventListener('touchend', event => {
    if (event.cancelable && document.querySelector('.memories-view[open][data-projecting]')) event.preventDefault();
  }, { passive: false, signal });
  const compact = matchMedia('(max-height: 430px), (max-width: 960px) and (any-pointer: coarse)');

  function setOpen(open: boolean) {
    root.toggleAttribute('data-winter-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.ariaLabel = open ? 'Đóng menu' : `Mở menu, ${tag.textContent}`;
  }
  function syncCrest() {
    const role = controls?.querySelector('.walk-switch [data-role=him][aria-pressed=true]') ? 'him' : 'her';
    menu.dataset.character = role;
    tag.textContent = names[role];
    setOpen(false);
  }
  syncCrest();
  const camera = cameraTool(ctx, tools, menu, signal);
  controls.prepend(menu, tools);
  root.setAttribute('data-winter-hud', '');
  const observer = new MutationObserver(syncCrest);
  for (const crest of crests) observer.observe(crest, { attributeFilter: ['aria-pressed'] });
  observer.observe(controls, { attributeFilter: ['hidden', 'inert'] });
  const close = () => setOpen(false);
  menu.onclick = () => setOpen(!root.hasAttribute('data-winter-open'));
  compact.addEventListener('change', close, { signal });
  window.addEventListener('blur', close, { signal });
  document.addEventListener('pointerdown', event => {
    if (!root.hasAttribute('data-winter-open') || !(event.target instanceof Element)) return;
    if (!event.target.closest('button, a')) close();
  }, { signal, capture: true });
  document.addEventListener('click', event => {
    if (!root.hasAttribute('data-winter-open') || !(event.target instanceof Element)) return;
    const button = event.target.closest('button, a');
    if (button && button !== menu && !button.closest('[hidden], [inert], :disabled')) close();
  }, { signal, capture: true });

  return { ...module, update(dt: number) {
    hints.update(dt);
    camera(dt);
  }, dispose() {
    controller.abort();
    observer.disconnect();
    close();
    root.removeAttribute('data-winter-hud');
    menu.remove();
    tools.remove();
  } };
}
