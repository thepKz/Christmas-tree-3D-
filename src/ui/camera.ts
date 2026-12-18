import type { Ctx } from '../types';
import type { Player } from '../social/motion';
import { orbitInput, portrait, poses, type Pose } from './portrait';
import { printLayer, download, frames, type Frame } from './print';
import './camera.css';

const glyph = (path: string) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const shutter = glyph('M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M18.5 10h.1');

function choices<Id extends string>(root: HTMLElement, labels: Record<Id, string>, selected: Id, select: (id: Id) => void) {
  for (const id of Object.keys(labels) as Id[]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.choice = id;
    button.textContent = labels[id];
    button.ariaPressed = String(id === selected);
    button.onclick = () => {
      root.querySelector('button[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
      button.ariaPressed = 'true';
      select(id);
    };
    root.append(button);
  }
}

function session(ctx: Ctx, exit: () => void) {
  const player = ctx.player as Player | null;
  const cast = ctx.scene.getObjectByName('character');
  if (!player?.active || !cast?.getObjectByName('her') || !cast.getObjectByName('him')) return;
  const controller = new AbortController();
  const { signal } = controller;
  const dialog = document.createElement('dialog');
  dialog.className = 'winter-camera';
  dialog.ariaLabel = 'Chụp ảnh';
  dialog.innerHTML =
    '<canvas data-game-control aria-hidden="true"></canvas>' +
    '<button class="cam-exit" aria-label="Thoát chụp ảnh">' + glyph('M6 6l12 12M18 6 6 18') + '</button>' +
    '<button class="cam-date" aria-label="Tem ngày" aria-pressed="true">' + glyph('M3 5h18v16H3z M8 3v4m8-4v4M3 10h18M8 15l3 3 5-5') + 'Ngày</button>' +
    '<div class="cam-frames" role="group" aria-label="Khung ảnh"></div>' +
    '<div class="cam-poses" role="group" aria-label="Dáng chụp"></div>' +
    '<div class="cam-zoom">' +
      '<button aria-label="Phóng to">' + glyph('M5 12h14M12 5v14') + '</button>' +
      '<button class="cam-save" aria-label="Lưu ảnh PNG">' + shutter + 'Lưu ảnh</button>' +
      '<button aria-label="Thu nhỏ">' + glyph('M5 12h14') + '</button></div>' +
    '<div class="cam-status" role="status">Kéo để xoay góc chụp</div>';
  const area = dialog.querySelector('canvas')!;
  const button = (selector: string) => dialog.querySelector<HTMLButtonElement>(selector)!;
  const save = button('.cam-save');
  const date = button('.cam-date');
  const status = dialog.querySelector<HTMLElement>('.cam-status')!;
  const { view, rotate, zoom } = orbitInput(area, signal);
  const stage = portrait(ctx, cast, player, view);
  const today = new Intl.DateTimeFormat('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  let frame: Frame = 'gold', pose: Pose = 'photo';
  let pending = false, changed = true, width = 0, height = 0, timeout = 4;
  const draw = printLayer(area, ctx.base, () => { changed = true; });
  choices<Frame>(dialog.querySelector('.cam-frames')!, frames, frame, value => { frame = value; changed = true; });
  choices<Pose>(dialog.querySelector('.cam-poses')!, poses, pose, value => { pose = value; });
  date.onclick = () => { date.ariaPressed = String(date.ariaPressed !== 'true'); changed = true; };
  button('.cam-zoom button:first-child').onclick = () => zoom(.8);
  button('.cam-zoom button:last-child').onclick = () => zoom(1.25);
  button('.cam-exit').onclick = exit;
  area.onpointerdown = () => { timeout = 0; };
  save.onclick = () => { pending = save.disabled = true; };
  function notice(text: string) {
    status.textContent = text;
    timeout = 3;
    save.disabled = false;
  }
  function capture() {
    if (signal.aborted) return;
    const name = 'Giang-sinh-' + today.replaceAll('/', '-') + '-' + frame + '.png';
    void download(ctx.canvas, area, name).then(() => notice('Đã tạo ảnh PNG'), () => notice('Chưa lưu được ảnh. Thử lại nhé.'));
  }
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') return;
    event.stopImmediatePropagation();
    switch (event.key) {
      case 'Escape': exit(); break;
      case 'ArrowRight': rotate(.12, 0); break;
      case 'ArrowLeft': rotate(-.12, 0); break;
      case 'ArrowUp': rotate(0, .075); break;
      case 'ArrowDown': rotate(0, -.075); break;
      case '+': case '=': zoom(.9); break;
      case '-': zoom(1.1); break;
      default: return;
    }
    event.preventDefault();
  }, { capture: true, signal });
  dialog.oncancel = exit;
  ctx.bus.addEventListener('mode:change', exit, { signal });
  ctx.canvas.addEventListener('webglcontextlost', exit, { signal });
  document.body.prepend(dialog);
  dialog.showModal();
  return {
    close() {
      controller.abort();
      dialog.close();
      dialog.remove();
    },
    update(dt: number) {
      if (!ctx.player?.active || document.querySelector('.qs-lock, .qs-dialog, dialog[open]:not(.winter-camera)')) {
        exit();
        return;
      }
      if (status.textContent && (timeout -= dt) <= 0) status.textContent = '';
      if (changed || width !== ctx.canvas.width || height !== ctx.canvas.height) {
        width = ctx.canvas.width;
        height = ctx.canvas.height;
        draw(ctx.canvas, frame, date.ariaPressed === 'true' ? today : '');
        changed = false;
      }
      stage(pose, frame === 'polaroid' || frame === 'globe');
      if (pending) {
        pending = false;
        queueMicrotask(capture);
      }
    },
  };
}

export function cameraTool(ctx: Ctx, tools: HTMLElement, menu: HTMLButtonElement, signal: AbortSignal) {
  const cast = ctx.scene.getObjectByName('character');
  const open = document.createElement('button');
  open.disabled = !cast?.getObjectByName('her') || !cast.getObjectByName('him');
  open.className = 'winter-shoot';
  open.type = 'button';
  open.innerHTML = shutter + 'Chụp ảnh';
  open.setAttribute('aria-haspopup', 'dialog');
  tools.prepend(open);
  let active: ReturnType<typeof session>;
  function exit() {
    active?.close();
    active = undefined;
    if (!signal.aborted) menu.focus({ preventScroll: true });
  }
  open.onclick = () => { active ??= session(ctx, exit); };
  signal.addEventListener('abort', exit, { once: true });
  return (dt: number) => active?.update(dt);
}
