export function attachVrmDebug(signal: AbortSignal) {
  const link = document.createElement('a');
  const url = new URL(location.href);
  url.searchParams.delete('debug');
  url.searchParams.set('vrm', '');
  link.href = url.href;
  link.textContent = 'Thử VRM';
  link.style.cssText = 'color:#fff2d7;padding:8px';
  function attach() {
    const copy = document.querySelector('body > div > button[data-j]');
    if (copy && !link.isConnected) copy.after(link);
  }
  const observer = new MutationObserver(attach);
  observer.observe(document.body, { childList: true });
  attach();
  signal.addEventListener('abort', () => { observer.disconnect(); link.remove(); }, { once: true });
}
