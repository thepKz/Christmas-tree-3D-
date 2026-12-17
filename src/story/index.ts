import { Group } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { createScore } from './audio';
import { createCamera } from './camera';
import { mountStory, trackRing, writeLetter } from './view';
import './story.css';

let loadingView: ReturnType<typeof mountStory> | undefined = mountStory();
const display = (text: string) => text.replace(/[\u00b7\u2014]/g, ' ');

export async function createStory(ctx: Ctx): Promise<SceneModule> {
  const { config, uniforms, quality } = ctx;
  const { root, get, sound, muted, setMuted } = loadingView ?? mountStory();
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
  let score: ReturnType<typeof createScore> | undefined;
  let type: ReturnType<typeof writeLetter> | undefined;
  let letterStart = 0;
  let inMemory = false;

  root.dataset.tier = String(quality.tier);
  const greeting = `Gửi ${display(config.herName)}`;
  get('.gs-name').textContent = greeting;
  envelope.setAttribute('aria-label', `Mở phong bì gửi ${display(config.herName)}`);
  get('.gs-name').style.fontSize = `${Math.min(8.5, 96 / greeting.length)}cqw`;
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

  function blocked() {
    setMuted(true);
    score?.mute(true);
  }
  sound.addEventListener('click', () => score?.mute(muted()));
  input.addEventListener('input', () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  get('form').addEventListener('submit', event => {
    event.preventDefault();
    if (start.disabled || intro.inert) return;
    if (config.passcode && input.value !== config.passcode) {
      error.textContent = input.value ? 'Mật mã chưa đúng. Thử lại nhé.' : 'Nhập mật mã để mở quà.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
      return;
    }
    input.value = '';
    input.blur();
    try {
      score = createScore(config.music ? `${ctx.base}gift/${config.music}` : undefined, blocked);
      score.start(muted());
    } catch {
      blocked();
      sound.disabled = true;
      sound.setAttribute('aria-label', 'Âm thanh không khả dụng');
    }
    enter('reveal');
    camera.reveal(() => {
      enter('explore');
      read.focus({ preventScroll: true });
    });
  });

  function on<EventName extends keyof BusEvents>(name: EventName, handler: (detail: BusEvents[EventName]) => void) {
    ctx.bus.addEventListener(name, event => handler((event as CustomEvent<BusEvents[EventName]>).detail), { signal });
  }
  const lightbox = document.querySelector('dialog.memories-view');
  const mediaChanges = lightbox && new MutationObserver(() => score?.duck(!!lightbox.querySelector('video')));
  function leaveLightbox() {
    mediaChanges?.disconnect();
    if (sound.parentElement !== root) root.prepend(sound, ring);
  }
  on('memory:open', ({ index, object }) => {
    if (root.dataset.phase !== 'explore') return;
    inMemory = true;
    explore.inert = true;
    get('.gs-hint').hidden = true;
    if (lightbox && !lightbox.contains(sound)) {
      lightbox.append(sound, ring);
      mediaChanges?.observe(lightbox, { childList: true, subtree: true });
    }
    score?.duck(config.memories[index]?.type === 'video');
    camera.focusFrame(object);
  });
  on('memory:close', () => {
    if (!inMemory) return;
    inMemory = false;
    leaveLightbox();
    score?.duck(false);
    camera.returnFromFrame(() => { explore.inert = false; });
  });
  on('ornament:tap', ({ pitch }) => {
    if (!explore.inert) score?.chime(pitch);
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
    type = writeLetter(get('.gs-copy'), config.letter.map(display));
    letterStart = uniforms.uTime.value;
    enter('letter');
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
    score?.resolve();
    get('.gs-finale h2').focus({ preventScroll: true });
  });
  get('.gs-replay').addEventListener('click', () => {
    camera.pause();
    score?.dispose();
    score = undefined;
    uniforms.uReveal.value = 0;
    get('.gs-hint').hidden = !config.memories.length;
    enter('intro');
    start.focus({ preventScroll: true });
  });

  return {
    name: 'story', object: new Group(),
    update(dt) {
      camera.update(dt);
      score?.update();
      if (type) showText(reduced.matches ? Infinity : uniforms.uTime.value - letterStart);
    },
    dispose() {
      listeners.abort();
      leaveLightbox();
      camera.dispose();
      score?.dispose();
      root.remove();
    },
  };
}
