import { Group } from 'three';
import { beforeExtras } from '../render/plazaLink.ts';
import type { BusEvents, Ctx, SceneModule } from '../types';
import type { visit } from './visit';

let departure: (() => void) | undefined;

export function santaFly() {
  departure?.();
}

export async function createSanta(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  object.name = 'santa';
  let company: Awaited<ReturnType<typeof visit>> | undefined;
  let loading = false, disposed = false, queued = false, finale = false;

  async function load() {
    if (company || loading || disposed) return;
    loading = true;
    try {
      await beforeExtras();
      if (disposed) return;
      const { visit } = await import('./visit');
      if (disposed) return;
      const loaded = await visit(ctx);
      if (disposed) return loaded.dispose();
      company = loaded;
      object.add(loaded.object);
      object.userData.inventory = loaded.inventory;
      if (queued) loaded.launch();
    } catch (error) {
      console.warn('[santa] Không tải được chuyến xe Noel', error);
    } finally {
      loading = false;
      queued = false;
    }
  }
  function launch() {
    if (company) company.launch();
    else {
      queued = true;
      void load();
    }
  }
  function mode(event: Event) {
    if ((event as CustomEvent<BusEvents['mode:change']>).detail.mode === 'walk') void load();
    else company?.leave();
  }
  function phase(event: Event) {
    const next = (event as CustomEvent<BusEvents['story:phase']>).detail.phase;
    if (next === 'finale' && !finale) launch();
    if (next !== 'finale' && finale) {
      queued = false;
      company?.park();
    }
    finale = next === 'finale';
  }
  departure = launch;
  ctx.bus.addEventListener('story:phase',phase);
  ctx.bus.addEventListener('mode:change',mode);
  if (ctx.player?.active) void load();
  return { name:object.name,object,
    update() { company?.update(); },
    dispose() {
      disposed = true;
      ctx.bus.removeEventListener('story:phase',phase);
      ctx.bus.removeEventListener('mode:change',mode);
      if (departure === launch) departure = undefined;
      company?.dispose();
      company = undefined;
      object.removeFromParent();
    },
  };
}
