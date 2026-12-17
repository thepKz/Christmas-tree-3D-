import { Vector2, Vector3 } from 'three';
import type { Ctx } from '../types';
import { cleanText, filters, type Activity, type Filter, type Pair } from '../../server/social-rules';
import type { VoiceState } from './audio';
import './social.css';

const titles: Record<Activity, string> = {
  hands: 'Nắm tay', hug: 'Ôm nhau', sit: 'Ngồi bên nhau', dance: 'Khiêu vũ', throw: 'Ném tuyết',
  build: 'Đắp người tuyết', lantern: 'Thả đèn trời', photo: 'Chụp ảnh', write: 'Viết lên tuyết',
  carry: 'Cõng', gift: 'Trao quà', stars: 'Ngắm sao', kiss: 'Hôn má',
};
function locked(pair: Pair | undefined, offline: boolean) {
  if (!pair?.active) return false;
  if (pair.kind === 'carry') return !offline && pair.mine !== (pair.lead === 'him');
  return pair.kind !== 'hands' || !pair.mine;
}
const phrases = ['Nhớ em', 'Lại đây nè', 'Đẹp quá', 'Giáng sinh vui vẻ', 'Ôm cái nào', 'Thương anh'];
const icons = {
  chat: 'M6 18C0 14 1 3 12 3c13 0 13 16 0 16H9l-5 3z M8 9h8m-8 4h5',
  mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v4',
  send: 'M2 11l19-8-6 18-4-7z M11 14 21 3', close: 'M6 6l12 12M6 18 18 6',
  listen: 'M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z',
  hangup: 'M2 14q10-9 20 0l-2 4-5-2v-3H9v3l-5 2z',
  heart: 'M12 21C9 18 1 13 1 7.8A5.9 5.9 0 0 1 12 5 5.9 5.9 0 0 1 23 7.8C23 13 15 18 12 21Z',
  hug: 'M12 20C6 16 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-4 8-10 12zM3 11l5 2 2-1M21 11l-5 2-2-1',
  hands: 'M2 8l4-3 5 1M2 15l4 1 6 4q2 1 3-1l4-5M22 8l-5-3h-4l-5 5q1 3 4 1l2-1 5 4 3-1M14 15l3 2',
  sit: 'M4 12V5h16v7M4 8h16M2 12h20v3H2zM5 15v5m14-5v5',
  dance: 'M9 18V6l11-3v12M9 10l11-3M9 18a3.25 2.6-15 1 1-6 0 3.25 2.6-15 1 1 6 0M20 15a3.25 2.6-15 1 1-6 0 3.25 2.6-15 1 1 6 0',
  throw: 'M22 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M13 9q0-2 2-3M7 10l-4 4m6 0-7 7m11-4-3 3',
  photo: 'M4 7h4l2-3h4l2 3h4q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0M19 10h.1',
  more: 'M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M19 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  save: 'M12 3v13m-5-5 5 5 5-5M3 15v5h18v-5',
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

function decorate(node: HTMLElement, title: string, icon: keyof typeof icons) {
  node.setAttribute('aria-label', title);
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  image.setAttribute('aria-hidden', 'true');
  image.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(image.namespaceURI, 'path');
  path.setAttribute('d', icons[icon]);
  image.append(path);
  node.append(image);
}

function button(parent: HTMLElement, title: string, run: () => void, icon?: keyof typeof icons) {
  const node = element(parent, 'button', icon ? 'qs-icon' : '', icon ? '' : title);
  node.type = 'button';
  node.onclick = run;
  if (icon) decorate(node, title, icon);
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
  const lines: { node: HTMLElement; ink: HTMLElement; rest: HTMLElement; start: number; glyphs: string[]; shown: number; role: string }[] = [];
  const point = new Vector3();
  const viewport = new Vector2();
  const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('vi');
  return {
    say(text: string, role: string) {
      if (lines.length === 3) lines.shift()!.node.remove();
      const node = element(stack, 'div', 'qs-speech');
      const copy = element(node, 'span', 'qs-copy');
      const ink = element(copy, 'span', '');
      const rest = element(copy, 'span', 'qs-draft', text);
      const glyphs = segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
      lines.push({ node, ink, rest, start: ctx.uniforms.uTime.value, glyphs, shown: 0, role });
    },
    clear() { lines.length = 0; stack.replaceChildren(); },
    update(head: Vector3, time: number) {
      while (lines.length && time - lines[0].start >= 6.45) lines.shift()!.node.remove();
      if (!lines.length) return;
      point.copy(head).project(ctx.camera);
      const hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > 1.1 || Math.abs(point.y) > 1.25;
      if (stack.hidden !== hidden) stack.hidden = hidden;
      if (hidden) return;
      const { width, height } = ctx.renderer.getSize(viewport);
      const headX = Math.round((point.x + 1) * width / 2);
      stack.style.setProperty('--head-x', `${headX}px`);
      stack.style.setProperty('--head-y', `${Math.round((1 - point.y) * height / 2)}px`);
      for (const line of lines) {
        const age = time - line.start;
        const count = still ? line.glyphs.length : Math.min(line.glyphs.length, 1 + Math.floor(age * Math.max(32, line.glyphs.length / 2.2)));
        if (line.shown !== count) {
          line.ink.textContent = line.glyphs.slice(0, count).join('');
          line.rest.textContent = line.glyphs.slice(count).join('');
          if (!still && line === lines.at(-1)) {
            const glyphs = line.glyphs.slice(line.shown, count);
            ctx.bus?.dispatchEvent(new CustomEvent('social:ink', { detail: { role: line.role, glyphs } }));
          }
          line.shown = count;
        }
        if (age > 6) line.node.style.opacity = String(1 - (age - 6) / .45);
      }
      return headX;
    },
    align(headX: number | undefined, otherX: number | undefined) {
      if (headX === undefined) return;
      let side = '';
      if (otherX !== undefined) {
        side = headX < otherX || (headX === otherX && mine) ? 'left' : 'right';
        stack.style.setProperty('--midpoint', `${(headX + otherX) / 2}px`);
      }
      if (stack.dataset.side !== side) stack.dataset.side = side;
    },
  };
}

export function hud(ctx: Ctx, commands: Commands, signal: AbortSignal, still: boolean) {
  const herName = ctx.config?.herName?.normalize('NFC').replace(/[\u00b7\u2014\s]+/gu, ' ').trim() || 'Em';
  const root = element(document.body, 'section', 'qs');
  root.hidden = true;
  root.lang = 'vi';
  root.style.setProperty('--qs-paper', `url("${ctx.base}textures/social/paper.webp")`);
  root.dataset.tier = String(ctx.quality.tier);
  root.setAttribute('aria-label', 'Chuyện hai ta');
  const self = speaker(root, true, ctx, still), partner = speaker(root, false, ctx, still);
  const bar = element(root, 'div', 'qs-bar');
  const chat = button(bar, 'Trò chuyện, nhấn giữ để nói nhanh', () => {
    if (!ignoreClick) open(log.hidden ? log : null);
    ignoreClick = false;
  }, 'chat');
  chat.setAttribute('aria-keyshortcuts', 'Enter T');
  const mic = button(bar, 'Bật hoặc tắt mic, giữ V để nói', () => {
    if (!longMic) commands.toggle();
    longMic = false;
  }, 'mic');
  const listen = button(bar, 'Nghe', commands.listen, 'listen');
  const hangup = button(bar, 'Ngắt thoại', commands.hangup, 'hangup');
  mic.hidden = listen.hidden = hangup.hidden = true;
  const compact = window.matchMedia?.('(max-height: 430px)');
  const together = button(root, 'Cùng nhau', () => showArc(near.hidden), 'heart');
  together.classList.add('qs-together');
  element(together, 'span', 'qs-cue').setAttribute('aria-hidden', 'true');
  const near = element(root, 'div', 'qs-arc');
  near.id = 'qs-actions';
  together.setAttribute('aria-controls', near.id);
  near.setAttribute('role', 'group');
  near.setAttribute('aria-label', 'Cùng nhau');
  const actions = (['hug', 'hands', 'dance', 'sit', 'throw', 'photo'] as const).map((kind, index) => {
    const action = button(near, titles[kind], () => kind === 'photo' ? options(kind) : propose(kind), kind);
    action.dataset.action = kind;
    action.style.setProperty('--angle', `${index * 60}deg`);
    return action;
  });
  const sit = actions.find(button => button.dataset.action === 'sit')!;
  button(near, 'Thêm hoạt động cùng nhau', () => options('more'), 'more').dataset.action = 'more';
  near.onclick = event => {
    if (event.target !== near || together.hidden) return;
    const bounds = near.getBoundingClientRect();
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    if (Math.hypot(dx, dy) < 31) return;
    actions[(Math.round(Math.atan2(dx, -dy) * 3 / Math.PI) + 6) % 6].click();
  };
  const toast = element(root, 'div', 'qs-toast qs-glass');
  toast.setAttribute('role', 'status');
  const log = element(root, 'div', 'qs-sheet qs-log qs-glass');
  log.dataset.mobileChat = '';
  const heading = element(log, 'header', '');
  const status = element(heading, 'h2', '', 'Bạn đồng hành');
  button(heading, 'Đóng trò chuyện', () => open(null), 'close');
  const history = element(log, 'div', 'qs-history');
  history.setAttribute('role', 'log');
  const input = composer(log, 'Nhắn một lời…', 200, commands.chat);
  function showLatest() { history.scrollTop = history.scrollHeight; }
  if (typeof ResizeObserver !== 'undefined') {
    const resize = new ResizeObserver(() => {
      if (document.activeElement === input) showLatest();
    });
    resize.observe(history);
    signal.addEventListener('abort', () => resize.disconnect(), { once: true });
  }
  const wheel = element(root, 'div', 'qs-wheel');
  wheel.setAttribute('role', 'dialog');
  wheel.setAttribute('aria-label', 'Nói nhanh');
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
  const download = element(bar, 'a', 'qs-icon qs-download');
  decorate(download, 'Lưu ảnh vừa chụp', 'save');
  download.download = 'Giang-sinh-cua-hai-ta.png';
  download.hidden = true;
  download.onclick = () => { download.hidden = true; };
  let pair: Pair | undefined, picked = -1, offline = true, toastUntil = 0, longMic = false, ignoreClick = false;
  let timer = 0, micTimer = 0, holding = false, preview = '', closeEnough = false;
  let chatPointer: number | undefined, micPointer: number | undefined;
  function showArc(expand = false) {
    const hidden = !closeEnough || Boolean(pair) || !log.hidden || !menu.hidden || !wheel.hidden;
    together.hidden = hidden || !compact?.matches;
    near.hidden = hidden || (!together.hidden && !expand);
    together.setAttribute('aria-expanded', String(!together.hidden && !near.hidden));
  }
  function dismissOutside(event: Event) {
    if (together.hidden || near.hidden) return;
    const path = event.composedPath();
    if (!path.includes(near) && !path.includes(together)) showArc();
  }
  compact?.addEventListener('change', () => showArc(), { signal });
  window.addEventListener('pointerdown', dismissOutside, { capture: true, signal });
  window.addEventListener('focusin', dismissOutside, { signal });
  function open(panel: HTMLElement | null) {
    for (const target of [menu, log, detail, wheel]) target.hidden = target !== panel;
    if (pair && panel === null) detail.hidden = !frame.hidden;
    root.classList.toggle('qs-dialog', !menu.hidden || !wheel.hidden || !log.hidden || (!detail.hidden && !pair?.active));
    if (panel !== wheel) { holding = false; pick(-1); }
    showArc();
    chat.setAttribute('aria-expanded', String(panel === log || panel === wheel));
    if (panel === log) {
      chat.classList.remove('qs-unread');
      showLatest();
      input.focus();
    }
  }
  function options(kind: 'more' | 'write' | 'lantern' | 'photo') {
    menu.replaceChildren();
    const head = element(menu, 'header', '');
    element(head, 'h2', '', kind === 'more' ? 'Cùng nhau' : titles[kind]);
    button(head, 'Đóng', () => open(null), 'close');
    open(menu);
    menu.classList.toggle('qs-activities', kind === 'more');
    if (kind === 'more') {
      for (const extra of ['carry', 'gift', 'stars', 'kiss'] as const) {
        button(menu, titles[extra], () => propose(extra)).dataset.action = extra;
      }
      for (const extra of ['build', 'lantern', 'write'] as const) {
        button(menu, titles[extra], () => extra === 'build' ? propose(extra) : options(extra));
      }
    } else if (kind === 'photo') {
      const labels = ['Đêm đông', 'Nắng mật', 'Ánh bạc'];
      filters.forEach((filter, index) => button(menu, labels[index], () => propose(kind, '', filter)));
    } else {
      composer(menu, kind === 'write' ? 'Lời trên tuyết…' : 'Điều ước của mình…', kind === 'write' ? 48 : 80,
        text => propose(kind, text)).focus();
    }
  }
  function propose(kind: Activity, text = '', filter: Filter = 'winter') {
    open(null);
    commands.invite(kind, text, filter);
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
  open(null);
  chat.oncontextmenu = mic.oncontextmenu = event => event.preventDefault();
  chat.onpointerdown = event => {
    if (chatPointer !== undefined || event.button !== 0) return;
    ignoreClick = false;
    chatPointer = event.pointerId;
    chat.setPointerCapture(chatPointer);
    timer = window.setTimeout(() => { ignoreClick = holding = true; pick(-1); open(wheel); }, 320);
  };
  window.addEventListener('pointermove', event => {
    if (!holding || wheel.hidden || (chatPointer !== undefined && chatPointer !== event.pointerId)) return;
    const bounds = wheel.getBoundingClientRect();
    const across = event.clientX - bounds.left - bounds.width / 2;
    const down = event.clientY - bounds.top - bounds.height / 2;
    const length = Math.hypot(across, down);
    pick(length < 37 || length > bounds.width * .55 ? -1 : (Math.round((Math.atan2(down, across) + Math.PI / 2) * 3 / Math.PI) + 6) % 6);
  }, { signal });
  function releaseChat(event?: PointerEvent) {
    if (event && event.pointerId !== chatPointer) return;
    clearTimeout(timer);
    chatPointer = undefined;
    holding = false;
    if (event?.type === 'pointerup') {
      if (picked >= 0) sayQuick(picked);
    } else if (!wheel.hidden) open(null);
  }
  chat.onpointerup = chat.onpointercancel = chat.onlostpointercapture = releaseChat;
  mic.onpointerdown = event => {
    if (micPointer !== undefined || event.button !== 0) return;
    longMic = false;
    micPointer = event.pointerId;
    mic.setPointerCapture(micPointer);
    micTimer = window.setTimeout(() => { longMic = true; commands.press(true); }, 260);
  };
  function releaseMic(event?: PointerEvent) {
    if (event && event.pointerId !== micPointer) return;
    micPointer = undefined;
    clearTimeout(micTimer);
    commands.press(false);
  }
  mic.onpointerup = mic.onlostpointercapture = mic.onpointercancel = releaseMic;
  window.addEventListener('blur', () => { releaseChat(); releaseMic(); showArc(); }, { signal });
  window.addEventListener('keydown', event => {
    if (root.hidden || event.isComposing || event.metaKey || event.altKey || event.ctrlKey) return;
    if (event.code === 'Escape') {
      if (!together.hidden && !near.hidden) {
        showArc();
        together.focus({ preventScroll: true });
      } else if (!log.hidden || !menu.hidden || !wheel.hidden) open(null);
      else if (pair) commands.cancel();
      else return;
    } else if ((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return;
    else if ((event.code === 'Space' || event.code === 'Enter') && event.target instanceof HTMLButtonElement) return;
    else if (event.code === 'KeyT' && frame.hidden) {
      if (!event.repeat) { holding = true; pick(-1); open(wheel); }
    } else if (event.code === 'KeyV' && !mic.hidden) {
      if (!event.repeat) commands.press(true);
    } else if (!wheel.hidden && /^Digit[1-6]$/.test(event.code)) pick(Number(event.key) - 1);
    else if (event.code === 'Enter' && frame.hidden && !(event.target instanceof HTMLButtonElement)) open(log);
    else if (!(locked(pair, offline) && /^(Key[WASDF]|Shift|Space|Arrow)/.test(event.code)) &&
      !(pair?.active && pair.kind === 'carry' && /^(KeyF|Space|Shift)/.test(event.code))) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, { capture: true, signal });
  window.addEventListener('keyup', event => {
    if (event.code === 'KeyV' && micPointer === undefined) commands.press(false);
    if (event.code === 'KeyT' && holding && chatPointer === undefined) { holding = false; if (picked >= 0) sayQuick(picked); }
  }, { signal });
  root.addEventListener('pointerdown', commands.unlock, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer); clearTimeout(micTimer);
    if (preview) URL.revokeObjectURL(preview);
    root.remove();
  });
  return {
    show(value: boolean) {
      root.hidden = !value;
      if (!value) { closeEnough = false; open(null); self.clear(); partner.clear(); releaseMic(); releaseChat(); }
    },
    online(available: boolean, voice: boolean) {
      offline = !available;
      mic.hidden = !available || !voice;
      if (mic.hidden && micPointer !== undefined) releaseMic();
      status.textContent = available ? 'Chuyện hai ta' : 'Bạn đồng hành';
    },
    voice(state: VoiceState, speaking: boolean) {
      listen.hidden = state !== 'ring';
      hangup.hidden = state === 'off';
      mic.setAttribute('aria-pressed', String(speaking));
      mic.dataset.call = state;
    },
    say(mine: boolean, text: string, character: string) {
      (mine ? self : partner).say(text, character);
      const row = element(history, 'p', '');
      element(row, 'strong', '', !mine && offline ? 'Bạn đồng hành' : character === 'her' ? herName : 'Anh');
      element(row, 'span', '', text);
      if (history.childElementCount > 50) history.firstChild?.remove();
      if (!log.hidden) showLatest();
      else if (!mine) chat.classList.add('qs-unread');
    },
    notice(text: string) { toast.textContent = text; toastUntil = ctx.uniforms.uTime.value + 3; },
    picture(blob: Blob) {
      if (preview) URL.revokeObjectURL(preview);
      download.href = preview = URL.createObjectURL(blob);
      download.hidden = false;
    },
    pair(next?: Pair) {
      if (pair?.kind === 'gift' || next?.active) toast.textContent = '';
      pair = next;
      root.classList.toggle('qs-duet', Boolean(next?.active && ['carry','stars','gift','kiss'].includes(next.kind)));
      root.classList.toggle('qs-gift', Boolean(next?.active && next.kind === 'gift'));
      const photo = next?.active && next.kind === 'photo';
      root.classList.toggle('qs-photo', Boolean(photo));
      root.classList.toggle('qs-lock', locked(next, offline));
      root.classList.toggle('qs-ride', Boolean(next?.active && next.kind === 'carry'));
      frame.hidden = !photo;
      near.hidden = true;
      detail.replaceChildren();
      open(next && !photo ? detail : null);
      if (!next || photo) return;
      if (next.active) {
        button(detail, 'Dừng', commands.cancel, 'close').classList.add('qs-stop');
        return;
      }
      const waiting = next.mine;
      element(detail, 'span', '', `${waiting ? 'Đang chờ: ' : ''}${titles[next.kind]}${!waiting ? '?' : ''}`);
      if (next.text) element(detail, 'p', '', next.text);
      if (!waiting) {
        if (next.kind === 'lantern') composer(detail, 'Điều ước của mình…', 80, commands.accept);
        else button(detail, 'Đồng ý', () => commands.accept('')).className = 'qs-yes';
      }
      button(detail, waiting ? 'Hủy' : 'Để sau', commands.cancel);
    },
    update(time: number, close: boolean, first: Vector3, second: Vector3, elapsed: number, byBench = false) {
      const suggestion = byBench ? 'sit' : 'hug';
      if (close && together.dataset.suggestion !== suggestion) {
        together.dataset.suggestion = suggestion;
        together.setAttribute('aria-label', `Cùng nhau, gợi ý: ${titles[suggestion]}`);
      }
      if (close !== closeEnough) {
        closeEnough = close;
        if (!close && !menu.hidden) open(null);
        else showArc();
      }
      const hideSeat = near.hidden || (byBench && together.hidden);
      if (sit.hidden !== hideSeat) sit.hidden = sit.inert = sit.disabled = hideSeat;
      if (time > toastUntil && toast.textContent) toast.textContent = '';
      if (!frame.hidden) {
        const number = elapsed >= 1 && elapsed < 4 ? String(Math.ceil(4 - elapsed)) : '';
        if (countdown.textContent !== number) countdown.textContent = number;
      }
      const selfX = self.update(first, time), partnerX = partner.update(second, time);
      self.align(selfX, partnerX);
      partner.align(partnerX, selfX);
    },
  };
}
