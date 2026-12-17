import type { Ctx } from '../types';
import { promptSource } from '../ui/prompts';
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
    <dialog class="noel-talk" aria-label="Ông già Noel" aria-describedby="noel-line">
      <img src="${portrait}" alt="">
      <div><strong>Ông già Noel</strong><p id="noel-line" aria-live="polite"></p></div>
      <button class="noel-next" autofocus></button>
      <button class="noel-close" aria-label="Để sau"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </dialog>
    <dialog class="noel-ride" aria-label="Chuyến xe tuần lộc">
      <button autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13m-6-6 6 6 6-6M4 19q8 3 16 0"/></svg>Xuống xe</button>
    </dialog>
    <div class="noel-pocket" hidden role="status">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#872438" d="M14 12 10 5Q14 7 20 4T29 6L25 12C39 25 37 35 20 35S1 26 14 12Z"/>
        <path d="M13 12Q20 14 27 12M24 13Q30 10 32 15L28 18"/>
        <path fill="currentColor" d="M20 17 22 22 27 24 22 26 20 31 18 26 13 24 18 22Z"/>
      </svg><span></span>
    </div>
    <div class="noel-dust" hidden aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`;
  const dialog = root.querySelector('dialog')!;
  const ride = root.querySelector<HTMLDialogElement>('.noel-ride')!;
  const exit = ride.querySelector('button')!;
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
  ride.onkeydown = dialog.onkeydown;
  document.body.append(root);
  return { dialog,ride,pocket,dust,
    board(stop: () => void) {
      exit.onclick = ride.oncancel = stop;
      ride.showModal();
    },
    say(text: string, button: string) {
      line.textContent = text;
      advance.textContent = button;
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
  let invitation: ((yes: boolean) => void) | undefined;
  const ui = overlay(next,cancel);
  const prompt = promptSource(ctx.bus, { id, icon:portrait, key:'G', priority:20, action });
  function offer(show: boolean) {
    offered = show;
    prompt(show ? label : undefined);
  }
  function action() {
    if (!offered || !ctx.player?.active) return;
    offer(false);
    line = 0;
    ui?.say(lines[line],'Tiếp');
    ctx.emit('sound:sfx',{name:'santa'});
    return { next,cancel };
  }
  function answer(yes: boolean) {
    line = -1;
    const reply = invitation;
    invitation = undefined;
    ui?.dialog.close();
    reply?.(yes);
  }
  function cancel() { answer(false); }
  function next() {
    if (invitation) return answer(true);
    if (line < 0) return;
    if (++line < lines.length) ui?.say(lines[line],line === lines.length-1 ? 'Nhận quà' : 'Tiếp');
    else {
      cancel();
      accept();
    }
  }
  function hide() {
    offer(false);
    invitation = undefined;
    cancel();
    ui?.ride.close();
    ui?.reset();
  }
  return {
    inventory, hide,
    reset() { hide(); inventory.length = 0; },
    invite(reply: (yes: boolean) => void) {
      hide();
      invitation = reply;
      ui?.say('Ngồi xe tuần lộc nhé?', 'Lên xe');
    },
    board(stop: () => void) { hide(); ui?.board(stop); },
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
    dispose() { hide(); inventory.length = 0; ui?.dispose(); },
  };
}
