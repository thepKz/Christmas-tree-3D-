import type { Ctx } from '../types';

export function haptics(ctx: Ctx, signal: AbortSignal) {
  if (typeof navigator.vibrate !== 'function') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let airborne = false;
  let lastHug = -Infinity;
  function pulse(pattern: VibratePattern) {
    if (document.hidden || reduced.matches || !ctx.player?.active) return;
    if (document.documentElement?.hasAttribute('data-winter-no-haptics')) return;
    try { navigator.vibrate(pattern); } catch {}
  }
  function hug() {
    const now = ctx.uniforms.uTime.value;
    if (now - lastHug < .5) return;
    lastHug = now;
    pulse([12, 55, 18]);
  }
  ctx.bus.addEventListener('sound:sfx', event => {
    if ((event as CustomEvent).detail?.name === 'jump') pulse(12);
  }, { signal });
  ctx.bus.addEventListener('vfx:cue', event => {
    if ((event as CustomEvent).detail?.kind === 'hug') hug();
  }, { signal });
  ctx.bus.addEventListener('social:pair', event => {
    const pair = (event as CustomEvent).detail;
    if (pair?.active && pair.kind === 'hug') hug();
  }, { signal });
  ctx.bus.addEventListener('net:emote', event => {
    const action = (event as CustomEvent).detail;
    if (action?.local && action.emote === 'hug') hug();
  }, { signal });
  function clear() { airborne = false; }
  document.addEventListener('visibilitychange', clear, { signal });
  ctx.bus.addEventListener('mode:change', clear, { signal });
  return () => {
    const player = ctx.player as (Ctx['player'] & { anim?: string }) | null;
    const state = player?.active ? player.anim : undefined;
    if (airborne && state === 'land') pulse(18);
    airborne = state === 'start' || state === 'air' || state === 'jump';
  };
}
