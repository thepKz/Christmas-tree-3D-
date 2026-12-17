export function withinTap(start: PointerEvent, event: PointerEvent) {
  return start.pointerId === event.pointerId && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 8;
}

const overlays = [
  'html[data-winter-open]', 'html[data-keyboard]', 'dialog[open]',
  '.walk-controls:is([hidden],[inert])', '.village-curtain:not([hidden])',
  '.qs-together[aria-expanded=true]', '.qs:is(.qs-lock,.qs-dialog,.qs-photo):not([hidden])',
].join(',');

export function printInput(canvas: HTMLCanvasElement, enabled: () => boolean, pick: (event: PointerEvent) => number,
  open: (index: number) => void, cancelCanvas: () => void) {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };
  let pending: { start: PointerEvent; zone: HTMLElement; index: number } | undefined;
  function cancel() {
    pending = undefined;
    cancelCanvas();
  }

  document.addEventListener('pointerdown', event => {
    if (!event.bubbles || !enabled()) return;
    cancel();
    const zone = event.target instanceof Element ? event.target.closest<HTMLElement>('.walk-zone') : null;
    if (!zone && event.target !== canvas) return;
    if (document.querySelector(overlays)) return event.stopPropagation();
    if (!zone || !event.isPrimary || event.button !== 0 || event.defaultPrevented) return;
    const index = pick(event);
    if (index < 0) return;
    pending = { start: event, zone, index };
    event.stopPropagation();
  }, options);
  document.addEventListener('pointermove', event => {
    if (!pending || event.pointerId !== pending.start.pointerId || withinTap(pending.start, event)) return;
    const { start, zone } = pending;
    cancel();
    if (document.querySelector(overlays)) return;
    const { pointerId, pointerType, clientX, clientY, buttons } = start;
    zone.dispatchEvent(new PointerEvent('pointerdown', { pointerId, pointerType, clientX, clientY, buttons,
      isPrimary: true, cancelable: true }));
  }, options);
  document.addEventListener('pointerup', event => {
    if (!event.bubbles || !enabled()) return;
    if (event.target === canvas && document.querySelector(overlays)) return cancel();
    if (!pending) return;
    const { start, index } = pending;
    cancel();
    if (withinTap(start, event) && !document.querySelector(overlays) && pick(event) === index) open(index);
  }, options);
  document.addEventListener('pointercancel', cancel, options);
  document.addEventListener('lostpointercapture', cancel, options);
  document.addEventListener('visibilitychange', cancel, options);
  window.addEventListener('blur', cancel, options);
  return { cancel, dispose: () => controller.abort() };
}
