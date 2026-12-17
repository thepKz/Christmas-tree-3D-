import { Group } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { createCamera } from './camera';
import { mountStory, trackRing, writeLetter } from './view';
import './story.css';

let loadingView: ReturnType<typeof mountStory> | undefined = mountStory();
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
  const input = get<HTMLInputElement>('.gs-lock input');
  const error = get('#gs-error');
  const explore = get('.gs-explore');
  const read = get('.gs-read');
  const letter = get('.gs-letter');
  const sheet = get('.gs-sheet');
  const skip = get('.gs-skip');
  const wish = get('.gs-wish');
  const finale = get('.gs-finale');
  let opening: (() => void) | undefined;
  let type: ReturnType<typeof writeLetter> | undefined;
  let letterStart = 0;
  let inMemory = false;

  root.dataset.tier = String(quality.tier);
  const greeting = `Gửi ${display(config.herName)}`;
  get('.gs-name').textContent = greeting;
  get('.gs-dedication').textContent = greeting;
  envelope.setAttribute('aria-label', `Mở phong bì gửi ${display(config.herName)}`);
  envelope.style.setProperty('--name-size', `${Math.min(8.5, 96 / greeting.length)}cqw`);
  const initials = display(config.initials);
  root.querySelectorAll<HTMLElement>('.gs-wax span').forEach(label => {
    label.textContent = initials;
    label.style.fontSize = `${Math.min(4.8, 25 / Math.max(1, initials.length))}cqw`;
  });
  get('.gs-signature span').textContent = display(config.fromName);
  get('.gs-finale h2').textContent = display(config.finale);
  get('.gs-hint').hidden = !config.memories.length;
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
  root.querySelectorAll('.gs-action, .gs-secondary, .gs-close').forEach(button => {
    button.addEventListener('click', () => sfx('tick'));
  });
  input.addEventListener('input', () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  get('form').addEventListener('submit', event => {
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
    root.dataset.opening = 'true';
    enter('reveal');
    sfx('seal');
    const release = uniforms.uTime.value;
    let unfolded = false;
    opening = () => {
      const elapsed = reduced.matches ? Infinity : uniforms.uTime.value - release;
      if (!unfolded && elapsed >= 0.22) {
        unfolded = true;
        sfx('paper');
      }
      if (elapsed < 1.65) return;
      opening = undefined;
      delete root.dataset.opening;
      camera.reveal(() => {
        enter('explore');
        read.focus({ preventScroll: true });
      });
    };
    opening();
  });

  function on<EventName extends keyof BusEvents>(name: EventName, handler: (detail: BusEvents[EventName]) => void) {
    ctx.bus.addEventListener(name, event => handler((event as CustomEvent<BusEvents[EventName]>).detail), { signal });
  }
  const lightbox = document.querySelector('dialog.memories-view');
  function leaveLightbox() {
    if (sound.parentElement !== root) root.prepend(sound, ring);
  }
  on('memory:open', ({ object }) => {
    if (root.dataset.phase !== 'explore') return;
    inMemory = true;
    explore.inert = true;
    get('.gs-hint').hidden = true;
    if (lightbox && !lightbox.contains(sound)) {
      lightbox.append(sound, ring);
    }
    camera.focusFrame(object);
  });
  on('memory:close', () => {
    if (!inMemory) return;
    inMemory = false;
    leaveLightbox();
    camera.returnFromFrame(() => { explore.inert = false; });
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
    get('.gs-hint').hidden = true;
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
    camera.orbit();
    enter('explore');
    read.focus({ preventScroll: true });
  }
  get('.gs-close').addEventListener('click', closeLetter);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !letter.inert) closeLetter();
  }, { signal });
  wish.addEventListener('click', () => {
    if (letter.inert || wish.hidden) return;
    enter('finale');
    ctx.emit('finale:heart', { name: config.herName });
    camera.finale();
    sfx('sparkle');
    get('.gs-finale h2').focus({ preventScroll: true });
  });
  get('.gs-replay').addEventListener('click', () => {
    camera.pause();
    uniforms.uReveal.value = 0;
    get('.gs-hint').hidden = !config.memories.length;
    enter('intro');
    start.focus({ preventScroll: true });
  });

  return {
    name: 'story', object: new Group(),
    update(dt) {
      opening?.();
      camera.update(dt);
      if (type) showText(reduced.matches ? Infinity : uniforms.uTime.value - letterStart);
    },
    dispose() {
      listeners.abort();
      leaveLightbox();
      camera.dispose();
      opening = type = undefined;
      root.remove();
    },
  };
}
