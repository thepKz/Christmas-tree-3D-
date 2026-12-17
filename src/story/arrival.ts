import type { GiftConfig } from '../types';

export function characterNames(config: Pick<GiftConfig, 'herName'> & { hisName?: string }) {
  function clean(value?: string) {
    return typeof value === 'string' ? value.normalize('NFC').replace(/[\s\u00b7\u2014]+/gu, ' ').trim() : '';
  }
  return { her: clean(config.herName) || 'Công Túa', him: clean(config.hisName) || 'Anh' };
}

export function offerCopy(root: HTMLElement) {
  const installed = !!(navigator as Navigator & { standalone?: boolean }).standalone ||
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (!entryHint(navigator.userAgent, installed)) return;
  const block = document.createElement('aside');
  block.className = 'gs-send';
  block.innerHTML = `<h2>Mở bằng trình duyệt</h2>
    <button type="button" class="gs-secondary" aria-live="polite">Sao chép liên kết</button>
    <input readonly hidden aria-label="Liên kết để sao chép">`;
  const button = block.querySelector('button')!;
  const field = block.querySelector('input')!;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = 'Đã sao chép';
    } catch {
      if (!block.isConnected) return;
      button.textContent = 'Sao chép thủ công';
      field.value = location.href;
      field.hidden = false;
      field.focus();
      field.select();
    }
  };
  root.querySelector('.gs-invite')!.append(block);
}

export function preloadInvite() {
  for (const asset of ['seal', 'envelope']) {
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = new URL(import.meta.env.BASE_URL + 'textures/story/' + asset + '.webp', document.baseURI).href;
    void image.decode().catch(() => {});
  }
}

export function powerSaving(tier: number, preference: string | null) {
  return preference === '30' || (tier === 0 && preference !== '60');
}

export function entryHint(userAgent: string, standalone: boolean) {
  if (standalone) return false;
  return /Zalo|FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|TikTok|BytedanceWebview|musical_ly|Aweme|;\s*wv\b/i.test(userAgent);
}

export function preparePhone(root: HTMLElement, tier: number, signal: AbortSignal) {
  const mobile = document.querySelector<HTMLDialogElement>('.gs-mobile');
  const browser = mobile?.querySelector('#mobile-browser');
  if (browser) {
    browser.textContent = 'Mở bằng trình duyệt';
    const prompt = browser.parentElement?.querySelector('p');
    if (prompt) prompt.textContent = 'Chọn mở trong trình duyệt từ menu, hoặc sao chép rồi dán liên kết vào trình duyệt.';
    root.querySelector('.gs-send')?.remove();
  }
  const install = mobile?.querySelector('#mobile-install');
  if (install) install.textContent = 'Thêm vào màn hình chính';
  const power = mobile?.querySelector('[data-act="power"]');
  function update() {
    root.toggleAttribute('data-saver', power?.getAttribute('aria-checked') === 'true');
  }
  if (power) {
    const observer = new MutationObserver(update);
    observer.observe(power, { attributeFilter: ['aria-checked'] });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    update();
  } else {
    let preference = null;
    try { preference = localStorage.getItem('gift:fps'); } catch {}
    root.toggleAttribute('data-saver', powerSaving(tier, preference));
  }
}
