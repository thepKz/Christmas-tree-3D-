const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = [
  '.gift-story', '.gs-mobile', '.walk-controls', '.memories-view', '.qs',
  '.ui-panel', '.net-loader', '.net-letter',
].map(scope => scope + ' button:enabled').join(', ') + ', .gs-expand:enabled';

function tap(event: MouseEvent) {
  if (!event.isTrusted || !event.detail || reduced.matches || !(event.target instanceof Element)) return;
  const button = event.target.closest(buttons);
  if (!button || button.closest('[inert], [aria-disabled=true]')) return;
  navigator.vibrate(8);
}

if (typeof navigator.vibrate === 'function') {
  document.addEventListener('click', tap, { capture: true, passive: true });
  import.meta.hot?.dispose(() => document.removeEventListener('click', tap, true));
}
