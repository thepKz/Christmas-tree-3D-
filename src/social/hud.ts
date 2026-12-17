import { Vector3 } from 'three';
import type { Ctx } from '../types';
import { cleanText, filters, type Activity, type Filter, type Pair } from '../../server/social-rules';
import type { VoiceState } from './audio';
import './social.css';

const titles: Record<Activity, string> = {
  hands: 'Nắm tay', hug: 'Ôm nhau', sit: 'Ngồi bên nhau', dance: 'Khiêu vũ', throw: 'Ném tuyết',
  build: 'Đắp người tuyết', lantern: 'Thả đèn trời', photo: 'Chụp ảnh', write: 'Viết lên tuyết',
};
const phrases = ['Nhớ em', 'Lại đây nè', 'Đẹp quá', 'Giáng sinh vui vẻ', 'Ôm cái nào', 'Thương anh'];
const icons = {
  chat: 'M6 18C0 14 1 3 12 3c13 0 13 16 0 16H9l-5 3z M8 9h8m-8 4h5',
  mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4',
  send: 'M2 11l19-8-6 18-4-7z M11 14 21 3', close: 'M6 6l12 12M6 18 18 6',
  quick: 'M11 3Q10 11 3 12q7 1 8 9 1-8 8-9-7-1-8-9z M19 3v5m-2.5-2.5h5',
};
type Commands = {
  chat(text: string): void;
  invite(kind: Activity, text: string, filter: Filter): void;
  accept(text: string): void;
  cancel(): void;
  press(held: boolean): void;
  toggle(): void;
  listen(): void;
  hangup(): void;
  unlock(): void;
};

function element<Tag extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: Tag, name: string, text = '') {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent: HTMLElement, title: string, run: () => void, icon?: keyof typeof icons) {
  const node = element(parent, 'button', icon ? 'qs-icon' : '', icon ? '' : title);
  node.type = 'button';
  node.onclick = run;
  if (icon) {
    node.setAttribute('aria-label', title);
    node.title = title;
    const image = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    image.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(image.namespaceURI, 'path');
    path.setAttribute('d', icons[icon]);
    image.append(path);
    node.append(image);
  }
  return node;
}

function composer(parent: HTMLElement, placeholder: string, max: number, submit: (value: string) => void) {
  const row = element(parent, 'form', 'qs-compose');
  const field = element(row, 'input', '');
  field.placeholder = placeholder;
  field.setAttribute('aria-label', placeholder);
  field.enterKeyHint = 'send';
  field.autocomplete = 'off';
  const send = button(row, 'Gửi', () => row.requestSubmit(), 'send');
  let composing = false;
  const validate = () => { send.disabled = !cleanText(field.value, max); };
  const limit = () => {
    const normalized = Array.from(field.value.normalize('NFC'));
    if (normalized.length > max) field.value = normalized.slice(0, max).join('');
    validate();
  };
  field.addEventListener('compositionstart', () => { composing = true; });
  field.addEventListener('compositionend', () => { composing = false; limit(); });
  field.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing || composing || event.keyCode === 229) return;
    event.preventDefault();
    row.requestSubmit();
  };
  field.oninput = () => { if (!composing) limit(); };
  row.onsubmit = event => {
    event.preventDefault();
    const value = cleanText(field.value, max);
    if (!composing && value) {
      submit(value);
      field.value = '';
      validate();
    }
  };
  validate();
  return field;
}

function speaker(parent: HTMLElement, mine: boolean, ctx: Ctx, still: boolean) {
  const stack = element(parent, 'div', `qs-stack ${mine ? 'qs-mine' : ''}`);
  const lines: { node: HTMLElement; start: number; glyphs: string[]; shown: number }[] = [];
  const point = new Vector3();
  const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('vi');
  return {
    speaking() { return lines.length > 0; },
    say(text: string) {
      if (lines.length === 3) lines.shift()!.node.remove();
      const node = element(stack, 'div', 'qs-speech');
      const glyphs = segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
      lines.push({ node, start: ctx.uniforms.uTime.value, glyphs, shown: 0 });
    },
    clear() { lines.length = 0; stack.replaceChildren(); },
    update(head: Vector3, time: number, lane: number) {
      while (lines.length && time - lines[0].start >= 6.45) lines.shift()!.node.remove();
      if (!lines.length) return;
      point.copy(head).project(ctx.camera);
      stack.hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > 1.1 || Math.abs(point.y) > 1.25;
      if (stack.hidden) return;
      const left = (point.x + 1) * innerWidth / 2;
      const half = Math.min(130, innerWidth * .225);
      let center = Math.min(innerWidth - half - 6, Math.max(half + 6, left));
      if (lane < 0) center = Math.min(center, innerWidth / 2 - half - 3);
      if (lane > 0) center = Math.max(center, innerWidth / 2 + half + 3);
      const top = Math.max(82, (1 - point.y) * innerHeight / 2 - 12);
      stack.style.transform = `translate3d(${Math.round(center)}px,${Math.round(top)}px,0) translate(-50%,-100%)`;
      stack.style.setProperty('--tail', `${Math.round(left - center)}px`);
      for (const line of lines) {
        const age = time - line.start;
        const count = still ? line.glyphs.length : Math.min(line.glyphs.length, 1 + Math.floor(age * Math.max(32, line.glyphs.length / 2.2)));
        if (line.shown !== count) {
          line.node.textContent = line.glyphs.slice(0, count).join('');
          line.shown = count;
        }
        if (age > 6) line.node.style.opacity = String(1 - (age - 6) / .45);
      }
    },
  };
}

export function hud(ctx: Ctx, commands: Commands, signal: AbortSignal, still: boolean) {
  const root = element(document.body, 'section', 'qs');
  root.hidden = true;
  root.lang = 'vi';
  root.style.setProperty('--qs-paper', `url("${ctx.base}textures/social/paper.webp")`);
  root.style.setProperty('--qs-heart', `url("${ctx.base}textures/social/gem.webp")`);
  root.dataset.tier = String(ctx.quality.tier);
  root.setAttribute('aria-label', 'Chuyện hai ta');
  const self = speaker(root, true, ctx, still), partner = speaker(root, false, ctx, still);
  const across = new Vector3(), horizontal = new Vector3();
  const bar = element(root, 'div', 'qs-bar qs-glass');
  const chat = button(bar, 'Trò chuyện', () => open(log.hidden ? log : null), 'chat');
  const quick = button(bar, 'Nói nhanh (giữ Q)', () => { if (!ignoreClick) open(wheel.hidden ? wheel : null); ignoreClick = false; }, 'quick');
  const mic = button(bar, 'Bật hoặc tắt mic, giữ V để nói', () => {
    if (!longMic) commands.toggle();
    longMic = false;
  }, 'mic');
  const listen = button(bar, 'Nghe', commands.listen);
  const hangup = button(bar, 'Ngắt thoại', commands.hangup, 'close');
  mic.hidden = listen.hidden = hangup.hidden = true;
  const near = button(root, 'Cùng nhau', () => open(menu.hidden ? menu : null));
  near.className = 'qs-near qs-glass';
  near.hidden = true;
  const toast = element(root, 'div', 'qs-toast qs-glass');
  toast.setAttribute('role', 'status');
  const log = element(root, 'div', 'qs-sheet qs-log qs-glass');
  const heading = element(log, 'header', '');
  const status = element(heading, 'h2', '', 'Bạn đồng hành');
  button(heading, 'Đóng trò chuyện', () => open(null), 'close');
  const history = element(log, 'div', 'qs-history');
  history.setAttribute('role', 'log');
  const input = composer(log, 'Nhắn một lời…', 200, commands.chat);
  const wheel = element(root, 'div', 'qs-wheel');
  const choices = phrases.map((phrase, index) => {
    const node = button(wheel, phrase, () => sayQuick(index));
    node.style.setProperty('--angle', `${index * 60 - 90}deg`);
    return node;
  });
  button(wheel, 'Đóng câu nhanh', () => open(null), 'close');
  const menu = element(root, 'div', 'qs-sheet qs-menu qs-glass');
  const detail = element(root, 'div', 'qs-sheet qs-detail qs-glass');
  const frame = element(root, 'div', 'qs-frame');
  const countdown = element(frame, 'span', '');
  button(frame, 'Hủy chụp ảnh', commands.cancel, 'close');
  frame.hidden = true;
  const download = element(root, 'a', 'qs-download qs-glass', 'Lưu ảnh');
  download.download = 'Giang-sinh-cua-hai-ta.png';
  download.hidden = true;
  download.onclick = () => { download.hidden = true; };
  let pair: Pair | undefined, picked = -1, offline = true, toastUntil = 0, longMic = false, ignoreClick = false;
  let timer = 0, micTimer = 0, holding = false, preview = '';
  function open(panel: HTMLElement | null) {
    for (const target of [menu, log, detail, wheel]) target.hidden = target !== panel;
    if (pair && panel === null) detail.hidden = !frame.hidden;
    near.disabled = Boolean(panel && panel !== menu);
    chat.setAttribute('aria-expanded', String(panel === log));
    quick.setAttribute('aria-expanded', String(panel === wheel));
    if (panel === log) {
      chat.classList.remove('qs-unread');
      history.scrollTop = history.scrollHeight;
      input.focus();
    }
  }
  function menuHome() {
    menu.replaceChildren();
    const head = element(menu, 'header', '');
    element(head, 'h2', '', 'Cùng nhau');
    button(head, 'Đóng', () => open(null), 'close');
    const items = element(menu, 'div', 'qs-list');
    for (const kind of Object.keys(titles) as Activity[]) {
      button(items, titles[kind], () => {
        if (kind !== 'write' && kind !== 'lantern' && kind !== 'photo') return propose(kind);
        menu.replaceChildren();
        button(menu, 'Quay lại', menuHome);
        element(menu, 'h2', '', titles[kind]);
        if (kind === 'photo') {
          const labels = ['Đêm đông', 'Nắng mật', 'Ánh bạc'];
          filters.forEach((filter, index) => button(menu, labels[index], () => propose(kind, '', filter)));
        } else {
          composer(menu, kind === 'write' ? 'Lời trên tuyết…' : 'Điều ước của mình…', kind === 'write' ? 48 : 80,
            text => propose(kind, text)).focus();
        }
      });
    }
  }
  function propose(kind: Activity, text = '', filter: Filter = 'winter') {
    open(null);
    commands.invite(kind, text, filter);
    menuHome();
  }
  function sayQuick(index: number) {
    if (index >= 0) commands.chat(phrases[index]);
    open(null);
    pick(-1);
  }
  function pick(index: number) {
    choices[picked]?.classList.remove('qs-picked');
    picked = index;
    choices[index]?.classList.add('qs-picked');
  }
  menuHome();
  open(null);
  quick.oncontextmenu = mic.oncontextmenu = event => event.preventDefault();
  quick.onpointerdown = event => {
    ignoreClick = false;
    quick.setPointerCapture(event.pointerId);
    timer = window.setTimeout(() => { ignoreClick = holding = true; pick(-1); open(wheel); }, 320);
  };
  window.addEventListener('pointermove', event => {
    if (!holding || wheel.hidden) return;
    const bounds = wheel.getBoundingClientRect();
    const across = event.clientX - bounds.left - bounds.width / 2;
    const down = event.clientY - bounds.top - bounds.height / 2;
    const length = Math.hypot(across, down);
    pick(length < 37 || length > bounds.width * .55 ? -1 : (Math.round((Math.atan2(down, across) + Math.PI / 2) * 3 / Math.PI) + 6) % 6);
  }, { signal });
  quick.onpointerup = () => { clearTimeout(timer); holding = false; if (picked >= 0) sayQuick(picked); };
  quick.onpointercancel = () => { clearTimeout(timer); holding = false; open(null); };
  mic.onpointerdown = event => {
    longMic = false;
    mic.setPointerCapture(event.pointerId);
    micTimer = window.setTimeout(() => { longMic = true; commands.press(true); }, 260);
  };
  const release = () => { clearTimeout(micTimer); commands.press(false); };
  mic.onpointerup = mic.onlostpointercapture = mic.onpointercancel = release;
  window.addEventListener('blur', () => { clearTimeout(timer); holding = false; release(); if (!wheel.hidden) open(null); }, { signal });
  window.addEventListener('keydown', event => {
    if (root.hidden || event.isComposing || event.metaKey || event.altKey || event.ctrlKey) return;
    if (event.code === 'Escape') {
      if (!log.hidden || !menu.hidden || !wheel.hidden) open(null);
      else if (pair) commands.cancel();
      else return;
    } else if ((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return;
    else if ((event.code === 'Space' || event.code === 'Enter') && event.target instanceof HTMLButtonElement) return;
    else if (event.code === 'KeyQ' && frame.hidden) {
      if (!event.repeat) { holding = true; pick(-1); open(wheel); }
    } else if (event.code === 'KeyV' && !mic.hidden) {
      if (!event.repeat) commands.press(true);
    } else if (!wheel.hidden && /^Digit[1-6]$/.test(event.code)) pick(Number(event.key) - 1);
    else if (event.code === 'Enter' && frame.hidden && !(event.target instanceof HTMLButtonElement)) open(log);
    else if (!(pair?.active && (pair.kind !== 'hands' || !pair.mine) && /^(Key[WASDEF]|Shift|Space|Arrow)/.test(event.code))) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, { capture: true, signal });
  window.addEventListener('keyup', event => {
    if (event.code === 'KeyV') release();
    if (event.code === 'KeyQ' && holding) { holding = false; if (picked >= 0) sayQuick(picked); }
  }, { signal });
  root.addEventListener('pointerdown', commands.unlock, { signal });
  function resize() {
    const viewport = window.visualViewport;
    root.style.setProperty('--height', `${viewport?.height ?? innerHeight}px`);
    root.style.setProperty('--offset', `${viewport?.offsetTop ?? 0}px`);
  }
  resize();
  window.visualViewport?.addEventListener('resize', resize, { signal });
  window.visualViewport?.addEventListener('scroll', resize, { signal });
  window.addEventListener('resize', resize, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer); clearTimeout(micTimer);
    if (preview) URL.revokeObjectURL(preview);
    root.remove();
  });
  return {
    show(value: boolean) {
      root.hidden = !value;
      if (!value) { open(null); self.clear(); partner.clear(); release(); holding = false; clearTimeout(timer); }
    },
    online(available: boolean, voice: boolean) {
      offline = !available;
      mic.hidden = !available || !voice;
      status.textContent = available ? 'Chuyện hai ta' : 'Bạn đồng hành';
    },
    voice(state: VoiceState, speaking: boolean) {
      listen.hidden = state !== 'ring';
      hangup.hidden = state === 'off';
      mic.setAttribute('aria-pressed', String(speaking));
      mic.dataset.call = state;
    },
    say(mine: boolean, text: string, character: string) {
      (mine ? self : partner).say(text);
      const row = element(history, 'p', '');
      element(row, 'strong', '', !mine && offline ? 'Bạn đồng hành' : character === 'her' ? 'Em' : 'Anh');
      element(row, 'span', '', text);
      if (history.childElementCount > 50) history.firstChild?.remove();
      if (!log.hidden) history.scrollTop = history.scrollHeight;
      else if (!mine) chat.classList.add('qs-unread');
    },
    notice(text: string) { toast.textContent = text; toastUntil = ctx.uniforms.uTime.value + 3; },
    picture(blob: Blob) {
      if (preview) URL.revokeObjectURL(preview);
      download.href = preview = URL.createObjectURL(blob);
      download.hidden = false;
    },
    pair(next?: Pair) {
      pair = next;
      const photo = next?.active && next.kind === 'photo';
      root.classList.toggle('qs-photo', Boolean(photo));
      root.classList.toggle('qs-lock', Boolean(next?.active && (next.kind !== 'hands' || !next.mine)));
      frame.hidden = !photo;
      near.hidden = true;
      detail.replaceChildren();
      open(next && !photo ? detail : null);
      if (!next || photo) return;
      const waiting = !next.active && next.mine;
      element(detail, 'span', '', `${waiting ? 'Đang chờ: ' : ''}${titles[next.kind]}${!next.active && !waiting ? '?' : ''}`);
      if (!next.active && next.text) element(detail, 'p', '', next.text);
      if (!next.active && !waiting) {
        if (next.kind === 'lantern') composer(detail, 'Điều ước của mình…', 80, commands.accept);
        else button(detail, 'Đồng ý', () => commands.accept('')).className = 'qs-yes';
      }
      button(detail, next.active ? 'Dừng' : waiting ? 'Hủy' : 'Để sau', commands.cancel);
    },
    update(time: number, close: boolean, first: Vector3, second: Vector3, elapsed: number) {
      if (near.hidden !== (!close || Boolean(pair))) near.hidden = !close || Boolean(pair);
      if (!close && !menu.hidden) { open(null); menuHome(); }
      if (time > toastUntil && toast.textContent) toast.textContent = '';
      if (!frame.hidden) {
        const number = elapsed >= 1 && elapsed < 4 ? String(Math.ceil(4 - elapsed)) : '';
        if (countdown.textContent !== number) countdown.textContent = number;
      }
      const both = self.speaking() && partner.speaking();
      const side = both ? (across.subVectors(first, second).dot(horizontal.setFromMatrixColumn(ctx.camera.matrixWorld, 0)) > 0 ? 1 : -1) : 0;
      self.update(first, time, side);
      partner.update(second, time, -side);
    },
  };
}
