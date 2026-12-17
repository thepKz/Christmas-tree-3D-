import type { Ctx } from '../types';
import { clean, type Print } from './prints';

export function registerAlbum(ctx: Ctx, prints: Print[], select: (index: number) => void, signal: AbortSignal) {
  let album: HTMLDialogElement | undefined;
  let trigger: HTMLButtonElement | undefined;
  function page() {
    const dialog = document.createElement('dialog');
    dialog.className = 'memories-album';
    dialog.setAttribute('aria-labelledby', 'memories-title');
    dialog.innerHTML = `
      <h2 id="memories-title">Kỷ niệm</h2>
      <button type="button" class="walk-icon" aria-label="Đóng album" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg>
      </button>
      <div class="memories-leaves"></div>`;
    dialog.querySelector('button')!.onclick = () => dialog.close();
    dialog.onkeydown = event => event.stopPropagation();
    dialog.onclose = () => {
      const menu = document.querySelector<HTMLButtonElement>('.winter-menu');
      (menu?.getClientRects().length ? menu : trigger)?.focus({ preventScroll: true });
    };
    const leaves = dialog.querySelector<HTMLElement>('.memories-leaves')!;
    leaves.style.setProperty('--columns', String(Math.min(3, prints.length)));
    for (const { index, poster } of prints) {
      const item = ctx.config.memories[index];
      const button = document.createElement('button');
      const title = clean(item.caption);
      const detail = document.createElement('span');
      const film = item.type === 'video';
      detail.textContent = clean(item.date || item.place) || (film ? 'Phim' : 'Ảnh') + ' ' + (index + 1);
      button.type = 'button';
      button.dataset.memory = String(index);
      button.toggleAttribute('data-film', film);
      button.setAttribute('aria-label', [film ? 'Phim' : '', title, detail.textContent].filter(Boolean).join(', '));
      const thumbnail = document.createElement('canvas');
      const image = poster.image;
      const scale = Math.min(1, 440 / Math.max(image.width, image.height));
      thumbnail.width = Math.max(1, Math.round(image.width * scale));
      thumbnail.height = Math.max(1, Math.round(image.height * scale));
      thumbnail.getContext('2d')!.drawImage(image, 0, 0, thumbnail.width, thumbnail.height);
      thumbnail.setAttribute('aria-hidden', 'true');
      button.append(thumbnail, detail);
      button.onclick = () => select(index);
      leaves.append(button);
    }
    document.body.append(dialog);
    return dialog;
  }
  function open() {
    if (signal.aborted || document.querySelector('dialog[open]')) return;
    album ??= page();
    album.showModal();
    ctx.emit('sound:sfx', { name: 'paper' });
  }
  window.addEventListener('scene-ready', () => {
    const label = 'Kỷ niệm';
    if (!ctx.bus.dispatchEvent(new CustomEvent('menu:register', { cancelable: true,
      detail: { id: 'memories', label, action: open },
    }))) return;
    const hud = document.querySelector('.walk-controls');
    if (!hud) return;
    trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'memories-book walk-icon';
    trigger.setAttribute('aria-label', label);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 5Q7 3 12 6Q17 3 21 5V19Q16 17 12 20Q8 17 3 19ZM12 6V20"/>
      <path d="M5 14l2-3 3 4m5-5 1-2 1 2 2 1-2 1-1 2-1-2-1-1z"/></svg><span>Kỷ niệm</span>`;
    trigger.onclick = open;
    hud.append(trigger);
  }, { signal, once: true });
  signal.addEventListener('abort', () => {
    trigger?.remove();
    album?.remove();
  }, { once: true });
  return () => album?.close();
}
