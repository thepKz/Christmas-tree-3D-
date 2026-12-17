import type { Vector3 } from 'three';
import type { Ctx } from '../types';

export type VfxCue =
  | { kind: 'step'; left: boolean; point?: Vector3 }
  | { kind: 'wave' | 'hug'; point: Vector3 }
  | { kind: 'door'; point: Vector3; yaw: number };

export function cueVfx(ctx: Pick<Ctx, 'bus'>, detail: VfxCue) {
  ctx.bus.dispatchEvent(new CustomEvent('vfx:cue', { detail }));
}
