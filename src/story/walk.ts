import { Raycaster, Vector2, Vector3 } from 'three';
import type { Ctx } from '../types';

export function nearbyPhoto(ctx: Ctx) {
  const frames = ctx.interactive.filter(frame => Number.isInteger(frame.userData.memoryIndex));
  const point = new Vector3(), normal = new Vector3(), offset = new Vector3();
  const pick = new Raycaster(), screen = new Vector2();

  function nearest() {
    if (!ctx.player?.active) return;
    let best = 2.25 ** 2;
    let selected;
    for (const frame of frames) {
      if (!frame.visible) continue;
      frame.getWorldPosition(point);
      offset.subVectors(ctx.player.position, point);
      const distance = offset.x ** 2 + offset.z ** 2;
      if (distance > best || point.y < ctx.player.position.y - .5) continue;
      frame.getWorldDirection(normal);
      if (normal.dot(offset.subVectors(ctx.camera.position, point)) <= 0) continue;
      point.project(ctx.camera);
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1) continue;
      pick.setFromCamera(screen.set(point.x, point.y), ctx.camera);
      if (pick.intersectObjects(ctx.interactive, false)[0]?.object !== frame) continue;
      best = distance;
      selected = frame;
    }
    return selected;
  }

  function open() {
    const frame = nearest();
    if (!frame) return;
    const bounds = ctx.canvas.getBoundingClientRect();
    frame.getWorldPosition(point).project(ctx.camera);
    const tap = {
      clientX: bounds.left + (1 + point.x) * bounds.width / 2,
      clientY: bounds.top + (1 - point.y) * bounds.height / 2,
      pointerType: 'mouse', isPrimary: true, button: 0,
    };
    ctx.canvas.dispatchEvent(new PointerEvent('pointerdown', tap));
    ctx.canvas.dispatchEvent(new PointerEvent('pointerup', tap));
  }

  return { nearest, open };
}

export function roomPresence(ctx: Ctx, label: HTMLElement, signal: AbortSignal, onWrong: () => void) {
  const dot = document.querySelector<HTMLElement>('.net-presence .net-dot');
  if (!dot) return;
  let together = false;
  function update() {
    if (dot?.dataset.state === 'wrong') onWrong();
    const connected = dot?.dataset.state === 'connected';
    if (!connected) together = false;
    label.hidden = !connected;
    label.toggleAttribute('data-together', together);
    label.textContent = together ? 'Đang dạo cùng nhau' : 'Đã vào phòng riêng';
  }
  const observer = new MutationObserver(update);
  observer.observe(dot, { attributeFilter: ['data-state'] });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  ctx.bus.addEventListener('net:partner', event => {
    const partner = (event as CustomEvent<{ opacity: number } | null>).detail;
    const present = !!partner && partner.opacity > 0;
    if (present === together) return;
    together = present;
    update();
  }, { signal });
  update();
}
