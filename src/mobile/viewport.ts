const editable = 'input, textarea, [contenteditable="true"]';
const surface = '#scene, .walk-zone, .walk-act, [data-game-control]';
const gameplay = `${surface}, button, [role="button"]`;

export function trackContacts(signal: AbortSignal) {
  const touches = new Map<number, Element>();
  const options = { signal, passive: true, capture: true };
  function reset() {
    for (const [pointerId, target] of touches) {
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
      target.dispatchEvent(new PointerEvent('pointercancel', { pointerId, pointerType: 'touch', bubbles: true }));
    }
    touches.clear();
  }
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !(event.target instanceof Element)) return;
    const target = event.target.closest(surface);
    if (target) touches.set(event.pointerId, target);
    else if (event.target.closest('button, .qs, dialog')) reset();
  }, options);
  const end = (event: PointerEvent) => touches.delete(event.pointerId);
  document.addEventListener('pointerup', end, options);
  document.addEventListener('pointercancel', end, options);
  document.addEventListener('lostpointercapture', end, options);
  document.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.matches(editable)) reset();
  }, options);
  for (const event of ['visibilitychange', 'fullscreenchange', 'webkitfullscreenchange']) {
    document.addEventListener(event, reset, options);
  }
  window.addEventListener('blur', reset, options);
  window.addEventListener('pagehide', reset, options);
  matchMedia('(orientation: portrait)').addEventListener('change', reset, { signal });
  signal.addEventListener('abort', reset, { once: true });
  return reset;
}

export function trackViewport(signal: AbortSignal, onChange: () => void) {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  let frame = 0;
  function measure() {
    frame = 0;
    const height = viewport?.height ?? innerHeight;
    const top = viewport?.offsetTop ?? 0;
    const left = viewport?.offsetLeft ?? 0;
    const width = viewport?.width ?? innerWidth;
    const inset = Math.max(0, innerHeight - top - height);
    root.style.setProperty('--vv-left', `${left}px`);
    root.style.setProperty('--vv-width', `${width}px`);
    root.style.setProperty('--vv-right', `${Math.max(0, innerWidth - left - width)}px`);
    root.style.setProperty('--vv-height', `${height}px`);
    root.style.setProperty('--vv-top', `${top}px`);
    root.style.setProperty('--keyboard-inset', `${inset}px`);
    const editing = !!document.activeElement?.matches(editable);
    root.toggleAttribute('data-keyboard', editing && innerHeight - height > 70);
    onChange();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  root.setAttribute('data-mobile', '');
  measure();
  for (const event of ['resize', 'pageshow', 'focusin', 'focusout']) window.addEventListener(event, schedule, { signal });
  screen.orientation?.addEventListener('change', schedule, { signal });
  viewport?.addEventListener('resize', schedule, { signal });
  viewport?.addEventListener('scroll', schedule, { signal });

  function blockGameGesture(event: Event) {
    if (event.cancelable && event.target instanceof Element && event.target.closest(gameplay) &&
      !event.target.closest(editable)) event.preventDefault();
  }
  for (const event of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick']) {
    document.addEventListener(event, blockGameGesture, { passive: false, signal });
  }
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    for (const property of ['--vv-height', '--vv-top', '--vv-left', '--vv-width', '--vv-right', '--keyboard-inset']) {
      root.style.removeProperty(property);
    }
    root.removeAttribute('data-mobile');
    root.removeAttribute('data-keyboard');
  }, { once: true });
}
