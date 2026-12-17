import { Group, Vector3 } from 'three';
import type { Ctx, SceneModule } from '../types';
import { socialDial } from '../social/channel';
import { connect, identity, invitation, type Action, type Baubles, type Emote, type Pose, type Sleigh } from './sync';
import { presence } from './presence';
import './boot';

function movement(ctx: Ctx, wave: () => void) {
  const previous = new Vector3(), velocity = new Vector3();
  let active = false, waving = false, yaw = 0;
  return (dt: number): Pose | null => {
    const player = ctx.player as (NonNullable<Ctx['player']> & Partial<Omit<Pose, 'anim'>> & {
      anim?: Pose['anim'] | 'start' | Emote; emote?: Emote | null;
    }) | null;
    if (!player?.active) { active = waving = false; return null; }
    const salute = player.emote === 'wave' || player.anim === 'wave';
    if (!waving && salute) wave();
    waving = salute;
    const anim = player.anim === 'start' ? 'jump' : player.anim === 'wave' || player.anim === 'hug' ? 'idle' : player.anim;
    if (active && dt > 0) velocity.subVectors(player.position, previous).divideScalar(dt).clampLength(0, 24);
    else velocity.set(0, 0, 0);
    previous.copy(player.position);
    active = true;
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed > 0.05) yaw = Math.atan2(velocity.x, velocity.z);
    return {
      position: player.position, velocity: player.velocity ?? velocity, yaw: player.yaw ?? yaw,
      character: player.character ?? 'her',
      anim: anim ?? (Math.abs(velocity.y) > 1 ? 'air' : speed > 3 ? 'run' : speed > 0.05 ? 'walk' : 'idle'),
    };
  };
}

export async function createNet(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  object.name = 'net';
  const link = invitation(new URL(location.href));
  if (!link) return { name: 'net', object };
  const controller = new AbortController();
  const { signal } = controller;
  const ui = presence(ctx, object, action => session.action(action));
  if (!globalThis.crypto?.randomUUID || !globalThis.crypto?.subtle) {
    return { name: 'net', object, dispose: ui.dispose };
  }
  const tab = crypto.randomUUID();
  const ownerKey = `village:${link.room}:tab`;
  let claimed = false;
  const session = connect(link, identity(link.room), {
    state(status) {
      if (status === 'connected' && !claimed) {
        try {
          localStorage.setItem(ownerKey, tab);
          claimed = true;
        } catch {}
      }
      ui.state(status);
    },
    history: ui.history,
    dial: socialDial(ctx),
    baubles(snapshot) {
      ctx.bus.dispatchEvent(new CustomEvent('net:event', { detail: { action: 'baubles', ...snapshot, self: false } }));
    },
    sleigh(ride) {
      ctx.bus.dispatchEvent(new CustomEvent('net:event', { detail: { action: 'sleigh', ...ride, self: false } }));
    },
    wardrobe(character, look) {
      ctx.bus.dispatchEvent(new CustomEvent('net:event',{ detail:{action:'wardrobe', character, look, self:false} }));
    },
    event(action, self) {
      const detail = { action, self };
      ctx.bus.dispatchEvent(new CustomEvent('net:event', { detail }));
      if (action === 'wave' || action === 'hug') {
        ctx.bus.dispatchEvent(new CustomEvent('net:emote', { detail: {
          emote: action, local: self || action === 'hug', partner: !self || action === 'hug',
        } }));
      } else if (!self) {
        ctx.bus.dispatchEvent(new CustomEvent(action === 'gift' ? 'gift:open' : `sky:${action}`, { detail: { remote: true } }));
      }
      ui.announce(action, self);
    },
  });
  const read = movement(ctx, () => session.action('wave'));
  ctx.bus.addEventListener('story:phase', event => {
    const phase = (event as CustomEvent).detail.phase;
    if (phase === 'reveal') session.action('gift');
    if (phase === 'finale') session.action('fireworks');
  }, { signal });
  ctx.bus.addEventListener('net:send', event => {
    const detail = (event as CustomEvent<{ remote?: boolean } & ({ action: Action } |
      { action: 'wardrobe'; character: Pose['character']; look: unknown } | ({ action: 'sleigh' } & Sleigh) |
      ({ action: 'baubles' } & Baubles))>).detail;
    if (!detail || detail.remote) return;
    if (detail.action === 'baubles') session.baubles(detail);
    else if (detail.action === 'sleigh') session.sleigh(detail);
    else if (detail.action === 'wardrobe') session.wardrobe(detail.character, detail.look);
    else session.action(detail.action);
  }, { signal });
  for (const action of ['lantern', 'fireworks'] as const) {
    ctx.bus.addEventListener(`sky:${action}`, event => {
      if (!(event as CustomEvent).detail?.remote) session.action(action);
    }, { signal });
  }
  function checkOwner() {
    if (!claimed) return;
    try {
      const owner = localStorage.getItem(ownerKey);
      if (owner && owner !== tab) session.replaced();
    } catch {}
  }
  const visibility = () => {
    checkOwner();
    if (!document.hidden && navigator.onLine) session.network(true);
    session.visibility(document.hidden);
  };
  window.addEventListener('storage', event => { if (event.key === ownerKey) checkOwner(); }, { signal });
  window.addEventListener('offline', () => session.network(false), { signal });
  window.addEventListener('online', () => { checkOwner(); session.network(true); }, { signal });
  document.addEventListener('visibilitychange', visibility, { signal });
  window.addEventListener('pagehide', () => session.visibility(true), { signal });
  window.addEventListener('pageshow', visibility, { signal });
  visibility();
  const heartbeat = window.setInterval(session.maintain, 250);
  return {
    name: 'net', object,
    update(dt, time) {
      const local = read(dt);
      session.frame(local);
      ui.draw(local, local ? session.remote.read(performance.now()) : null, time);
    },
    dispose() {
      controller.abort();
      clearInterval(heartbeat);
      session.close();
      ui.dispose();
    },
  };
}
