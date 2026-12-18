import type { Ctx } from '../types';
import { visitFor } from '../story/visit';
import { graphicsModes, readPreferences, savePreferences, setGraphics, setVolume, type Graphics } from './preferences';
import './settings.css';

const icon = (path: string) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
const sliders = {
  music: ['Nhạc', 'M9 16V5l11-2v11M9 9l11-2M9 16a3.5 2.8 0 1 0 0 .1M20 14a3.5 2.8 0 1 0 0 .1'],
  effects: ['Hiệu ứng', 'M4 10v4M8 6v12M12 3v18M16 8v8M20 10v4'],
};
const switches = {
  reduced: ['Giảm chuyển động', 'M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h9a2.5 2.5 0 1 1-2.5 2.5'],
  haptics: ['Rung khi chạm', 'M9 4h6q2 0 2 2v12q0 2-2 2H9q-2 0-2-2V6q0-2 2-2M11 17h2M4 8q-2 4 0 8M20 8q2 4 0 8'],
  names: ['Hiện tên nhân vật', 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M11 10a2 2 0 1 0 0 .1M5.5 16q3.5-5 7 0M15 10h4M15 14h3'],
};

function controls() {
  const ranges = Object.entries(sliders).map(([name, [label, path]]) =>
    '<label class="ws-level">' + icon(path) + label + '<span aria-hidden="true"></span>' +
    '<input type="range" name="' + name + '" min="0" max="100"></label>');
  const options = Object.entries(graphicsModes).map(([mode, text]) =>
    '<label><input type="radio" name="graphics" value="' + mode + '"><span>' + text + '</span></label>');
  const toggles = Object.entries(switches).map(([name, [label, path]]) =>
    '<label>' + icon(path) + label + '<input type="checkbox" role="switch" name="' + name + '"></label>');
  return '<div class="ws-mix">' + ranges.join('') +
    '<fieldset><legend>' + icon('M2 18l7-12 5 8 3-5 5 9ZM7 10l2 1.5 2-1.5M17 4v2m-1-1h2') +
    'Đồ họa</legend><div>' + options.join('') + '</div></fieldset></div><div class="ws-toggles">' + toggles.join('') + '</div>';
}

function revisitFinale() {
  const route = document.querySelector<HTMLButtonElement>('#gs-map[data-next=complete] .gs-route');
  if (route) return route.click();
  document.querySelector<HTMLButtonElement>('.gs-read')?.click();
  document.querySelector<HTMLButtonElement>('.gs-letter:not([inert]) .gs-skip:not([hidden])')?.click();
  document.querySelector<HTMLButtonElement>('.gs-letter:not([inert]) .gs-wish:not([hidden])')?.click();
}

export function settingsSheet(ctx: Ctx, tools: HTMLElement, menu: HTMLButtonElement, replay: () => void, signal: AbortSignal) {
  const root = document.documentElement;
  const initial = ctx.quality.tier;
  const prefs = readPreferences();
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'winter-adjust';
  open.textContent = 'Cài đặt';
  open.setAttribute('aria-haspopup', 'dialog');
  tools.append(open);

  const dialog = document.createElement('dialog');
  dialog.className = 'ui-panel winter-settings';
  dialog.setAttribute('aria-labelledby', 'ws-title');
  dialog.innerHTML = '<header><h2 id="ws-title">Cài đặt</h2>' +
    '<button type="button" autofocus class="ws-close" aria-label="Đóng cài đặt">' + icon('M6 6l12 12M6 18 18 6') + '</button></header>' +
    '<div class="ws-body">' + controls() + '</div><footer>' +
    '<button type="button" class="winter-replay">Xem lại hướng dẫn</button>' +
    '<button type="button" class="ws-finale" hidden>Xem lại màn kết</button>' +
    '<button type="button" class="ws-intro">' + icon('M2 5h20v14H2zM2 6l10 8L22 6M2 19l7-7M22 19l-7-7') + 'Về phong bì</button></footer>';
  document.body.prepend(dialog);
  const button = (name: string) => dialog.querySelector<HTMLButtonElement>('.' + name)!;
  const finale = button('ws-finale');
  finale.hidden = !visitFor(new URL(location.href)).state.moments?.includes('finale');
  ctx.bus.addEventListener('finale:heart', () => { finale.hidden = false; }, { signal });

  const input = (name: string) => dialog.querySelector<HTMLInputElement>('[name="' + name + '"]')!;
  for (const key of ['music', 'effects'] as const) {
    const range = input(key);
    function display() {
      const text = range.value + '%';
      range.previousElementSibling!.textContent = text;
      range.setAttribute('aria-valuetext', text);
      range.style.setProperty('--level', text);
    }
    range.valueAsNumber = prefs[key];
    display();
    range.oninput = () => {
      prefs[key] = range.valueAsNumber;
      display();
      setVolume(ctx.bus, prefs);
    };
  }
  setVolume(ctx.bus, prefs);
  for (const option of dialog.querySelectorAll<HTMLInputElement>('[name=graphics]')) {
    option.checked = option.value === prefs.graphics;
    option.onchange = () => {
      prefs.graphics = option.value as Graphics;
      setGraphics(ctx.quality, prefs.graphics, initial);
    };
  }
  setGraphics(ctx.quality, prefs.graphics, initial);
  window.addEventListener('resize', () => {
    if (prefs.graphics === 'smooth' && ctx.quality.tier > 0) setGraphics(ctx.quality, 'smooth', initial);
  }, { capture: true, signal });
  function applySwitches() {
    root.toggleAttribute('data-winter-reduced', prefs.reduced);
    root.toggleAttribute('data-winter-no-haptics', !prefs.haptics);
    root.toggleAttribute('data-winter-hide-names', !prefs.names);
  }
  for (const key of ['reduced', 'haptics', 'names'] as const) {
    const toggle = input(key);
    toggle.checked = prefs[key];
    toggle.onchange = () => {
      prefs[key] = toggle.checked;
      applySwitches();
    };
  }
  applySwitches();
  dialog.onchange = () => savePreferences(prefs);
  open.onclick = () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  const close = () => dialog.close();
  dialog.onclose = () => {
    if (!signal.aborted && ctx.player?.active && !document.querySelector('dialog[open]')) menu.focus({ preventScroll: true });
  };
  dialog.onkeydown = event => event.stopPropagation();
  button('ws-close').onclick = close;
  button('winter-replay').onclick = () => { close(); replay(); };
  finale.onclick = () => {
    if (!finale.hidden) { close(); revisitFinale(); }
  };
  button('ws-intro').onclick = () => {
    close();
    document.querySelector<HTMLButtonElement>('.gs-back')?.click();
    document.querySelector<HTMLButtonElement>('.gs-replay')?.click();
  };
  ctx.bus.addEventListener('mode:change', close, { signal });
  ctx.bus.addEventListener('story:phase', close, { signal });
  signal.addEventListener('abort', () => {
    close();
    dialog.remove();
    root.removeAttribute('data-winter-reduced');
    root.removeAttribute('data-winter-no-haptics');
    root.removeAttribute('data-winter-hide-names');
  }, { once: true });
}
