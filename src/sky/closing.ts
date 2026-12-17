import { MathUtils, Vector3 } from 'three';
import { departure } from './finale';
import type { Ctx } from '../types';
import './closing.css';

const { smoothstep } = MathUtils;

export function inscription(value: string | undefined) {
  return value?.normalize('NFC').replace(/[\s\u00b7\u2014]+/gu, ' ').trim() || '';
}

function handwriting(ctx: Ctx, dialog: HTMLDialogElement, moon: Vector3, radius: { value: number }) {
  const ink = dialog.querySelector<HTMLElement>('.noel-ink')!;
  const spark = dialog.querySelector<HTMLElement>('.noel-spark')!;
  const thread = dialog.querySelector<SVGPathElement>('.noel-thread path')!;
  const range = document.createRange();
  const right = new Vector3(), up = new Vector3(), point = new Vector3();
  const vertical = new Vector3(0, 1, 0);
  let rows: DOMRect[] = [];
  let box: DOMRect;
  const observe = new ResizeObserver(() => { rows = []; });
  observe.observe(ink);
  function measure() {
    range.selectNodeContents(ink);
    rows = Array.from(range.getClientRects());
    box = ink.getBoundingClientRect();
  }
  function write(time: number, reduced: boolean) {
    const visible = time >= 34 && time < 42.6;
    ink.style.opacity = visible ? String(1 - smoothstep(time, 41, 42.6)) : '0';
    const progress = reduced ? 1 : MathUtils.clamp((time - 35.5) / 4.6, 0, 1);
    const tracing = visible && progress < 1;
    spark.hidden = !tracing;
    thread.style.opacity = tracing ? String(smoothstep(time, 34, 34.4) - smoothstep(time, 35.5, 36.55)) : '0';
    if (!tracing) {
      ink.style.clipPath = 'none';
      return;
    }
    if (!rows.length) measure();
    const index = Math.floor(progress * rows.length);
    const row = rows[index];
    if (!row) return;
    const offset = row.left - box.left + row.width * (progress * rows.length - index);
    const top = index ? (row.top + rows[index - 1].bottom) * .5 - box.top : -8;
    const bottom = index + 1 < rows.length ? (rows[index + 1].top + row.bottom) * .5 - box.top : box.height + 8;
    ink.style.clipPath = 'polygon(-10% -8px,110% -8px,110% ' + top + 'px,' + offset + 'px ' + top +
      'px,' + offset + 'px ' + bottom + 'px,-10% ' + bottom + 'px)';
    const pen = box.left + offset;
    const baseline = row.top + row.height * .61 + Math.sin(time * 19) * row.height * .09;
    const age = time - departure;
    const across = age - 3.8;
    right.crossVectors(moon, vertical).normalize();
    up.crossVectors(right, moon);
    point.copy(moon).addScaledVector(right, radius.value * (across - 1.13))
      .addScaledVector(up, radius.value * (.24 - .082 * across * across)).add(ctx.camera.position).project(ctx.camera);
    const origin = (1 + point.x) * innerWidth / 2, height = (1 - point.y) * innerHeight / 2;
    const reach = smoothstep(time, 34, 35.5);
    const sweep = reach * innerHeight * .18;
    const east = MathUtils.lerp(origin, pen, reach);
    const south = MathUtils.lerp(height, baseline, reach);
    thread.setAttribute('d', 'M' + origin + ' ' + height + ' C' + (origin - sweep) + ' ' + height + ' ' +
      (east - sweep) + ' ' + south + ' ' + east + ' ' + south);
    spark.style.transform = 'translate(' + east + 'px,' + south + 'px)';
  }
  return { write, dispose: () => observe.disconnect() };
}

export function closingCard(ctx: Ctx, moon: Vector3, radius: { value: number },
  actions: { skip(): void; replay(): void; stay(): void }) {
  const name = inscription(ctx.config.herName) || 'Em';
  const dialog = document.createElement('dialog');
  dialog.className = 'noel-film';
  dialog.lang = 'vi';
  dialog.setAttribute('aria-label', 'Điều ước cuối đêm');
  dialog.innerHTML = `
    <svg class="noel-thread" aria-hidden="true"><path fill="none" stroke="#ffe2a0" stroke-width="1.6"/></svg>
    <p class="noel-ink"></p><i class="noel-spark" hidden></i>
    <div class="noel-cut"></div>
    <button class="noel-skip" hidden>Bỏ qua</button>
    <section class="noel-card" inert>
      <div>
        <h2 tabindex="-1">Giáng sinh an lành, <span></span></h2>
        <nav><button class="noel-replay">Xem lại</button><button class="noel-stay">Ở lại làng</button></nav>
      </div>
    </section>`;
  const card = dialog.querySelector('section')!;
  const title = card.querySelector('h2')!;
  title.querySelector('span')!.textContent = name;
  const ink = dialog.querySelector<HTMLElement>('.noel-ink')!;
  ink.textContent = inscription(ctx.config.finale) || title.textContent;
  ink.style.setProperty('--letters', String(Math.max(14, ink.textContent!.length)));
  const skip = dialog.querySelector<HTMLButtonElement>('.noel-skip')!;
  const veil = dialog.querySelector<HTMLElement>('.noel-cut')!;
  const sound = document.querySelector<HTMLButtonElement>('.gift-story .gs-sound');
  const soundParent = sound?.parentElement;
  if (sound) dialog.append(sound);
  const pen = handwriting(ctx, dialog, moon, radius);
  card.style.backgroundImage = 'url("' + ctx.base + 'textures/sky/noel.webp")';
  skip.onclick = actions.skip;
  dialog.querySelector<HTMLButtonElement>('.noel-replay')!.onclick = actions.replay;
  dialog.querySelector<HTMLButtonElement>('.noel-stay')!.onclick = actions.stay;
  dialog.oncancel = event => {
    event.preventDefault();
    if (card.inert) actions.skip();
    else actions.stay();
  };
  document.body.append(dialog);
  dialog.showModal();
  function reset() {
    card.inert = true;
    skip.hidden = true;
    veil.style.opacity = card.style.opacity = '0';
    pen.write(0, false);
    dialog.focus({ preventScroll: true });
  }
  function show() {
    skip.hidden = true;
    card.style.opacity = '1';
    card.inert = false;
    title.focus({ preventScroll: true });
  }
  function update(time: number, skippable: boolean, dip: number, fade: number, reduced: boolean) {
    skip.hidden = !skippable;
    veil.style.opacity = String(dip);
    card.style.opacity = String(fade);
    pen.write(time, reduced);
  }
  return { reset, show, update, dispose() {
    pen.dispose();
    if (sound && soundParent) soundParent.prepend(sound);
    dialog.close();
    dialog.remove();
  } };
}
