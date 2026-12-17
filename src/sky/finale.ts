import { MathUtils, type Vector3 } from 'three';
import type { Ctx } from '../types';
import { stage } from './stage';
import type { closingCard } from './closing';

const { smoothstep } = MathUtils;
export const duration = 54;
export const departure = 30.3;
export const firstShell = 22.8;
export const firstStar = 8.2;

export async function cinematic(ctx: Ctx, moon: Vector3, radius: { value: number }, motion: MediaQueryList,
  restart: () => void) {
  let cast: typeof import('./couple') | undefined;
  let screen: typeof import('./closing') | undefined;
  let loading: Promise<void> | undefined;
  let revision = 0;
  function prepare() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    return loading ??= Promise.all([import('./couple'), import('./closing')]).then(assets => {
      [cast, screen] = assets;
    }).catch(() => { loading = undefined; });
  }
  const clock = ctx.uniforms.uTime;
  let shot: ReturnType<typeof stage> | undefined;
  let view: ReturnType<typeof closingCard> | undefined;
  let start = 0, finished = false, reduced = false;

  function end() {
    revision++;
    shot?.dispose();
    shot = undefined;
    view?.dispose();
    view = undefined;
  }
  function play() {
    restart();
    start = clock.value;
    finished = false;
    reduced = motion.matches;
    shot = stage(ctx, moon, cast);
    view?.reset();
    ctx.bus.dispatchEvent(new CustomEvent('sound:cue', { detail: { name: 'finale' } }));
  }
  function finish() {
    if (finished) return;
    finished = true;
    shot?.dispose();
    shot = undefined;
    view?.show();
  }
  function begin() {
    const current = ++revision;
    finished = false;
    start = clock.value;
    const pending = !screen && prepare();
    if (!pending) launch();
    else void pending.then(() => { if (current === revision) launch(); });
  }
  function launch() {
    if (screen && document.querySelector('.gs-finale')) {
      view = screen.closingCard(ctx, moon, radius, {
        skip() { if (clock.value - start >= 3) finish(); },
        replay() {
          play();
          ctx.emit('finale:heart', { name: ctx.config.herName });
        },
        stay() {
          const close = document.querySelector<HTMLButtonElement>('.gs-close');
          if (!close) return;
          close.click();
          document.querySelector<HTMLButtonElement>('.gs-walk')?.click();
        },
      });
    }
    play();
  }
  function update(now: number) {
    if (!shot) return;
    const elapsed = now - start;
    reduced ||= motion.matches;
    if (elapsed >= (reduced ? 14 : duration)) {
      finish();
      return;
    }
    const time = reduced ? (elapsed < 5 ? 12 : elapsed < 9 ? 18.9 : 39) : elapsed;
    shot.update(time, reduced);
    const dip = (cut: number) => 1 - smoothstep(Math.abs(time - cut), .01, .68);
    const veil = reduced ? 0 : Math.max(dip(15), dip(22.5));
    const fade = reduced ? smoothstep(elapsed, 13, 14) : smoothstep(time, 51, duration);
    view?.update(time, elapsed >= 3, veil, fade, reduced);
  }
  return { prepare, begin, update, end, get reduced() { return reduced; }, get finished() { return finished; },
    get start() { return start; } };
}
