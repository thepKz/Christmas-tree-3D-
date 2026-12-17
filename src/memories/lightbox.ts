import * as THREE from 'three';
import type { Ctx } from '../types';
import { clean, type Print } from './prints';

function movieSurface(video: HTMLVideoElement, cap: number) {
  const scale = cap / Math.max(video.videoWidth, video.videoHeight);
  if (scale >= 1) return new THREE.VideoTexture(video);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const brush = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  let request = 0;
  function draw() {
    brush.drawImage(video, 0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;
    if (video.requestVideoFrameCallback) request = video.requestVideoFrameCallback(draw);
    else video.ontimeupdate = draw;
  }
  draw();
  texture.addEventListener('dispose', () => {
    if (request) video.cancelVideoFrameCallback(request);
    video.ontimeupdate = null;
  });
  return texture;
}

function project(ctx: Ctx, print: Print, mat: HTMLElement) {
  const bounds = mat.getBoundingClientRect();
  const canvas = ctx.canvas.getBoundingClientRect();
  const center = print.frame.localToWorld(new THREE.Vector3(0, print.size.photoY, 0));
  const edge = print.frame.localToWorld(new THREE.Vector3(0, print.size.photoY + print.size.height / 2, 0));
  center.project(ctx.camera);
  edge.project(ctx.camera);
  if (center.z > 1 || center.z < -1 || !bounds.height) return 'scale(.92)';
  const shiftX = canvas.left + (1 + center.x) * canvas.width / 2 - bounds.left - bounds.width / 2;
  const shiftY = canvas.top + (1 - center.y) * canvas.height / 2 - bounds.top - bounds.height / 2;
  const scale = THREE.MathUtils.clamp(Math.abs(edge.y - center.y) * canvas.height / bounds.height, .035, 1);
  return `translate(${shiftX}px, ${shiftY}px) scale(${scale})`;
}

export function createLightbox(ctx: Ctx, prints: Print[], reducedMotion: MediaQueryList) {
  const items = ctx.config.memories;
  const dialog = document.createElement('dialog');
  dialog.className = 'memories-view';
  dialog.setAttribute('aria-label', 'Kỷ niệm của hai ta');
  dialog.innerHTML = `
    <button type="button" class="memories-close" aria-label="Đóng kỷ niệm" autofocus>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg>
    </button>
    <div class="memories-stage"><div class="memories-mat"></div></div>
    <div class="memories-description" aria-live="polite" aria-atomic="true">
      <p class="memories-caption"></p>
      <div class="memories-details"><span></span><span></span></div>
    </div>
    <nav aria-label="Duyệt kỷ niệm">
      <button type="button" aria-label="Kỷ niệm trước">
        <svg viewBox="0 0 32 24" aria-hidden="true"><path d="M29 12H3l9-8M3 12l9 8"/></svg>
      </button>
      <span class="memories-count"></span>
      <button type="button" aria-label="Kỷ niệm tiếp theo">
        <svg viewBox="0 0 32 24" aria-hidden="true"><path d="M3 12h26l-9-8M29 12l-9 8"/></svg>
      </button>
    </nav>`;
  document.body.append(dialog);
  const mat = dialog.querySelector<HTMLElement>('.memories-mat')!;
  const caption = dialog.querySelector('.memories-caption')!;
  const [date, place] = dialog.querySelectorAll('.memories-details span');
  const count = dialog.querySelector('.memories-count')!;
  const [dismiss, previous, next] = dialog.querySelectorAll('button');
  dialog.querySelector('nav')!.hidden = items.length < 2;
  let current = -1;
  let origin = -1;
  let release = () => {};

  function show(index: number, direction = 0) {
    release();
    current = index;
    const item = items[index];
    const print = prints[index];
    const { photo, poster, aspect } = print;
    const src = `${ctx.base}gift/${item.src}`;
    caption.textContent = clean(item.caption);
    date.textContent = clean(item.date);
    place.textContent = clean(item.place);
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    mat.style.setProperty('--ratio', String(aspect));
    const failed = () => {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Chưa tải được. Thử lại';
      retry.onclick = () => show(index);
      mat.replaceChildren(retry);
    };
    if (item.type === 'image') {
      const image = document.createElement('img');
      image.alt = clean(item.caption);
      image.draggable = false;
      image.onload = () => mat.style.setProperty('--ratio', String(image.naturalWidth / image.naturalHeight));
      image.onerror = failed;
      image.src = src;
      mat.replaceChildren(image);
      release = () => { image.onload = image.onerror = null; };
    } else {
      const video = document.createElement('video');
      video.controls = video.muted = video.defaultMuted = video.playsInline = true;
      video.setAttribute('aria-label', clean(item.caption));
      if (item.poster) video.poster = `${ctx.base}gift/${item.poster}`;
      let texture: THREE.Texture | undefined;
      video.onloadeddata = () => {
        if (texture || !video.videoWidth || !video.videoHeight) return;
        const ratio = video.videoWidth / video.videoHeight;
        mat.style.setProperty('--ratio', String(ratio));
        photo.scale.set(Math.min(1, ratio / aspect), Math.min(1, aspect / ratio), 1);
        texture = movieSurface(video, ctx.quality.tier === 2 ? 2048 : 1024);
        texture.colorSpace = THREE.SRGBColorSpace;
        photo.material.emissiveMap = texture;
        photo.material.needsUpdate = true;
      };
      video.onerror = failed;
      video.src = src;
      mat.replaceChildren(video);
      void video.play().catch(error => {
        if (error.name !== 'NotAllowedError' || !mat.contains(video)) return;
        const play = document.createElement('button');
        play.type = 'button';
        play.textContent = 'Phát video';
        play.onclick = () => {
          play.remove();
          void video.play().catch(() => video.focus());
        };
        video.onplaying = () => play.remove();
        mat.append(play);
      });
      release = () => {
        video.onplaying = video.onloadeddata = video.onerror = null;
        video.pause();
        photo.scale.setScalar(1);
        photo.material.emissiveMap = poster;
        photo.material.needsUpdate = true;
        texture?.dispose();
        video.removeAttribute('src');
        video.load();
      };
    }
    mat.getAnimations().forEach(animation => animation.cancel());
    if (!reducedMotion.matches) {
      const from = direction ? `translateX(${direction * 30}px)` : project(ctx, print, mat);
      mat.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: direction ? 285 : 540, delay: direction ? 0 : 120, fill: 'backwards',
        easing: 'cubic-bezier(.18,.8,.21,1)',
      });
    }
  }

  function close() {
    if (origin < 0) return;
    release();
    release = () => {};
    mat.replaceChildren();
    dialog.close();
    const index = origin;
    origin = current = -1;
    ctx.emit('memory:close', { index });
  }
  function step(direction: number) {
    if (items.length > 1) show((current + direction + items.length) % items.length, direction);
  }
  dismiss.onclick = close;
  previous.onclick = () => step(-1);
  next.onclick = () => step(1);
  dialog.oncancel = event => { event.preventDefault(); close(); };
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (!(event.target instanceof HTMLVideoElement) && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  let swipe: PointerEvent | null = null;
  dialog.onpointerdown = event => {
    const target = event.target as HTMLElement;
    const scrub = target instanceof HTMLVideoElement && event.clientY > target.getBoundingClientRect().bottom - 64;
    swipe = event.pointerType === 'touch' && event.isPrimary && !scrub && !target.closest('button') ? event : null;
  };
  dialog.onpointercancel = () => { swipe = null; };
  dialog.onpointerup = event => {
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const delta = event.clientX - swipe.clientX;
    const vertical = Math.abs(event.clientY - swipe.clientY);
    swipe = null;
    if (Math.abs(delta) > Math.max(44, vertical * 1.5)) step(delta < 0 ? 1 : -1);
  };
  const pauseHidden = () => {
    if (document.hidden) mat.querySelector('video')?.pause();
  };
  document.addEventListener('visibilitychange', pauseHidden);
  return {
    get active() { return origin; },
    open(index: number) {
      if (origin >= 0 || !prints[index]) return;
      origin = index;
      ctx.emit('memory:open', { index, object: prints[index].frame });
      dialog.showModal();
      show(index);
    },
    dispose() {
      close();
      document.removeEventListener('visibilitychange', pauseHidden);
      dialog.remove();
    },
  };
}
