import type { Ctx } from '../types';
import css from './encounter.css?inline';
import portrait from './portrait.webp?inline';

export const pocketTarget = { x:.36, y:.48 };
const id = 'santa';
const label = 'Gặp ông già Noel';
const gift = { id:'santa-moonlight', name:'Ánh trăng đêm Noel' };

function overlay(next: () => void, cancel: () => void) {
  if (typeof document === 'undefined') return;
  const root = document.createElement('div');
  root.className = 'noel';
  root.lang = 'vi';
  root.innerHTML = `
    <style>${css}</style>
    <button class="noel-meet" hidden aria-haspopup="dialog" aria-keyshortcuts="G">
      <img src="${portrait}" alt="">${label}<kbd>G</kbd>
    </button>
    <dialog class="noel-talk" aria-label="Ông già Noel" aria-describedby="noel-line">
      <img src="${portrait}" alt="">
      <div><strong>Ông già Noel</strong><p id="noel-line" aria-live="polite"></p></div>
      <button class="noel-next" autofocus></button>
      <button class="noel-close" aria-label="Để sau"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </dialog>
    <div class="noel-pocket" hidden role="status">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#872438" d="M14 12 10 5Q14 7 20 4T29 6L25 12C39 25 37 35 20 35S1 26 14 12Z"/>
        <path d="M13 12Q20 14 27 12M24 13Q30 10 32 15L28 18"/>
        <path fill="currentColor" d="M20 17 22 22 27 24 22 26 20 31 18 26 13 24 18 22Z"/>
      </svg><span></span>
    </div>
    <div class="noel-dust" hidden aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`;
  const chip = root.querySelector<HTMLButtonElement>('.noel-meet')!;
  const dialog = root.querySelector('dialog')!;
  const line = dialog.querySelector('p')!;
  const advance = dialog.querySelector<HTMLButtonElement>('.noel-next')!;
  const pocket = root.querySelector<HTMLElement>('.noel-pocket')!;
  pocket.style.left = (50 + 50*pocketTarget.x)+'%';
  pocket.style.top = (50 - 50*pocketTarget.y)+'%';
  const caption = pocket.querySelector('span')!;
  const dust = root.querySelector<HTMLElement>('.noel-dust')!;
  advance.onclick = next;
  dialog.querySelector<HTMLButtonElement>('.noel-close')!.onclick = cancel;
  dialog.oncancel = cancel;
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  };
  function shortcut(event: KeyboardEvent) {
    if (event.code !== 'KeyG' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], dialog')) return;
    if (!chip.hidden && chip.getClientRects().length) chip.click();
  }
  window.addEventListener('keydown',shortcut);
  document.body.append(root);
  return { chip,dialog,pocket,dust,
    say(text: string, last: boolean) {
      line.textContent = text;
      advance.textContent = last ? 'Nhận quà' : 'Tiếp';
      if (!dialog.open) dialog.showModal();
    },
    receive() {
      dust.hidden = true;
      pocket.hidden = false;
      caption.textContent = 'Đã cất vào túi quà';
    },
    reset() {
      pocket.hidden = dust.hidden = true;
      caption.textContent = '';
    },
    dispose() {
      window.removeEventListener('keydown',shortcut);
      root.remove();
    },
  };
}

export function encounter(ctx: Ctx, accept: () => void) {
  const inventory: (typeof gift)[] = [];
  const name = ctx.config.herName.normalize('NFC').replace(/[\u00b7\u2014\s]+/gu,' ').trim() || 'Em';
  const lines = [
    `${name} ơi, ông có quà cho con đây!`,
    'Ông gói một chút ánh trăng vào chiếc hộp này.',
    'Lúc nhớ nhau, hai đứa cùng nhìn lên trăng nhé!',
  ];
  let offered = false, line = -1;
  const ui = overlay(next,cancel);
  function offer(show: boolean) {
    if (show === offered) return;
    offered = show;
    if (show) {
      const local = ctx.bus.dispatchEvent(new CustomEvent('prompt:show',{cancelable:true,detail:{id,label,action}}));
      if (ui) ui.chip.hidden = !local || !offered;
    } else {
      if (ui) ui.chip.hidden = true;
      ctx.bus.dispatchEvent(new CustomEvent('prompt:hide',{detail:{id}}));
    }
  }
  function action() {
    if (!offered || !ctx.player?.active) return;
    offer(false);
    line = 0;
    ui?.say(lines[line],false);
    ctx.emit('sound:sfx',{name:'santa'});
    return { next,cancel };
  }
  if (ui) ui.chip.onclick = action;
  function cancel() {
    line = -1;
    ui?.dialog.close();
  }
  function next() {
    if (line < 0) return;
    if (++line < lines.length) ui?.say(lines[line],line === lines.length-1);
    else {
      cancel();
      accept();
    }
  }
  function reset() {
    offer(false);
    cancel();
    ui?.reset();
    inventory.length = 0;
  }
  return {
    inventory, reset,
    proximity(near: boolean) {
      if (!near && line >= 0) cancel();
      offer(near && line < 0);
    },
    sparkle(horizontal: number, vertical: number, flying: boolean) {
      if (!ui) return;
      ui.pocket.hidden = !flying;
      ui.dust.hidden = false;
      ui.dust.style.left = `${50+horizontal*50}%`;
      ui.dust.style.top = `${50-vertical*50}%`;
    },
    receive() {
      inventory.push(gift);
      ui?.receive();
      ctx.bus.dispatchEvent(new CustomEvent('inventory:add',{detail:gift}));
      ctx.emit('sound:sfx',{name:'sparkle'});
    },
    hide() { ui?.reset(); },
    dispose() { reset(); ui?.dispose(); },
  };
}
