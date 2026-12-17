import { Group } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { playSession } from './session';
import { trackViewport } from './viewport';
import { createGuide } from './view';
import './mobile.css';

const installKey = 'gift:home-guide';

export async function createMobile(ctx: Ctx): Promise<SceneModule> {
  const module = { name: 'mobile', object: new Group() };
  if (!ctx.quality.isMobile) return module;

  const controller = new AbortController();
  const { signal } = controller;
  const ua = navigator.userAgent;
  const apple = /iPhone|iPod|iPad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const embedded = /Zalo|FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|TikTok|BytedanceWebview|musical_ly|Aweme/i.test(ua);
  const session = playSession(ctx, signal, refresh);
  let install = apple && !session.installed && !session.supported && !embedded;
  try { if (localStorage.getItem(installKey)) install = false; } catch {}
  let suggestBrowser = embedded && !session.installed;
  let offer = !session.full() && (install || session.supported);
  let phase: BusEvents['story:phase']['phase'] | undefined;
  let portraitAllowed = false;

  const guide = createGuide(ctx.quality.tier, apple, signal, action => {
    if (action === 'browser') suggestBrowser = false;
    if (action === 'install') {
      try { localStorage.setItem(installKey, '1'); } catch {}
      offer = false;
    }
    if (action === 'skip' || action === 'enter') offer = false;
    if (action === 'enter') void session.enter();
    refresh();
  });

  function refresh() {
    const portrait = innerHeight > innerWidth;
    if (!portrait) portraitAllowed = false;
    const keyboard = document.documentElement.hasAttribute('data-keyboard');
    const explore = phase === 'explore';
    const prompt = explore && offer && !session.full();
    if (suggestBrowser) guide.show('browser');
    else if (portrait && !portraitAllowed && !keyboard) guide.show('rotate');
    else if (prompt) guide.show(install ? 'install' : 'fullscreen');
    else guide.show(null);
    guide.retry.hidden = !explore || keyboard || !session.supported || session.full() || guide.dialog.open;
  }

  ctx.bus.addEventListener('story:phase', event => {
    phase = (event as CustomEvent<BusEvents['story:phase']>).detail.phase;
    session.play(phase !== 'intro');
  }, { signal });
  trackViewport(signal, refresh);
  return { ...module, dispose: () => controller.abort() };
}
