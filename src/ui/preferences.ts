import type { Quality, Tier } from '../types';

export const settingsKey = 'winter:settings:1';
export const graphicsModes = { auto: 'Tự động', beautiful: 'Đẹp', smooth: 'Mượt' };
export type Graphics = keyof typeof graphicsModes;
export interface Preferences {
  music: number;
  effects: number;
  graphics: Graphics;
  reduced: boolean;
  haptics: boolean;
  names: boolean;
}

export function readPreferences(): Preferences {
  let raw: Partial<Preferences> | null = null;
  try { raw = JSON.parse(localStorage.getItem(settingsKey) || 'null'); } catch {}
  const percent = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100 ? value : 100;
  return {
    music: percent(raw?.music), effects: percent(raw?.effects),
    graphics: raw?.graphics === 'beautiful' || raw?.graphics === 'smooth' ? raw.graphics : 'auto',
    reduced: raw?.reduced === true, haptics: raw?.haptics !== false, names: raw?.names !== false,
  };
}

export function savePreferences(value: Preferences) {
  try { localStorage.setItem(settingsKey, JSON.stringify(value)); } catch {}
}

export function setGraphics(quality: Quality, mode: Graphics, initial: Tier) {
  const tier = mode === 'auto' ? initial : mode === 'beautiful' ? 2 : 0;
  if (quality.tier === tier) return;
  quality.tier = tier;
  window.dispatchEvent(new Event('resize'));
}

export function setVolume(bus: EventTarget, { music, effects }: Preferences) {
  bus.dispatchEvent(new CustomEvent('sound:volume', { detail: { music: music / 100, effects: effects / 100 } }));
}
