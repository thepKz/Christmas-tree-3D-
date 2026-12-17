import type { Ctx } from '../types';

type Spot = { x: number; z: number; time: number };
const moments = ['letter', 'santa', 'outfit', 'attic', 'memory', 'dance', 'finale'] as const;
export type Moment = typeof moments[number];
type Visit = {
  opened: boolean; muted: boolean; character: 'her' | 'him'; spot?: Spot;
  moments?: Moment[]; hideGuide?: boolean;
};

export function visitKey(url: URL) {
  return 'gift:visit:1:' + url.pathname + '?r=' + encodeURIComponent(url.searchParams.get('r') || '');
}

export function visitFor(url: URL) {
  const key = visitKey(url);
  const state: Visit = { opened: false, muted: false, character: 'her' };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    state.opened = saved?.opened === true;
    state.muted = saved?.muted === true;
    if (saved?.character === 'him') state.character = 'him';
    if (saved?.hideGuide === true) state.hideGuide = true;
    if (state.opened && Array.isArray(saved?.moments)) {
      state.moments = moments.filter(moment => saved.moments.includes(moment));
    }
    const spot = saved?.spot;
    if (state.opened && spot && [spot.x, spot.z, spot.time].every(Number.isFinite)) {
      state.spot = { x: spot.x, z: spot.z, time: spot.time };
    }
  } catch {}

  function save(change: Partial<Visit>) {
    Object.assign(state, change);
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }
  function remember(player: Ctx['player']) {
    if (!player?.active) return;
    const { x, z } = player.position;
    if (Math.hypot(x, z) <= 70) save({ spot: { x, z, time: Date.now() } });
  }
  function restore(ctx: Pick<Ctx, 'player' | 'world'>) {
    const { spot } = state;
    const { player, world } = ctx;
    if (!player?.active || !spot) return;
    const age = Date.now() - spot.time;
    const { x, z } = spot;
    if (age < 0 || age > 3_600_000 || Math.hypot(x, z) > 70) return;
    const radius = .276;
    const floor = world.floorAt(x, z, world.groundHeight(x, z), radius);
    if (!Number.isFinite(floor)) return;
    if (world.colliders.some(item => item.kind === 'circle' && floor < item.top && Math.hypot(item.x - x, item.z - z) < 1e-6)) return;
    const clear = world.resolve(x, z, floor, radius);
    if (Math.hypot(clear.x - x, clear.z - z) < .001) player.position.set(x, floor, z);
  }
  function mark(moment: Moment) {
    if (!state.opened || state.moments?.includes(moment)) return false;
    save({ moments: [...(state.moments ?? []), moment] });
    return true;
  }
  return { state, save, remember, restore, mark };
}
