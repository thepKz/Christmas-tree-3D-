import type { Tier } from '../types';

type Step = 'rotate' | 'install' | 'browser' | 'fullscreen';
type Action = 'portrait' | 'install' | 'browser' | 'skip' | 'enter';

const icon = (path: string) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const expand = icon('M3 9V5h6m6 0h6v4m0 6v4h-6m-6 0H3v-4');
const share = icon('M8 9H4v12h16V9h-4M12 14V2m-4 4 4-4 4 4');
const plus = icon('M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M12 7v10M7 12h10');
const glint = `<svg class="gs-north" aria-hidden="true" viewBox="0 0 150 40" fill="currentColor">
  <path d="M0 20 56 19.5 61 20 56 20.5zM150 20 94 19.5 89 20 94 20.5zM75 0Q76 19 87 20Q76 21 75 40Q74 21 63 20Q74 19 75 0"/>
  <path d="m68 13 7 5 7-5-5 7 5 7-7-5-7 5 5-7z"/></svg>`;

export function createGuide(tier: Tier, apple: boolean, signal: AbortSignal, act: (action: Action) => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'gs-mobile';
  dialog.dataset.tier = String(tier);
  const android = /Android/i.test(navigator.userAgent);
  dialog.innerHTML = `
    <section data-step="rotate">
      <div class="gs-handset" aria-hidden="true">
        <svg viewBox="0 0 140 140" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M13 70a57 57 0 0 1 57-57m-8-7 8 7-8 7M127 70a57 57 0 0 1-57 57m8 7-8-7 8-7"/>
          <g><rect x="46" y="29" width="48" height="82" rx="8"/><path d="M65 35h10m-13 69h16"/></g>
        </svg>${glint}
      </div>
      <h2 id="mobile-rotate">Xoay ngang điện thoại</h2>
      <p>Để ngắm trọn ngôi làng tuyết.</p>
    </section>
    <section data-step="fullscreen">
      ${glint}
      <h2 id="mobile-fullscreen">Đêm nay, chỉ hai ta</h2>
      <button data-act="enter" class="gs-gold">${expand}Chơi toàn màn hình</button>
      <button data-act="skip">Để sau</button>
    </section>
    <section data-step="install">
      ${glint}
      <h2 id="mobile-install">Chơi toàn màn hình</h2>
      <ol>
        <li>${share}<span>Trong Safari, chạm <strong>Chia sẻ</strong>.</span></li>
        <li>${plus}<span>Chọn <strong>Thêm vào Màn hình chính</strong>, rồi chạm <strong>Thêm</strong>.</span></li>
      </ol>
      <p>${location.hash.includes('k=') ? 'Để vào phòng riêng, giữ lại liên kết gốc.' : 'Mở lại từ biểu tượng cây thông.'}</p>
      <button data-act="install" class="gs-gold">Tiếp tục tại đây</button>
    </section>
    <section data-step="browser">
      ${glint}
      <h2 id="mobile-browser">Mở bằng ${apple ? 'Safari' : 'Chrome'}</h2>
      <p>Sao chép liên kết và dán vào trình duyệt để chơi toàn màn hình.</p>
      <div class="gs-links">
        <button data-copy aria-live="polite">Sao chép liên kết</button>
        <a class="gs-gold" hidden>Mở Chrome</a>
      </div>
      <input readonly hidden aria-label="Liên kết để sao chép">
      <button data-act="browser">Chơi tại đây</button>
    </section>`;
  const retry = document.createElement('button');
  retry.hidden = true;
  retry.className = 'gs-expand';
  retry.setAttribute('aria-label', 'Chơi toàn màn hình');
  retry.innerHTML = expand;
  retry.onclick = () => act('enter');
  document.body.append(dialog, retry);
  const chrome = dialog.querySelector('a')!;
  const copy = dialog.querySelector<HTMLButtonElement>('[data-copy]')!;
  const fallback = dialog.querySelector('input')!;
  let current: Step | null = null;
  const dismiss = { rotate: 'portrait', install: 'install', browser: 'browser', fullscreen: 'skip' } as const;
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    // Landscape is mandatory for the game: the rotate guide cannot be dismissed, only satisfied by turning the phone.
    if (current && current !== 'rotate') act(dismiss[current]);
  });
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-act]')) {
    button.onclick = () => act(button.dataset.act as Action);
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent = 'Đã sao chép';
    } catch {
      if (current !== 'browser') return;
      copy.textContent = 'Sao chép thủ công';
      fallback.value = location.href;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
    }
  };
  function show(step: Step | null) {
    if (step === current) return;
    current = step;
    if (step !== 'browser') {
      chrome.removeAttribute('href');
      fallback.value = '';
    }
    if (!step) { dialog.close(); return; }
    if (step === 'browser' && android && /^https?:$/.test(location.protocol)) {
      chrome.href = `intent://${location.host}${location.pathname}${location.search}${location.hash}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`;
      chrome.hidden = false;
    } else if (step === 'browser') copy.classList.add('gs-gold');
    for (const section of dialog.querySelectorAll('section')) section.hidden = section.dataset.step !== step;
    dialog.setAttribute('aria-labelledby', `mobile-${step}`);
    dialog.dataset.view = step;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('section:not([hidden]) button')?.focus({ preventScroll: true });
  }
  signal.addEventListener('abort', () => { dialog.close(); dialog.remove(); retry.remove(); }, { once: true });
  return { show, retry, dialog };
}
