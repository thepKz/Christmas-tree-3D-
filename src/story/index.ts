import { Group } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { createCamera } from './camera';
import { playOpening, warmReveal } from './opening';
import { mountStory, trackRing, writeLetter } from './view';
import { nearbyPhoto, roomPresence } from './walk';
import './story.css';

let loadingView: ReturnType<typeof mountStory> | undefined = mountStory();
const visitKey = 'gift:opened';
const display = (text: string) => text.replace(/[\u00b7\u2014]/g, ' ');

export async function createStory(ctx: Ctx): Promise<SceneModule> {
  const { config, uniforms, quality } = ctx;
  const { root, get, sound, muted } = loadingView ?? mountStory();
  loadingView = undefined;
  const listeners = new AbortController();
  const { signal } = listeners;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = createCamera(ctx, reduced);
  const intro = get('.gs-intro');
  const envelope = get<HTMLButtonElement>('.gs-envelope');
  const start = get<HTMLButtonElement>('.gs-start');
  const direct = get<HTMLButtonElement>('.gs-direct');
  const advance = get<HTMLButtonElement>('.gs-advance');
  const input = get<HTMLInputElement>('.gs-lock input');
  const error = get('#gs-error');
  const explore = get('.gs-explore');
  const walk = get<HTMLButtonElement>('.gs-walk');
  const back = get<HTMLButtonElement>('.gs-back');
  const photo = get<HTMLButtonElement>('.gs-photo');
  const hint = get('.gs-hint');
  const nearby = nearbyPhoto(ctx);
  const read = get('.gs-read');
  const letter = get('.gs-letter');
  const sheet = get('.gs-sheet');
  const skip = get('.gs-skip');
  const wish = get('.gs-wish');
  const finale = get('.gs-finale');
  let opening: ReturnType<typeof playOpening> | undefined;
  let warmPending = true;
  let docking = false;
  let type: ReturnType<typeof writeLetter> | undefined;
  let letterStart = 0;
  let inMemory = false;
  let walking = false;
  let nextCheck = 0;
  let hud: HTMLElement | null = null;
  let stickPointer: number | undefined;

  root.dataset.tier = String(quality.tier);
  const recipient = display(config.herName).normalize('NFC').replace(/\s+/gu, ' ').trim() || 'Em';
  const greeting = `Gửi ${recipient}`;
  const title = `Thư gửi ${recipient}`;
  get('.gs-read span').textContent = title;
  letter.setAttribute('aria-label', title);
  get('.gs-name').textContent = greeting;
  get('.gs-dedication').textContent = greeting;
  envelope.setAttribute('aria-label', `Mở phong bì gửi ${recipient}`);
  envelope.style.setProperty('--name-size', `${Math.min(8.5, 96 / greeting.length)}cqw`);
  const initials = display(config.initials);
  root.querySelectorAll<HTMLElement>('.gs-wax span').forEach(label => {
    label.textContent = initials;
    label.style.fontSize = `${Math.min(4.8, 25 / Math.max(1, initials.length))}cqw`;
  });
  get('.gs-signature span').textContent = display(config.fromName);
  get('.gs-finale h2').textContent = display(config.finale);
  hint.hidden = !config.memories.length;
  if (config.passcode) {
    get('.gs-lock').hidden = false;
    input.inputMode = /^\d+$/.test(config.passcode) ? 'numeric' : 'text';
  }
  const ring = get('.gs-ring');
  if (matchMedia('(pointer: fine) and (hover: hover)').matches) trackRing(ring, signal);

  function enter(phase: BusEvents['story:phase']['phase']) {
    root.dataset.phase = phase;
    intro.inert = phase !== 'intro';
    explore.inert = phase !== 'explore';
    letter.inert = phase !== 'letter';
    finale.inert = phase !== 'finale';
    ctx.emit('story:phase', { phase });
  }

  function ready() {
    hud = document.querySelector('.walk-controls');
    const stick = hud?.querySelector('.walk-stick');
    stick?.addEventListener('gotpointercapture', event => { stickPointer = (event as PointerEvent).pointerId; }, { signal });
    stick?.addEventListener('lostpointercapture', () => { stickPointer = undefined; }, { signal });
    walk.hidden = !hud;
    try { direct.hidden = !hud || localStorage.getItem(visitKey) !== '1'; } catch {}
    roomPresence(ctx, get('.gs-room'), signal);
    intro.setAttribute('aria-busy', 'false');
    envelope.disabled = start.disabled = false;
  }
  if (document.documentElement.dataset.ready === '1') ready();
  else window.addEventListener('scene-ready', ready, { once: true, signal });
  enter('intro');

  function sfx(name: 'seal' | 'paper' | 'page' | 'sparkle' | 'tick') {
    ctx.emit('sound:sfx', { name });
  }
  sound.addEventListener('click', () => {
    ctx.emit('sound:mute', { muted: muted() });
    sfx('tick');
  });
  root.querySelectorAll('.gs-action, .gs-secondary, .gs-close, .gs-back').forEach(button => {
    button.addEventListener('click', () => sfx('tick'));
  });
  input.addEventListener('input', () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  envelope.addEventListener('animationstart', event => {
    if (!opening || event.pseudoElement) return;
    if (event.animationName === 'gs-unfold') sfx('paper');
    if (event.animationName === 'gs-slip') performance.mark('story:rise');
  });
  envelope.addEventListener('animationend', event => {
    if (opening && event.animationName === 'gs-slip') performance.mark('story:card');
  });
  function settleDock(instant: boolean) {
    if (!docking) return;
    docking = false;
    root.toggleAttribute('data-cut', instant);
    performance.mark('story:ready');
  }
  read.addEventListener('animationend', event => {
    if (event.animationName === 'gs-appear') settleDock(false);
  });
  window.addEventListener('pointerdown', () => settleDock(true), { capture: true, signal });
  root.addEventListener('click', event => {
    if (event.target === root || event.target === advance) opening?.finish();
  });
  get<HTMLFormElement>('form').addEventListener('submit', event => {
    event.preventDefault();
    if (start.disabled || intro.inert) return;
    if (config.passcode && input.value !== config.passcode) {
      error.textContent = input.value ? 'Chưa đúng rồi, thử lại nhé.' : 'Nhập mật mã để mở quà nhé.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
      return;
    }
    input.value = '';
    input.blur();
    if (muted()) ctx.emit('sound:mute', { muted: true });
    const straight = event.submitter === direct && !direct.hidden;
    const release = uniforms.uTime.value;
    performance.mark(straight ? 'story:direct' : 'story:seal');
    root.setAttribute('data-opening', '');
    enter('reveal');
    opening = playOpening(release, {
      launch() {
        performance.mark('story:fly');
        root.removeAttribute('data-opening');
      },
      fly: camera.reveal(),
      dock(instant) {
        opening = undefined;
        advance.hidden = true;
        root.removeAttribute('data-opening');
        docking = true;
        performance.mark('story:dock');
        enter('explore');
        if (instant) settleDock(true);
        try { localStorage.setItem(visitKey, '1'); } catch {}
        if (straight) setWalk(true);
        if (!walking) (walk.hidden ? read : walk).focus({ preventScroll: true });
      },
    });
    if (!straight) sfx('seal');
    if (straight || reduced.matches) opening.finish();
    else {
      advance.hidden = false;
      advance.focus({ preventScroll: true });
    }
  });

  function on<EventName extends keyof BusEvents>(name: EventName, handler: (detail: BusEvents[EventName]) => void) {
    ctx.bus.addEventListener(name, event => handler((event as CustomEvent<BusEvents[EventName]>).detail), { signal });
  }
  const lightbox = document.querySelector('dialog.memories-view');
  const held = new Set<string>();
  window.addEventListener('keyup', event => held.delete(event.code), { signal });
  window.addEventListener('blur', () => held.clear(), { signal });
  function suspendWalk() {
    if (!walking || !hud) return;
    const stick = hud.querySelector('.walk-stick');
    if (stickPointer !== undefined && stick?.hasPointerCapture(stickPointer)) stick.releasePointerCapture(stickPointer);
    hud.hidden = true;
    for (const code of held) window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    held.clear();
    photo.hidden = true;
  }
  function resumeWalk() {
    if (hud) hud.hidden = false;
    nextCheck = 0;
    explore.focus({ preventScroll: true });
  }
  function setWalk(active: boolean) {
    if (active === walking || (active && (!hud?.isConnected || explore.inert))) return;
    camera.pause();
    held.clear();
    ctx.emit('mode:change', { mode: active ? 'walk' : 'story' });
    walking = !!ctx.player?.active;
    root.toggleAttribute('data-walk', walking);
    hint.hidden = true;
    walk.hidden = walking || !hud?.isConnected || active;
    back.hidden = !walking;
    photo.hidden = true;
    if (walking) resumeWalk();
    else if (!explore.inert) {
      camera.orbit();
      (walk.hidden ? read : walk).focus({ preventScroll: true });
    }
  }
  walk.addEventListener('click', () => setWalk(true));
  back.addEventListener('click', () => setWalk(false));
  photo.addEventListener('click', () => {
    if (!walking || explore.inert || !hud) return;
    hud.hidden = true;
    try { nearby.open(); }
    finally { if (!inMemory) hud.hidden = false; }
  });
  function leaveLightbox() {
    if (sound.parentElement !== root) root.prepend(sound, ring);
  }
  on('memory:open', ({ object }) => {
    if (root.dataset.phase !== 'explore') return;
    inMemory = true;
    explore.inert = true;
    hint.hidden = true;
    if (lightbox && !lightbox.contains(sound)) {
      lightbox.append(sound, ring);
    }
    if (walking) suspendWalk();
    else camera.focusFrame(object);
  });
  on('memory:close', () => {
    if (!inMemory) return;
    inMemory = false;
    leaveLightbox();
    if (walking) {
      explore.inert = false;
      resumeWalk();
    } else camera.returnFromFrame(() => { explore.inert = false; });
  });

  function showText(elapsed: number) {
    if (!type?.(elapsed)) return;
    type = undefined;
    get('.gs-signature').hidden = false;
    wish.hidden = false;
    if (document.activeElement === skip) wish.focus({ preventScroll: true });
    skip.hidden = true;
  }
  read.addEventListener('click', () => {
    if (explore.inert) return;
    camera.pause();
    suspendWalk();
    hint.hidden = true;
    get('.gs-signature').hidden = wish.hidden = true;
    skip.hidden = false;
    type = writeLetter(get('.gs-copy'), config.letter.map(display), () => sfx('page'));
    letterStart = uniforms.uTime.value + 0.45;
    enter('letter');
    sfx('paper');
    sheet.scrollTop = 0;
    sheet.focus({ preventScroll: true });
    showText(reduced.matches ? Infinity : 0);
  });
  skip.addEventListener('click', () => showText(Infinity));
  function closeLetter() {
    type = undefined;
    enter('explore');
    if (walking) resumeWalk();
    else {
      camera.orbit();
      read.focus({ preventScroll: true });
    }
  }
  get('.gs-close').addEventListener('click', closeLetter);
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || inMemory) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select, [contenteditable], dialog, [role="textbox"]')) return;
    if (opening && !event.repeat && (event.key === 'Escape' || event.code === 'KeyE')) {
      event.preventDefault();
      opening.finish();
      return;
    }
    settleDock(true);
    if (walking && !explore.inert) {
      if (/^(Key[WASDQE]|Arrow)/.test(event.code)) held.add(event.code);
      if ((event.key === 'Escape' || event.key === 'Enter' || event.code === 'KeyE') &&
          document.querySelector('.qs:not([hidden]) :is(.qs-sheet, .qs-wheel, .qs-frame):not([hidden])')) return;
    }
    if (event.key === 'Escape' && !event.repeat) {
      if (!letter.inert) closeLetter();
      else if (walking && !explore.inert) back.click();
      else return;
    } else if (event.code === 'KeyE' || event.key === 'Enter') {
      if (event.key === 'Enter' && target?.closest('button, a')) return;
      if (!intro.inert && !event.repeat) start.click();
      else if (!letter.inert && !event.repeat) (wish.hidden ? skip : wish).click();
      else if (!explore.inert && !walking && !walk.hidden && !event.repeat) walk.click();
      else if (!explore.inert && walking && nearby.nearest()) {
        if (!event.repeat) photo.click();
      } else return;
    } else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true, signal });
  wish.addEventListener('click', () => {
    if (letter.inert || wish.hidden) return;
    setWalk(false);
    enter('finale');
    ctx.emit('finale:heart', { name: config.herName });
    camera.finale();
    sfx('sparkle');
    get('.gs-finale h2').focus({ preventScroll: true });
  });
  get('.gs-replay').addEventListener('click', () => {
    camera.pause();
    uniforms.uReveal.value = 0;
    root.removeAttribute('data-cut');
    direct.hidden = !hud?.isConnected;
    hint.hidden = !config.memories.length;
    enter('intro');
    start.focus({ preventScroll: true });
  });

  return {
    name: 'story', object: new Group(),
    update(dt) {
      if (warmPending) {
        warmPending = false;
        void warmReveal(ctx).catch(() => performance.mark('story:warm-missed'));
      }
      if (opening) {
        if (reduced.matches) opening.finish();
        else opening.update(uniforms.uTime.value);
      }
      if (!walking) camera.update(dt);
      else if (!explore.inert && uniforms.uTime.value >= nextCheck) {
        nextCheck = uniforms.uTime.value + .1;
        const available = !!nearby.nearest();
        if (photo.hidden === available) photo.hidden = !available;
      }
      if (type) showText(reduced.matches ? Infinity : uniforms.uTime.value - letterStart);
    },
    dispose() {
      if (walking) ctx.emit('mode:change', { mode: 'story' });
      listeners.abort();
      opening?.cancel();
      leaveLightbox();
      camera.dispose();
      opening = type = undefined;
      root.remove();
    },
  };
}
