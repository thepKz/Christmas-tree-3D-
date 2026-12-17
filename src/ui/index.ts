import { Group } from 'three';
import type { Ctx, SceneModule } from '../types';
import { characterNames } from '../story/names';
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
  const prompt = document.createElement('button');
  prompt.type = 'button';
  prompt.className = 'winter-prompt';
  prompt.hidden = true;
  const wave = controls.querySelector<HTMLButtonElement>('.walk-wave');
  const together = document.querySelector<HTMLButtonElement>('.qs-together');
  const arc = document.querySelector<HTMLElement>('.qs-arc');
  const sit = arc?.querySelector<HTMLButtonElement>('[data-action=sit]');
  const social = together?.closest<HTMLElement>('.qs');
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
  controls.prepend(menu);
  document.body.append(prompt);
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
    if (button && button !== menu) close();
  }, { signal, capture: true });

  const santa = () => ctx.world.colliders.find(item => item.tag === 'santa' && item.kind === 'circle' && item.r === .48);
  let host = santa();
  let colliderCount = -1;
  function update() {
    const player = ctx.player;
    if (!player?.active || controls?.hidden || controls?.inert) {
      if (!prompt.hidden) prompt.hidden = true;
      return;
    }
    if (ctx.world.colliders.length !== colliderCount) {
      colliderCount = ctx.world.colliders.length;
      host = santa();
    }
    const seat = together?.dataset.suggestion === 'sit' && !social?.hidden && (!together.hidden || !arc?.hidden);
    const nearSanta = wave && host?.kind === 'circle' &&
      (player.position.x - host.x) ** 2 + (player.position.z - host.z) ** 2 < 2.75 ** 2;
    const action = nearSanta ? wave : seat ? sit : null;
    if (!action || action.disabled) {
      if (!prompt.hidden) prompt.hidden = true;
      return;
    }
    const kind = nearSanta ? 'santa' : 'bench';
    if (prompt.dataset.kind !== kind) {
      prompt.dataset.kind = kind;
      prompt.textContent = nearSanta ? 'Gặp ông già Noel' : 'Ngồi';
      prompt.onclick = () => action.click();
    }
    if (prompt.hidden) prompt.hidden = false;
  }
  return { ...module, update, dispose() {
    controller.abort();
    observer.disconnect();
    close();
    root.removeAttribute('data-winter-hud');
    menu.remove();
    prompt.remove();
  } };
}
