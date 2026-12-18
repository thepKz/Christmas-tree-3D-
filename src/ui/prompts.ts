import type { Ctx } from '../types';

interface Prompt {
  id: string;
  label: string;
  icon: string;
  key: string;
  priority: number;
  action: () => void;
}

export function promptSource(bus: EventTarget, source: Omit<Prompt, 'label'>) {
  let current: string | undefined;
  return (label?: string) => {
    if (label === current) return;
    current = label;
    if (label) bus.dispatchEvent(new CustomEvent('prompt:show', { detail: { ...source, label } }));
    else bus.dispatchEvent(new CustomEvent('prompt:hide', { detail: { id: source.id } }));
  };
}

const blockers = [
  'html:not([data-walking])', 'html[data-winter-open]', 'html[data-keyboard]', 'dialog[open]',
  '.walk-controls:is([hidden],[inert])', '.village-curtain:not([hidden])',
  '.qs-together[aria-expanded=true]', '.qs:is(.qs-lock,.qs-dialog,.qs-photo):not([hidden])',
].join(',');

export function isWalkInputBlocked() {
  if (!document.getElementsByClassName || !document.documentElement?.matches) return !!document.querySelector(blockers);
  if (document.documentElement.matches(blockers)) return true;
  for (const dialog of document.getElementsByTagName('dialog')) if (dialog.open) return true;
  for (const name of ['walk-controls','village-curtain','qs-together','qs']) {
    for (const node of document.getElementsByClassName(name)) if (node.matches(blockers)) return true;
  }
  return false;
}

export function mountPrompts(ctx: Ctx, signal: AbortSignal) {
  const offers = new Map<string, Prompt>();
  const chip = document.createElement('button');
  chip.className = 'winter-prompt';
  chip.type = 'button';
  chip.inert = chip.disabled = chip.hidden = true;
  document.body.append(chip);
  let active: Prompt | undefined;
  const blocked = () => !ctx.player?.active || isWalkInputBlocked();
  function refresh() {
    let best: Prompt | undefined;
    for (const offer of offers.values()) {
      if (!best || offer.priority > best.priority) best = offer;
    }
    if (best && blocked()) best = undefined;
    if (active === best) return;
    active = best;
    chip.inert = chip.disabled = chip.hidden = !best;
    if (!best) {
      chip.textContent = '';
      chip.ariaLabel = null;
      chip.removeAttribute('aria-keyshortcuts');
      chip.removeAttribute('aria-haspopup');
      delete chip.dataset.kind;
      delete chip.dataset.icon;
      return;
    }
    chip.dataset.kind = best.id;
    chip.dataset.icon = best.icon.startsWith('data:image/') ? 'portrait' : best.icon;
    chip.ariaLabel = chip.textContent = best.label;
    chip.setAttribute('aria-keyshortcuts', best.key);
    if (chip.dataset.icon === 'portrait') {
      const portrait = document.createElement('img');
      portrait.alt = '';
      portrait.src = best.icon;
      chip.prepend(portrait);
      chip.setAttribute('aria-haspopup', 'dialog');
    } else chip.removeAttribute('aria-haspopup');
  }
  ctx.bus.addEventListener('prompt:show', event => {
    const offer = (event as CustomEvent<Prompt>).detail;
    offers.set(offer.id, offer);
    refresh();
  }, { signal });
  ctx.bus.addEventListener('prompt:hide', event => {
    offers.delete((event as CustomEvent<{ id: string }>).detail.id);
    refresh();
  }, { signal });
  chip.addEventListener('click', () => {
    if (active && !chip.disabled && !blocked()) active.action();
  }, { signal });
  window.addEventListener('keydown', event => {
    if (!active || event.code !== 'Key' + active.key || event.defaultPrevented || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || blocked()) return;
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable],dialog')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) active.action();
  }, { capture: true, signal });

  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    subtree: true, attributeFilter: ['data-walking', 'data-winter-open', 'data-keyboard', 'open'],
  });
  for (const node of document.querySelectorAll('.walk-controls, .village-curtain, .qs, .qs-together')) {
    observer.observe(node, { attributeFilter: ['hidden', 'inert', 'class', 'aria-expanded'] });
  }
  signal.addEventListener('abort', () => {
    observer.disconnect();
    chip.remove();
  }, { once: true });
}
