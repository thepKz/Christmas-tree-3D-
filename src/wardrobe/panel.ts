import type { Ctx } from '../types';
import type { Character } from '../character/rig';
import { options, dyes, type Look } from './style';
import { turntable } from './turntable';
import './wardrobe.css';

const categories = { outfit:'Trang phục', wings:'Cánh', head:'Phụ kiện', dye:'Màu' };
type Category = keyof typeof categories;
const hanger = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 9a3 3 0 1 1 4.5 2.6L16 13v2L3.8 22c-1.3.8-.8 2.7.7 2.7h23c1.5 0 2-1.9.7-2.7L16 15"/><path fill="currentColor" stroke="none" d="m25 5 1 3.6 3.5 1-3.5 1-1 3.7-1-3.7-3.5-1 3.5-1Z"/></svg>';

export function panel(ctx: Ctx, signal: AbortSignal, handlers: {
  start(): { character: Character; look: Look; vrm: boolean } | null;
  change(value: Look): void;
  close(apply: boolean): void;
}) {
  const recipient = ctx.config.herName.normalize('NFC').replace(/[\u00b7\u2014\s]+/gu, ' ').trim() || 'Em';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'wardrobe-trigger walk-icon';
  open.title = 'Tủ đồ';
  open.setAttribute('aria-label','Mở tủ đồ');
  open.setAttribute('aria-haspopup','dialog');
  open.innerHTML = hanger;
  open.hidden = true;
  const dialog = document.createElement('dialog');
  dialog.className = 'ui-panel wardrobe';
  dialog.setAttribute('aria-labelledby','wardrobe-title');
  dialog.lang = 'vi';
  dialog.innerHTML = `<div class="wardrobe-stage"><canvas tabindex="0" data-game-control role="group" aria-label="Xoay nhân vật bằng cách kéo hoặc dùng phím mũi tên trái và phải"></canvas></div>
    <section><header><h2 id="wardrobe-title"></h2><button type="button" class="gs-round" aria-label="Đóng và bỏ thay đổi">×</button></header>
      <nav aria-label="Danh mục"></nav><div class="wardrobe-scroll"></div>
      <footer><span role="status"></span><button type="button" class="wardrobe-apply">Mặc ngay</button></footer></section>`;
  const tools = document.querySelector('.walk-top-right');
  (tools ?? document.body).prepend(open);
  document.body.append(dialog);
  const preview = turntable(ctx,dialog.querySelector('canvas')!,signal);
  const status = dialog.querySelector('span')!, commit = dialog.querySelector('.wardrobe-apply') as HTMLButtonElement;
  const items = dialog.querySelector('.wardrobe-scroll')!, nav = dialog.querySelector('nav')!;
  let draft: Look, character: Character, vrm = false, keyboard = false;
  function state(message: string, ready: boolean) {
    status.textContent = message;
    commit.disabled = !ready;
    dialog.setAttribute('aria-busy',String(!ready && message==='Đang thử đồ…'));
  }
  function pressed() {
    items.querySelectorAll('button').forEach(card => {
      const selected = draft[card.dataset.slot as keyof Look] === card.dataset.value;
      card.setAttribute('aria-pressed',String(selected));
    });
  }
  function cards(slot: keyof Look) {
    const grid = document.createElement('div');
    grid.className = 'wardrobe-grid';
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label',slot==='scarf' ? 'Khăn' : categories[slot]);
    for (const [id,label] of Object.entries(options[slot])) {
      const button = document.createElement('button');
      button.className = 'ui-card';
      button.dataset.slot = slot;
      button.dataset.value = id;
      button.type = 'button';
      if (slot==='dye') {
        const swatch = document.createElement('i');
        swatch.style.backgroundColor = dyes[id as Look['dye']];
        button.append(swatch);
      } else if (id!=='none') {
        const image = document.createElement('img');
        image.alt = '';
        image.draggable = false;
        image.src = ctx.base+'wardrobe/thumbs/'+(slot==='outfit' ? character+'-' : '')+id+'.webp';
        button.append(image);
      } else {
        const empty = document.createElement('b');
        empty.setAttribute('aria-hidden','true');
        empty.innerHTML = '<svg viewBox="0 0 48 48" stroke="currentColor" fill="none" stroke-width="1.8"><circle cx="24" cy="24" r="17"/><path d="M12 36 36 12"/></svg>';
        button.append(empty);
      }
      button.append(vrm && slot==='head' && id==='none' ? 'Nguyên bản' : label);
      button.onclick = () => {
        draft = { ...draft, [slot]:id };
        pressed();
        handlers.change(draft);
        ctx.emit('sound:sfx',{name:'tick'});
      };
      grid.append(button);
    }
    items.append(grid);
  }
  function show(next: Category) {
    items.replaceChildren();
    items.setAttribute('data-category',next);
    nav.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.tab===next)));
    if (vrm && next==='outfit') {
      const message = document.createElement('p');
      message.textContent = `Mình giữ kiểu áo này nhé. Anh và ${recipient} có thể đổi màu áo, chọn cánh và phụ kiện.`;
      items.append(message);
    } else cards(next);
    if (next==='head') cards('scarf');
    items.scrollTop = 0;
    pressed();
  }
  for (const key of Object.keys(categories) as Category[]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ui-tab';
    button.dataset.tab = key;
    button.textContent = categories[key];
    button.onclick = () => show(key);
    nav.append(button);
  }
  function close(apply = false) {
    if (!dialog.open) return;
    dialog.close();
    preview.clear();
    handlers.close(apply);
    if (keyboard) open.focus({preventScroll:true});
    else open.blur();
  }
  open.onclick = event => {
    keyboard = event.detail === 0;
    const current = handlers.start();
    if (!current || dialog.open) return;
    ({character,look:draft,vrm} = current);
    dialog.querySelector('h2')!.textContent = `Tủ đồ của ${character === 'her' ? recipient : 'Anh'}`;
    show(vrm ? 'wings' : 'outfit');
    dialog.showModal();
    handlers.change(draft);
  };
  dialog.oncancel = event => { event.preventDefault(); close(); };
  dialog.onkeydown = event => event.stopPropagation();
  dialog.querySelector('button')!.onclick = () => close();
  commit.onclick = () => close(true);
  signal.addEventListener('abort',() => { preview.clear(); dialog.remove(); open.remove(); });
  return { open, state, close, preview };
}
