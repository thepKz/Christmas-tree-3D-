import type { GiftConfig } from '../types';
import { giftGrant, invitation } from './sync';
import './net.css';

const base = new URL(import.meta.env.BASE_URL, document.baseURI);
let letterRequest: Promise<GiftConfig | undefined> | undefined;

async function fetchLetter() {
  for (const delay of [0, 600, 1200]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const response = await fetch(new URL('gift/config.json', base), {
        priority: 'high', cache: delay ? 'reload' : 'default', signal: AbortSignal.timeout(9000),
      });
      if (response.status === 401 || response.status === 403) break;
      if (!response.ok) continue;
      const config: GiftConfig = await response.json();
      if (Array.isArray(config.letter) && config.letter.length && config.letter.every(line => typeof line === 'string') &&
          typeof config.fromName === 'string' && (config.passcode === undefined || typeof config.passcode === 'string')) {
        return config;
      }
    } catch {}
  }
  letterRequest = undefined;
}

async function offline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  const worker = new URL('sw.js', base);
  const bundle = new URL(import.meta.url).pathname.split('/').pop();
  if (bundle) worker.searchParams.set('build', bundle);
  await navigator.serviceWorker.register(worker, { updateViaCache: 'none' });
  const registration = await navigator.serviceWorker.ready;
  const paths = Object.keys(import.meta.glob('/public/{models,textures,sound,characters,wardrobe,gift,icons,ui}/**/*'))
    .filter(path => !path.endsWith('.md'))
    .map(path => path.slice('/public/'.length).split('/').map(encodeURIComponent).join('/').replaceAll('%40', '@'));
  paths.push('manifest.webmanifest');
  const images = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
  for (const image of Object.values(images)) paths.push(new URL(image, base).pathname.slice(base.pathname.length));
  registration.active?.postMessage({ type: 'warm', paths });
}

function quickLetter() {
  const dialog = document.createElement('dialog');
  dialog.className = 'net-letter';
  dialog.setAttribute('aria-label', 'Thư Giáng sinh');
  dialog.innerHTML = `<article><h2>Giáng sinh của hai ta</h2>
    <p role="status">Đang mở thư…</p>
    <form hidden><input type="password" aria-label="Mật mã" placeholder="Mật mã" autocomplete="off" required>
      <button type="submit">Đọc thư</button></form>
    <button hidden>Thử lại</button>
    <button type="button">Trở lại</button></article>`;
  const back = dialog.querySelector<HTMLButtonElement>('[type=button]')!;
  const retry = dialog.querySelector<HTMLButtonElement>('article > button[hidden]')!;
  const form = dialog.querySelector('form')!;
  const text = dialog.querySelector('p')!;
  const input = dialog.querySelector('input')!;
  const ready = () => { back.textContent = 'Vào làng'; };
  window.addEventListener('scene-ready', ready, { once: true });
  dialog.onclose = () => {
    window.removeEventListener('scene-ready', ready);
    dialog.remove();
  };
  back.onclick = () => dialog.close();
  document.body.append(dialog);
  dialog.showModal();
  async function open() {
    retry.hidden = true;
    text.textContent = 'Đang mở thư…';
    const config = await (letterRequest ??= fetchLetter());
    if (!dialog.open) return;
    if (!config) {
      text.textContent = 'Chưa nhận được thư. Kiểm tra kết nối rồi thử lại nhé.';
      retry.hidden = false;
      retry.focus();
      return;
    }
    const reveal = () => {
      form.hidden = true;
      text.textContent = [...config.letter, config.fromName].join('\n\n').replace(/[\u00b7\u2014]/g, ' ');
      dialog.scrollTop = 0;
    };
    if (!config.passcode) return reveal();
    text.textContent = 'Nhập mật mã để đọc thư.';
    form.hidden = false;
    if (/^\d+$/.test(config.passcode)) input.inputMode = 'numeric';
    input.focus();
    form.onsubmit = event => {
      event.preventDefault();
      if (input.value === config.passcode) reveal();
      else text.textContent = 'Mật mã chưa đúng. Thử lại nhé.';
    };
  }
  retry.onclick = open;
  void open();
}

function loading() {
  if (document.documentElement.dataset.ready === '1') return;
  const loader = document.querySelector('.gs-loader');
  const panel = document.createElement('div');
  panel.className = loader ? 'net-loader' : 'net-loader net-alone';
  panel.innerHTML = `<progress aria-label="Đang chuẩn bị quà"></progress><button type="button" hidden>Vào luôn</button>`;
  (loader ?? document.body).append(panel);
  const progress = panel.querySelector('progress')!;
  const skip = panel.querySelector('button')!;
  const update = (event: Event) => {
    const { done, total } = (event as CustomEvent).detail;
    if (total > 0) progress.value = Math.min(0.98, done / total);
  };
  window.addEventListener('boot-progress', update);
  const timer = window.setTimeout(() => { skip.hidden = false; }, 20000);
  skip.onclick = () => {
    if (window.dispatchEvent(new Event('boot-skip', { cancelable: true }))) quickLetter();
  };
  window.addEventListener('scene-ready', () => {
    window.clearTimeout(timer);
    window.removeEventListener('boot-progress', update);
    panel.remove();
  }, { once: true });
}

if (import.meta.env.PROD && location.protocol === 'https:') {
  try {
    const grant = await giftGrant(invitation(new URL(location.href)));
    document.cookie = `ct_gift=${grant}; Path=${base.pathname}gift/; Secure; SameSite=Strict${grant ? '' : '; Max-Age=0'}`;
  } catch {}
}
letterRequest = fetchLetter();
loading();
void offline().catch(() => {});
