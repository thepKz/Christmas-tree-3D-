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

function projectedRect(ctx: Ctx, { frame, size }: Print) {
  const canvas = ctx.canvas.getBoundingClientRect();
  const point = new THREE.Vector3();
  const rect = new THREE.Box2();
  ctx.camera.updateWorldMatrix(true, false);
  frame.updateWorldMatrix(true, false);
  for (const horizontal of [-.5, .5]) for (const vertical of [-.5, .5]) {
    point.set(size.outerWidth * horizontal, size.outerHeight * vertical, 0)
      .applyMatrix4(frame.matrixWorld).project(ctx.camera);
    if (!Number.isFinite(point.z) || Math.abs(point.z) > 1) return;
    rect.expandByPoint(new THREE.Vector2(
      canvas.left + (1 + point.x) * canvas.width / 2,
      canvas.top + (1 - point.y) * canvas.height / 2,
    ));
  }
  if (rect.max.x < canvas.left || rect.min.x > canvas.right || rect.max.y < canvas.top || rect.min.y > canvas.bottom) return;
  const { x: left, y: top } = rect.min;
  const { x: width, y: height } = rect.getSize(new THREE.Vector2());
  return { left, top, width, height };
}

type SourceRect = ReturnType<typeof projectedRect>;

function develop(mat: HTMLElement, first: SourceRect, duration: number, blur: number) {
  const last = mat.getBoundingClientRect();
  let from = 'scale(.94)';
  if (first?.width && first.height && last.width && last.height) {
    const offsetX = first.left - last.left + (first.width - last.width) / 2;
    const offsetY = first.top - last.top + (first.height - last.height) / 2;
    from = `translate(${offsetX}px, ${offsetY}px) scale(${first.width / last.width}, ${first.height / last.height})`;
  }
  mat.animate([
    { transform: from, opacity: .88, filter: `blur(${blur}px) brightness(1.24)` },
    { transform: 'none', opacity: 1, filter: 'none' },
  ], { duration, easing: 'cubic-bezier(.19,.78,.18,1)' });
}

export function createLightbox(ctx: Ctx, prints: Print[], reducedMotion: MediaQueryList) {
  const items = ctx.config.memories;
  const dialog = document.createElement('dialog');
  dialog.className = 'memories-view';
  dialog.dataset.tier = String(ctx.quality.tier);
  dialog.setAttribute('aria-label', 'Kỷ niệm của hai ta');
  dialog.innerHTML = `
    <button type="button" class="memories-close" aria-label="Trở về cây thông" autofocus>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg>
    </button>
    <div class="memories-motes" aria-hidden="true"></div>
    <div class="memories-stage"><div class="memories-mat"></div></div>
    <div class="memories-description" aria-live="polite" aria-atomic="true">
      <p class="memories-caption"></p>
      <div class="memories-details"><span></span><span></span></div>
    </div>
    <nav aria-label="Xem các kỷ niệm">
      <button type="button" aria-label="Kỷ niệm trước">
        <svg viewBox="0 0 32 24" aria-hidden="true"><path d="M29 12H3l9-8M3 12l9 8"/></svg>
      </button>
      <span class="memories-count"></span>
      <button type="button" aria-label="Kỷ niệm tiếp theo">
        <svg viewBox="0 0 32 24" aria-hidden="true"><path d="M3 12h26l-9-8M29 12l-9 8"/></svg>
      </button>
    </nav>`;
  document.body.append(dialog);
  const motes = dialog.querySelector('.memories-motes')!;
  for (let index = 0; index < 4 + 4 * ctx.quality.tier; index++) {
    const mote = document.createElement('i');
    mote.style.left = (4 + index * 37 % 92) + '%';
    mote.style.top = (10 + index * 29 % 85) + '%';
    mote.style.animationDelay = (-1.7 * index) + 's';
    motes.append(mote);
  }
  const mat = dialog.querySelector<HTMLElement>('.memories-mat')!;
  const caption = dialog.querySelector('.memories-caption')!;
  const [date, place] = dialog.querySelectorAll('.memories-details span');
  const count = dialog.querySelector('.memories-count')!;
  const [dismiss, previous, next] = dialog.querySelectorAll('button');
  dialog.querySelector('nav')!.hidden = items.length < 2;
  let current = -1;
  let origin = -1;
  let release = () => {};

  function stopMotion() {
    mat.getAnimations().forEach(animation => animation.cancel());
  }
  function show(index: number, direction = 0, first?: SourceRect, speed = 0) {
    resetDrag();
    stopMotion();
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
    dialog.style.setProperty('--ratio', String(aspect));
    function fit(ratio: number) {
      if (!ratio || ratio === aspect) return;
      const before = mat.getBoundingClientRect();
      stopMotion();
      dialog.style.setProperty('--ratio', String(ratio));
      if (!reducedMotion.matches && !swipe?.dragging) develop(mat, before, 320, 0);
    }
    const failed = () => {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Chưa tải được. Thử lại nhé';
      retry.onclick = () => show(index);
      mat.replaceChildren(retry);
    };
    if (item.type === 'image') {
      const image = document.createElement('img');
      image.alt = clean(item.caption);
      image.draggable = false;
      image.onload = () => fit(image.naturalWidth / image.naturalHeight);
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
        fit(ratio);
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
    if (reducedMotion.matches) return;
    if (!direction) develop(mat, first, 630, [0, 1.5, 2.5][ctx.quality.tier]);
    else {
      const distance = direction * Math.min(180, dialog.clientWidth * .32);
      const duration = Math.max(190, 350 - 86 * speed);
      mat.animate([
        { transform: `translateX(${distance}px)`, opacity: .23 },
        { transform: 'none', opacity: 1 },
      ], { duration, easing: 'cubic-bezier(.16,.83,.24,1)' });
      caption.animate([{ opacity: .2 }, { opacity: 1 }], { duration });
    }
  }

  function close() {
    if (origin < 0) return;
    resetDrag();
    stopMotion();
    release();
    release = () => {};
    mat.replaceChildren();
    dialog.close();
    const index = origin;
    origin = current = -1;
    ctx.emit('memory:close', { index });
  }
  function step(direction: number, speed = 0) {
    if (items.length < 2 || current < 0) return;
    show((current + direction + items.length) % items.length, direction, undefined, speed);
    ctx.emit('sound:sfx', { name: 'tick' });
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
  let swipe: { start: PointerEvent; last: PointerEvent; velocity: number; dragging: boolean } | null = null;
  function resetDrag(snap = false) {
    const from = mat.style.transform;
    swipe = null;
    mat.style.transform = '';
    if (from && snap && !reducedMotion.matches) {
      mat.animate([{ transform: from }, { transform: 'none' }], { duration: 285, easing: 'cubic-bezier(.15,.85,.28,1)' });
    }
  }
  dialog.onpointerdown = event => {
    if (swipe) resetDrag(true);
    const target = event.target as HTMLElement;
    const scrub = target instanceof HTMLVideoElement && event.clientY > target.getBoundingClientRect().bottom - 64;
    if (items.length < 2 || event.pointerType !== 'touch' || !event.isPrimary || scrub || target.closest('button')) return;
    swipe = { start: event, last: event, velocity: 0, dragging: false };
  };
  dialog.onpointermove = event => {
    if (!swipe || event.pointerId !== swipe.start.pointerId) return;
    const delta = event.clientX - swipe.start.clientX;
    const vertical = Math.abs(event.clientY - swipe.start.clientY);
    if (!swipe.dragging) {
      if (Math.max(Math.abs(delta), vertical) < 7) return;
      if (Math.abs(delta) < vertical * 1.35) return resetDrag();
      swipe.dragging = true;
      stopMotion();
    }
    const elapsed = event.timeStamp - swipe.last.timeStamp;
    if (elapsed > 0) swipe.velocity = .38 * swipe.velocity + .62 * (event.clientX - swipe.last.clientX) / elapsed;
    swipe.last = event;
    if (!reducedMotion.matches) {
      const distance = delta / (1 + Math.abs(delta) / 420);
      mat.style.transform = `translateX(${distance}px) rotate(${distance * .012}deg)`;
    }
  };
  dialog.onpointercancel = () => resetDrag(true);
  dialog.onpointerup = event => {
    if (!swipe || event.pointerId !== swipe.start.pointerId) return;
    const delta = event.clientX - swipe.start.clientX;
    const vertical = Math.abs(event.clientY - swipe.start.clientY);
    const speed = event.timeStamp - swipe.last.timeStamp > 90 ? 0 : swipe.velocity;
    const threshold = THREE.MathUtils.clamp(dialog.clientWidth * .16, 44, 96);
    const flick = Math.abs(delta) >= 18 && Math.sign(delta) * speed > .46;
    if (Math.abs(delta) > vertical * 1.35 && (Math.abs(delta) >= threshold || flick)) {
      step(delta < 0 ? 1 : -1, Math.abs(speed));
    } else resetDrag(true);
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
      const first = reducedMotion.matches ? undefined : projectedRect(ctx, prints[index]);
      const object = prints[index].frame;
      ctx.emit('tree:touch', { point: object.getWorldPosition(new THREE.Vector3()), strength: 1 });
      ctx.emit('memory:open', { index, object });
      ctx.emit('sound:sfx', { name: 'paper' });
      dialog.showModal();
      show(index, 0, first);
    },
    dispose() {
      close();
      document.removeEventListener('visibilitychange', pauseHidden);
      dialog.remove();
    },
  };
}
