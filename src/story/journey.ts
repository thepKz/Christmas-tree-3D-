import type { Ctx } from '../types';
import type { Moment, visitFor } from './visit';

type Visit = ReturnType<typeof visitFor>;
export const stars = ['letter', 'santa', 'outfit', 'attic', 'dance', 'finale'] as const;

export function itinerary(seen: readonly Moment[] = [], hasPhotos = true) {
  const lit = stars.map(star => seen.includes(star) && (star !== 'attic' || !hasPhotos || seen.includes('memory')));
  const index = lit.indexOf(false);
  const next: Moment | null = index === -1 ? null : stars[index] === 'attic' && seen.includes('attic') ? 'memory' : stars[index];
  return { lit, index, next };
}

export function journey(ctx: Pick<Ctx, 'bus' | 'player'>, visit: Visit, signal: AbortSignal, changed: () => void) {
  let indoors = false;
  let applying = false;
  const record = (moment: Moment) => { if (visit.mark(moment)) changed(); };
  const on = (type: string, handle: (detail: CustomEvent['detail']) => void) => {
    ctx.bus.addEventListener(type, event => handle((event as CustomEvent).detail), { signal });
  };
  on('story:letter-read', () => record('letter'));
  on('inventory:add', gift => { if (gift?.id === 'santa-moonlight') record('santa'); });
  on('wardrobe:applied', () => record('outfit'));
  on('net:send', packet => {
    if (applying && packet?.action === 'wardrobe') record('outfit');
  });
  on('world:enter', place => {
    indoors = true;
    if (place?.house === 'house_06') record('attic');
  });
  on('world:exit', () => { indoors = false; });
  on('memory:open', frame => { if (Number.isInteger(frame?.index) && frame.index >= 0) record('memory'); });
  function activePair(pair?: { kind: string; active: boolean }) {
    const player = ctx.player;
    if (pair?.kind === 'dance' && pair.active === true && player?.active && !indoors &&
        Math.hypot(player.position.x, player.position.z) <= 8) record('dance');
  }
  on('social:active', activePair);
  on('finale:heart', () => record('finale'));
  return {
    activePair,
    get indoors() { return indoors; },
    applying(value: boolean) { applying = value; },
  };
}

export function observeActions(trail: ReturnType<typeof journey>, signal: AbortSignal) {
  const detail = document.querySelector('.qs-detail');
  let dancing = false;
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button');
    if (button?.matches('.wardrobe[open] .wardrobe-apply:enabled')) {
      trail.applying(true);
      setTimeout(() => trail.applying(false), 0);
    }
    if (button?.matches('.qs-arc [data-action]')) dancing = button.dataset.action === 'dance';
  }, { signal, capture: true });
  document.addEventListener('click', () => trail.applying(false), { signal });
  if (!detail) return;
  const observer = new MutationObserver(() => {
    if (detail.querySelector('.qs-stop')) {
      if (dancing) trail.activePair({ kind: 'dance', active: true });
      dancing = false;
    } else dancing = !!detail.querySelector('span')?.textContent?.includes('Khiêu vũ');
  });
  observer.observe(detail, { childList: true });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}
