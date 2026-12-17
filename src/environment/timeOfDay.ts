import { visitFor, visitKey } from '../story/visit';
import type { BusEvents, Ctx } from '../types';

export type TimeOfDay = 'night' | 'dawn';
type Context = Pick<Ctx, 'bus'>;
const controls = new WeakMap<EventTarget, { time: TimeOfDay; select: (time: TimeOfDay) => void }>();

export function getTimeOfDay({ bus }: Context): TimeOfDay | null {
  return controls.get(bus)?.time ?? null;
}

export function setTimeOfDay({ bus }: Context, time: TimeOfDay) {
  const control = controls.get(bus);
  if (!control || (time !== 'night' && time !== 'dawn')) return false;
  control.select(time);
  return true;
}

export function returningGift(url = globalThis.location?.href) {
  if (!url) return null;
  const gift = new URL(url);
  return visitFor(gift).state.moments?.includes('finale') ? visitKey(gift) + ':time' : null;
}

export function timeOfDay({ bus }: Context, key: string | null, illuminate: (dawn: boolean) => void) {
  if (!key) return () => {};
  let finale = false;
  const control = {
    time: 'dawn' as TimeOfDay,
    select: (time: TimeOfDay) => {
      control.time = time;
      try { localStorage.setItem(key, time); } catch {}
      sync();
    },
  };
  try { if (localStorage.getItem(key) === 'night') control.time = 'night'; } catch {}
  function sync() {
    illuminate(!finale && control.time === 'dawn');
  }
  function story(event: Event) {
    finale = (event as CustomEvent<BusEvents['story:phase']>).detail.phase === 'finale';
    sync();
  }
  controls.set(bus, control);
  bus.addEventListener('story:phase', story);
  sync();
  return () => {
    bus.removeEventListener('story:phase', story);
    if (controls.get(bus) === control) controls.delete(bus);
  };
}
