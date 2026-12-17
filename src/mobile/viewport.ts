const editable = 'input, textarea, [contenteditable="true"]';
const gameplay = '#scene, button, [role="button"], [data-game-control]';

export function trackViewport(signal: AbortSignal, onChange: () => void) {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  let frame = 0;
  function measure() {
    frame = 0;
    const height = viewport?.height ?? innerHeight;
    const top = viewport?.offsetTop ?? 0;
    const inset = Math.max(0, innerHeight - top - height);
    root.style.setProperty('--vv-height', `${height}px`);
    root.style.setProperty('--vv-top', `${top}px`);
    root.style.setProperty('--keyboard-inset', `${inset}px`);
    root.toggleAttribute('data-keyboard', !!document.activeElement?.matches(editable) && innerHeight - height > 70);
    onChange();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  root.setAttribute('data-mobile', '');
  measure();
  for (const event of ['resize', 'pageshow', 'focusin', 'focusout']) window.addEventListener(event, schedule, { signal });
  viewport?.addEventListener('resize', schedule, { signal });
  viewport?.addEventListener('scroll', schedule, { signal });

  function blockGameGesture(event: Event) {
    if (event.cancelable && event.target instanceof Element && event.target.closest(gameplay) &&
      !event.target.closest(editable)) event.preventDefault();
  }
  for (const event of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick']) {
    document.addEventListener(event, blockGameGesture, { passive: false, signal });
  }
  document.addEventListener('touchstart', event => {
    if (!(event.target instanceof Element) || !event.target.closest('#scene, [data-game-control]')) return;
    const touch = event.changedTouches[0];
    if (touch && (touch.clientX <= 18 || innerWidth - touch.clientX <= 18)) blockGameGesture(event);
  }, { passive: false, signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    for (const property of ['--vv-height', '--vv-top', '--keyboard-inset']) root.style.removeProperty(property);
    root.removeAttribute('data-mobile');
    root.removeAttribute('data-keyboard');
  }, { once: true });
}
