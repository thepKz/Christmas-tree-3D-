import type { Tier } from '../types';
import type { playSession } from './session';

type Step = 'rotate' | 'install' | 'browser' | 'fullscreen' | 'settings' | 'recovery';
type Action = 'install' | 'browser' | 'skip' | 'enter' | 'exit' | 'power' | 'settings' | 'help' | 'handoff';

const icon = (path: string) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const expand = icon('M3 9V5h6m6 0h6v4m0 6v4h-6m-6 0H3v-4');
const share = icon('M8 9H4v12h16V9h-4M12 14V2m-4 4 4-4 4 4');
const plus = icon('M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M12 7v10M7 12h10');
const glint = `<svg class="gs-north" aria-hidden="true" viewBox="0 0 150 40" fill="currentColor">
  <path d="M0 20 56 19.5 61 20 56 20.5zM150 20 94 19.5 89 20 94 20.5zM75 0Q76 19 87 20Q76 21 75 40Q74 21 63 20Q74 19 75 0"/>
  <path d="m68 13 7 5 7-5-5 7 5 7-7-5-7 5 5-7z"/></svg>`;

export function createGuide(tier: Tier, apple: boolean, embedded: boolean, signal: AbortSignal, act: (action: Action) => void) {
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
      <p>Nếu màn hình chưa xoay, hãy ${apple ? 'tắt khóa xoay trong Trung tâm điều khiển' : 'bật tự động xoay'} nhé.</p>
      <button data-retry class="gs-gold">${expand}Chơi toàn màn hình</button>
      ${embedded ? '<button data-act="handoff">Mở bằng trình duyệt</button>' : ''}
    </section>
    <section data-step="fullscreen">
      <div class="gs-chimes" aria-hidden="true"></div>
      <h2 id="mobile-fullscreen">Đêm nay, chỉ hai ta</h2>
      <button data-act="enter" class="gs-gold">${expand}Chơi toàn màn hình</button>
      <button data-act="skip">Để sau</button>
    </section>
    <section data-step="settings">
      <h2 id="mobile-settings">Màn hình và pin</h2>
      <button data-retry class="gs-gold">${expand}Chơi toàn màn hình</button>
      <button data-act="exit">Thoát toàn màn hình</button>
      <button data-act="help">Cách mở từ Màn hình chính</button>
      <button data-act="power" role="switch" aria-label="Tiết kiệm pin" aria-describedby="mobile-fps">
        Tiết kiệm pin <span aria-hidden="true"></span>
      </button>
      <p id="mobile-fps" aria-live="polite"></p>
      <button data-done class="gs-gold">Tiếp tục</button>
    </section>
    <section data-step="recovery" role="status">
      <div class="gs-chimes" aria-hidden="true"></div>
      <h2 id="mobile-recovery">Đang thắp lại đèn…</h2>
      <p>Ngôi làng sẽ hiện lại khi màn hình sẵn sàng.</p>
      <button data-reload hidden class="gs-gold">Tải lại ở chế độ nhẹ</button>
    </section>
    <section data-step="install">
      <h2 id="mobile-install">Mở từ Màn hình chính</h2>
      <ol>
        <li>${share}<span>Trong Safari, chạm <strong>Chia sẻ</strong> rồi chọn <strong>Thêm vào Màn hình chính</strong>.</span></li>
        <li>${plus}<span>Bật <strong>Mở dưới dạng ứng dụng web</strong> nếu có, rồi chạm <strong>Thêm</strong>.</span></li>
      </ol>
      <p>${location.hash.includes('k=') ? 'Giữ liên kết gốc để vào lại phòng riêng.' : 'Hoặc chọn “Ẩn thanh công cụ” trong menu trang của Safari.'}</p>
      <button data-act="install" class="gs-gold">Tiếp tục tại đây</button>
    </section>
    <section data-step="browser">
      ${glint}
      <h2 id="mobile-browser">Mở bằng ${apple ? 'Safari' : 'Chrome'}</h2>
      <p>Chọn mở trong trình duyệt từ menu. Nếu không thấy, hãy sao chép liên kết và dán vào ${apple ? 'Safari' : 'Chrome'}.</p>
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
  retry.setAttribute('aria-label', 'Màn hình và pin');
  retry.setAttribute('aria-haspopup', 'dialog');
  retry.innerHTML = expand;
  retry.onclick = () => act('settings');
  document.body.append(dialog, retry);
  const chrome = dialog.querySelector('a')!;
  const copy = dialog.querySelector<HTMLButtonElement>('[data-copy]')!;
  const fallback = dialog.querySelector('input')!;
  let current: Step | null = null;
  const dismiss = { install: 'install', browser: 'browser', fullscreen: 'skip', settings: 'skip' } as const;
  const reload = dialog.querySelector<HTMLButtonElement>('[data-reload]')!;
  let recoveryTimer = 0;
  reload.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set('tier', '0');
    location.replace(url.href);
  };
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (current && current !== 'rotate' && current !== 'recovery') act(dismiss[current]);
  });
  dialog.addEventListener('keydown', event => event.stopPropagation());
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-act]')) {
    button.onclick = () => act(button.dataset.act as Action);
  }
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-retry]')) button.onclick = () => act('enter');
  dialog.querySelector<HTMLButtonElement>('[data-done]')!.onclick = () => act('skip');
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
  const power = dialog.querySelector<HTMLButtonElement>('[data-act="power"]')!;
  const fps = dialog.querySelector('#mobile-fps')!;
  function update(session: ReturnType<typeof playSession>, homeGuide: boolean) {
    for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-act="enter"], [data-retry]')) {
      button.hidden = !session.supported || session.full();
    }
    dialog.querySelector<HTMLButtonElement>('[data-act="exit"]')!.hidden = !session.element();
    dialog.querySelector<HTMLButtonElement>('[data-act="help"]')!.hidden = !homeGuide;
    if (power.getAttribute('aria-checked') !== String(session.saver)) {
      power.setAttribute('aria-checked', String(session.saver));
      fps.textContent = `Tối đa ${session.saver ? 30 : 60} khung hình mỗi giây`;
    }
  }
  function show(step: Step | null) {
    if (step === current) return;
    current = step;
    clearTimeout(recoveryTimer);
    reload.hidden = true;
    if (step === 'recovery') recoveryTimer = window.setTimeout(() => { reload.hidden = false; }, 8000);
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
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>('section:not([hidden]) button:not([hidden])')?.focus({ preventScroll: true });
  }
  signal.addEventListener('abort', () => {
    clearTimeout(recoveryTimer);
    dialog.close(); dialog.remove(); retry.remove();
  }, { once: true });
  return { show, update, retry, dialog };
}
