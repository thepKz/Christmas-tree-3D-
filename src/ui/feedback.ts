const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = [
  '.gift-story', '.gs-mobile', '.walk-controls', '.memories-view', '.qs',
  '.ui-panel', '.net-loader', '.net-letter',
].map(scope => scope + ' button:enabled').join(', ') + ', .gs-expand:enabled, .winter-prompt:enabled, .wardrobe-trigger:enabled';

function tap(event: PointerEvent) {
  if (!event.isTrusted || event.button !== 0 || reduced.matches || !(event.target instanceof Element) ||
    document.documentElement.hasAttribute('data-winter-no-haptics')) return;
  const button = event.target.closest(buttons);
  if (!button || button.closest('[inert], [aria-disabled=true]')) return;
  try { navigator.vibrate(8); } catch { return; }
}

if (typeof navigator.vibrate === 'function') {
  document.addEventListener('pointerdown', tap, { capture: true, passive: true });
  import.meta.hot?.dispose(() => document.removeEventListener('pointerdown', tap, true));
}
