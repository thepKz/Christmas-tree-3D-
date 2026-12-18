import { Group } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { playSession } from './session';
import { trackContacts, trackViewport } from './viewport';
import { createGuide } from './view';
import { fitScenery } from './textures';
import { haptics } from './haptics';
import { androidBack } from './back';
import './mobile.css';

const installKey = 'gift:home-guide';

export async function createMobile(ctx: Ctx): Promise<SceneModule> {
  const module = { name: 'mobile', object: new Group() };
  const controller = new AbortController();
  const { signal } = controller;
  if (!ctx.quality.isMobile) {
    let recovery: AbortController | undefined;
    const dismiss = () => { recovery?.abort(); recovery = undefined; };
    ctx.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      if (recovery) return;
      recovery = new AbortController();
      createGuide(ctx.quality.tier, false, false, recovery.signal, () => {}).show('recovery');
    }, { signal });
    ctx.canvas.addEventListener('webglcontextrestored', dismiss, { signal });
    signal.addEventListener('abort', dismiss, { once: true });
    return { ...module, dispose: () => controller.abort() };
  }

  const ua = navigator.userAgent;
  const apple = /iPhone|iPod|iPad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const embedded = /Zalo|FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|TikTok|BytedanceWebview|musical_ly|Aweme|;\s*wv\b/i.test(ua);
  const reset = trackContacts(signal);
  const session = playSession(ctx, signal, refresh);
  const homeGuide = apple && !session.installed && !session.supported;
  let install = homeGuide && !embedded;
  try { if (localStorage.getItem(installKey)) install = false; } catch {}
  let suggestBrowser = embedded && !session.installed;
  let offer = !session.installed && !session.full() && session.supported;
  let phase: BusEvents['story:phase']['phase'] | undefined;
  let settings = false, settling = 0;

  function settleRotation() {
    clearTimeout(settling);
    settling = window.setTimeout(() => { settling = 0; refresh(); }, 650);
  }
  signal.addEventListener('abort', () => clearTimeout(settling), { once: true });

  const guide = createGuide(ctx.quality.tier, apple, embedded, signal, action => {
    if (action === 'settings') settings = true;
    if (action === 'browser' || action === 'handoff') suggestBrowser = action === 'handoff';
    if (action === 'help') { settings = false; install = true; }
    if (action === 'install') {
      install = false;
      try { localStorage.setItem(installKey, '1'); } catch {}
    }
    if (action === 'power') session.togglePower();
    if (action === 'skip' || action === 'enter' || action === 'exit') {
      settings = offer = false;
      if (action === 'enter') { settleRotation(); void session.enter(); }
      if (action === 'exit') void session.exit();
    }
    refresh();
  });

  function refresh() {
    const portrait = innerHeight > innerWidth;
    const editing = !!document.activeElement?.matches('input:not([readonly]), textarea, [contenteditable="true"]');
    const explore = phase === 'explore';
    const playing = explore || phase === 'letter' || phase === 'finale';
    const prompt = explore && offer && !session.full();
    const rotate = playing && portrait && !settling && !editing;
    if (!explore || rotate || session.lost) settings = false;
    const step = session.lost ? 'recovery' : suggestBrowser ? 'browser' : editing ? null :
      prompt ? 'fullscreen' : rotate ? 'rotate' : explore && install ? 'install' : settings ? 'settings' : null;
    if (step) reset();
    session.rest(step === 'rotate' || step === 'browser' || editing);
    guide.update(session, homeGuide);
    guide.show(step);
    guide.retry.hidden = !explore || editing || guide.dialog.open;
  }

  ctx.bus.addEventListener('story:phase', event => {
    phase = (event as CustomEvent<BusEvents['story:phase']>).detail.phase;
    if (phase === 'explore' && session.full()) offer = false;
    if (phase !== 'explore') reset();
    session.play(phase !== 'intro');
  }, { signal });
  trackViewport(signal, refresh);
  if (/Android/i.test(ua)) androidBack(signal);
  const update = haptics(ctx, signal);
  await fitScenery(ctx);
  return { ...module, update, dispose: () => controller.abort() };
}
