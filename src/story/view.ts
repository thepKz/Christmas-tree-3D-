import type { GiftConfig } from '../types';
import { visitFor } from './visit.ts';
import { plazaLink } from '../render/plazaLink.ts';
import { watchLoad } from './load.ts';
import { characterNames, offerCopy, preloadInvite } from './arrival.ts';

export const display = (text: string) => text.replace(/[\u00b7\u2014]/g, ' ');

const star = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
  <path d="M20 0Q21 18 35 20Q21 22 20 40Q19 22 5 20Q19 18 20 0Z"/>
  <path d="m9 9 11 11 11-11-11 11 11 11-11-11L9 31" fill="none" stroke="currentColor"/>
</svg>`;

const flourish = `<svg aria-hidden="true" class="gs-ink" viewBox="0 0 188 54" fill="none" stroke="currentColor" stroke-linecap="round">
  <path pathLength="1" d="M3 39Q38 43 64 11C77-6 41 9 41 34S73 32 81 18Q67 49 90 22Q77 43 95 27T103 28Q111 20 110 27Q102 46 133 9C137 2 119 15 116 28S122 20 126 24Q128 39 151 24C165 15 160 15 156 28C169 10 104 40 68 46Q34 51 80 45Q121 37 184 39"/>
</svg>`;

const seal = '<span class="gs-wax"><span></span></span>'.repeat(5);
const crest = `<span class="gs-crest" aria-hidden="true">${star}</span>`;
const motes = `<span class="gs-motes" aria-hidden="true">${star.repeat(8)}</span>`;

export function mountStory() {
  const visit = visitFor(new URL(location.href));
  if (!visit.state.opened && !plazaLink()) preloadInvite();
  const root = document.createElement('div');
  root.className = 'gift-story';
  root.dataset.tier = '0';
  root.dataset.phase = 'intro';
  root.innerHTML = `
    <button class="gs-sound gs-round" type="button" aria-label="Tắt âm thanh" aria-pressed="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 9h3l5-4v14l-5-4H4z"/><path class="gs-waves" d="M15 9q3 3 0 6m3-9q6 6 0 12"/>
        <path class="gs-cross" d="m16 10 5 5m0-5-5 5"/>
      </svg>
    </button>
    <section class="gs-intro" aria-busy="true">
      ${motes}<span class="gs-glow" aria-hidden="true"></span>
      <span class="gs-power"><svg aria-hidden="true" viewBox="0 0 26 16" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="1" y="2" width="21" height="12" rx="3"/><path d="M25 6v4"/><rect x="4" y="5" width="6" height="6" rx="1" fill="currentColor"/>
      </svg>Tiết kiệm pin</span>
      <form class="gs-invite">
        <h1>Giáng sinh <em>của hai ta</em></h1>
        <h1 class="gs-welcome" hidden>
          <span class="gs-keepsake" aria-hidden="true"></span>
          Chào mừng trở lại<span class="gs-comma">,</span> <span class="gs-recipient"></span>
        </h1>
        <div class="gs-alone" role="status" hidden>
          <span class="gs-keepsake" aria-hidden="true"></span>
          <p>Lời mời này không còn mở được phòng.<br>Em vẫn có thể dạo làng nhé.</p>
        </div>
        <button class="gs-envelope" aria-label="Mở phong bì" disabled>
          <span class="gs-flap"><span class="gs-name"></span></span>
          <span class="gs-card" aria-hidden="true">${crest}<span class="gs-dedication"></span></span>
          <span class="gs-seal" aria-hidden="true">${seal}</span>
        </button>
        <div class="gs-entry">
          <div class="gs-loader">
            <div class="gs-meter" role="progressbar" aria-label="Đang chuẩn bị quà">
              <svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="currentColor">
                <circle cx="40" cy="40" r="38" stroke-dasharray="1 4"/>
                <circle cx="40" cy="40" r="34" stroke-opacity=".3"/>
                <circle class="gs-fill" cx="40" cy="40" r="34" stroke-width="2.5" stroke-linecap="round"
                  transform="rotate(-90 40 40)" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
              </svg>
              <span>0 kB</span>
            </div>
          </div>
          <div class="gs-lock" hidden>
            <input type="password" placeholder="Mật mã" aria-label="Mật mã mở quà" aria-describedby="gs-error" autocomplete="off" enterkeyhint="go">
            <span id="gs-error" role="alert"></span>
          </div>
          <div class="gs-options">
            <button class="gs-start gs-action" disabled>${star}<span class="gs-label">Mở quà</span>${star}</button>
            <button class="gs-reread gs-secondary" type="submit" hidden>Đọc lại thư</button>
          </div>
        </div>
        <aside class="gs-rotate">
          <svg aria-hidden="true" viewBox="0 0 64 56" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 24Q12 5 33 5l-6-4m6 4-6 6M54 32Q52 51 31 51l6-6m-6 6 6 4"/>
            <rect x="12" y="16" width="40" height="24" rx="4"/><path d="M47 25v6"/>
          </svg>
          <span>Xoay ngang điện thoại</span>
        </aside>
      </form>
    </section>
    <button class="gs-advance gs-secondary" type="button" aria-keyshortcuts="Escape" hidden>Chạm để bỏ qua</button>
    <button class="gs-back gs-round" type="button" aria-label="Về ngắm cây" title="Về ngắm cây" aria-keyshortcuts="Escape" hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7"/>
      </svg>
    </button>
    <div class="gs-explore" role="group" aria-label="Cây thông và ngôi làng" tabindex="-1" inert>
      <button class="gs-walk gs-action" type="button" hidden>
        <span class="gs-lantern" aria-hidden="true"></span>Dạo làng
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 12h17m-7-7 7 7-7 7"/>
        </svg>
      </button>
      <span class="gs-room" role="status" hidden></span>
      <span class="gs-hint">Chọn khung ảnh</span>
      <button class="gs-photo gs-action" type="button" aria-keyshortcuts="E Enter" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-4 3 2 5-6 6 6"/>
        </svg>Xem kỷ niệm<kbd aria-hidden="true">E</kbd>
      </button>
      <button class="gs-read gs-secondary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="1.5"/><path d="m3 6 9 7 9-7M3 18l6.5-7M21 18l-6.5-7"/>
        </svg><span></span>
      </button>
    </div>
    <section class="gs-letter" aria-label="Thư" inert>
      ${motes}
      <button class="gs-close gs-round" aria-label="Đóng thư">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5"/></svg>
      </button>
      <div class="gs-stock">
        <article class="gs-sheet" tabindex="0">
          ${crest}
          <span class="gs-flower" aria-hidden="true"></span>
          <div class="gs-copy"></div>
          <footer class="gs-signature"><span></span>${flourish}</footer>
        </article>
      </div>
      <div class="gs-lighting"><span role="status">Đang thắp cây…</span></div>
      <button class="gs-skip gs-secondary">Xem trọn lá thư</button>
      <div class="gs-letter-actions" hidden>
        <button class="gs-continue gs-secondary">Dạo làng</button>
        <button class="gs-wish gs-action" hidden><span></span> ${star}</button>
      </div>
    </section>
    <section class="gs-finale" inert>
      ${motes}
      <h2 tabindex="-1"></h2>
      <button class="gs-replay gs-secondary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>
        </svg>Xem lại từ đầu
      </button>
    </section>
    <span class="gs-ring" hidden></span>`;

  const get = <ElementType extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<ElementType>(selector)!;
  const sound = get<HTMLButtonElement>('.gs-sound');
  const muted = () => sound.getAttribute('aria-pressed') === 'true';
  function setMuted(silent: boolean) {
    sound.setAttribute('aria-pressed', String(silent));
    sound.title = silent ? 'Bật âm thanh' : 'Tắt âm thanh';
  }
  setMuted(visit.state.muted);
  sound.addEventListener('click', () => {
    setMuted(!muted());
    visit.save({ muted: muted() });
  });
  function welcome(show: boolean) {
    root.toggleAttribute('data-return', show);
    get('h1').hidden = show;
    get('.gs-welcome').hidden = !show;
    const envelope = get<HTMLButtonElement>('.gs-envelope');
    envelope.type = show ? 'button' : 'submit';
    envelope.hidden = show;
    get('.gs-label').textContent = show ? 'Vào làng' : 'Mở quà';
    get('.gs-reread').hidden = !show;
  }
  welcome(visit.state.opened);
  document.querySelector('#ui')!.append(root);
  offerCopy(root);
  const intro = get('.gs-intro');
  const envelope = get<HTMLButtonElement>('.gs-envelope');
  const start = get<HTMLButtonElement>('.gs-start');
  const input = get<HTMLInputElement>('.gs-lock input');
  const error = get('#gs-error');
  const letter = get('.gs-letter');
  const sheet = get('.gs-sheet');
  const meter = get('.gs-meter');
  const stopLoad = watchLoad(meter);
  let config: GiftConfig | undefined;
  let open: ((reread: boolean, early: boolean) => void) | undefined;
  let pending: 'open' | 'reread' | undefined;

  function address(gift: GiftConfig) {
    if (open) return;
    config = gift;
    const names = characterNames(config);
    const greeting = 'Gửi ' + names.her;
    get('.gs-read span').textContent = 'Thư gửi ' + names.her;
    letter.setAttribute('aria-label', 'Thư gửi ' + names.her);
    get('.gs-wish span').textContent = 'Ước cùng ' + names.him;
    get('.gs-recipient').textContent = names.her;
    get('.gs-name').textContent = greeting;
    get('.gs-dedication').textContent = greeting;
    envelope.setAttribute('aria-label', `Mở phong bì gửi ${names.her}`);
    envelope.style.setProperty('--name-size', `${Math.min(8.5, 96 / greeting.length)}cqw`);
    const initials = display(typeof config.initials === 'string' ? config.initials : 'A ♥ E');
    root.querySelectorAll<HTMLElement>('.gs-wax span').forEach(label => {
      label.textContent = initials;
      label.style.fontSize = `${Math.min(4.8, 25 / Math.max(1, initials.length))}cqw`;
    });
    get('.gs-signature span').textContent = display(config.fromName);
    get('.gs-lock').hidden = !config.passcode;
    input.inputMode = config.passcode && /^\d+$/.test(config.passcode) ? 'numeric' : 'text';
    intro.setAttribute('aria-busy', 'false');
    envelope.disabled = start.disabled = false;
    if (pending === undefined) root.append(meter);
  }

  function dismiss() {
    pending = undefined;
    root.removeAttribute('data-lighting');
    root.append(meter);
    intro.inert = false;
    letter.inert = true;
    get('.gs-skip').hidden = false;
  }
  get('.gs-close').addEventListener('click', event => {
    if (pending === undefined) return;
    event.stopImmediatePropagation();
    dismiss();
    start.focus({ preventScroll: true });
  });
  letter.addEventListener('keydown', event => {
    if (pending !== undefined && event.key === 'Escape') get('.gs-close').click();
  });
  input.addEventListener('input', () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  get<HTMLFormElement>('form').addEventListener('submit', event => {
    event.preventDefault();
    if (!config || start.disabled || intro.inert) return;
    if (config.passcode && input.value !== config.passcode) {
      error.textContent = input.value ? 'Chưa đúng rồi, thử lại nhé.' : 'Nhập mật mã để mở quà nhé.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
      return;
    }
    input.value = '';
    input.blur();
    const reread = event.submitter === get('.gs-reread');
    if (open) return open(reread, false);
    pending = reread ? 'reread' : 'open';
    if (!visit.state.opened) performance.mark('story:seal');
    root.setAttribute('data-lighting', '');
    intro.inert = true;
    get('.gs-skip').hidden = true;
    get('.gs-lighting').prepend(meter);
    writeLetter(get('.gs-copy'), config.letter.map(display), () => {})(Infinity);
    letter.inert = false;
    sheet.scrollTop = 0;
    sheet.focus({ preventScroll: true });
    performance.mark('story:letter-preview');
  });

  function connect(gift: GiftConfig, reveal: NonNullable<typeof open>) {
    const sameLock = (config?.passcode || '') === (gift.passcode || '');
    address(gift);
    open = reveal;
    const request = pending;
    if (request !== undefined) dismiss();
    stopLoad();
    meter.remove();
    if (request !== undefined && sameLock) reveal(request === 'reread', true);
  }
  return { root, get, sound, muted, visit, welcome, address, connect, stopLoad };
}

export function writeLetter(parent: HTMLElement, paragraphs: string[], onPage: () => void) {
  const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('vi', { granularity: 'grapheme' });
  parent.replaceChildren();
  const lines = paragraphs.map(text => {
    const paragraph = document.createElement('p');
    const complete = document.createElement('span');
    const visible = document.createElement('span');
    complete.className = 'gs-sr';
    complete.textContent = text;
    visible.setAttribute('aria-hidden', 'true');
    paragraph.append(complete, visible);
    parent.append(paragraph);
    const ink = text.replace(/ (?=\S+$)/gm, '\u00a0');
    const letters = segmenter ? Array.from(segmenter.segment(ink), part => part.segment) : Array.from(ink);
    return { letters, visible };
  });
  const count = lines.reduce((sum, line) => sum + line.letters.length, 0);
  const speed = Math.max(38, count / 8);
  let written = 0;
  let line = 0;
  let offset = 0;
  return (elapsed: number) => {
    const until = Math.min(count, Math.floor(elapsed * speed));
    let startedParagraph = false;
    while (written < until) {
      const { letters, visible } = lines[line];
      const take = Math.min(letters.length - offset, until - written);
      if (offset === 0 && take > 0) startedParagraph = true;
      visible.textContent += letters.slice(offset, offset + take).join('');
      offset += take;
      written += take;
      if (offset === letters.length) {
        line++;
        offset = 0;
      }
    }
    if (startedParagraph && Number.isFinite(elapsed)) onPage();
    return written === count;
  };
}

export function trackRing(ring: HTMLElement, signal: AbortSignal) {
  const hide = () => { ring.hidden = true; };
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element) || event.target.closest('input')) return hide();
    ring.hidden = false;
    ring.classList.toggle('gs-over', !!event.target.closest('button'));
    ring.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
  }, { signal, passive: true });
  document.addEventListener('pointerleave', hide, { signal });
  window.addEventListener('blur', hide, { signal });
}
