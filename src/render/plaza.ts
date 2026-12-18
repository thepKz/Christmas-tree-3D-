import { ImageLoader, TextureLoader, Vector3, type Texture } from 'three';
import type { Ctx } from '../types';
import { beforeExtras, plazaLink } from './plazaLink.ts';

interface Pack {
  images: Record<string, string>;
  icons?: Record<string, string>;
  mounts: Record<string, [string, [number, number, number]][]>;
}

const packs = new WeakMap<Ctx, Pack>();

function iconUrl(icon: string) {
  const encoded = /^url\(data:image\/webp;base64,([\w+/=]+)\)$/.exec(icon);
  if (!encoded || typeof globalThis.URL?.createObjectURL !== 'function') return;
  try {
    const bytes = Uint8Array.from(atob(encoded[1]), char => char.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type:'image/webp' }));
  } catch { return; }
}

export async function openPlaza(ctx: Ctx) {
  const link = plazaLink();
  if (!link || !ctx.quality.isMobile || ctx.quality.tier !== 0) return;
  try {
    const response = await fetch(link.href, { signal:AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const pack: Pack = await response.json();
    if (!pack.images || !pack.mounts?.plaza) return;
    packs.set(ctx, pack);
    const style = globalThis.document?.documentElement?.style;
    if (!pack.icons || !style?.setProperty || typeof Image !== 'function') return;
    for (const name of ['crests', 'tokens', 'garnet', 'sigils', 'sprint']) {
      const icon = pack.icons?.[name];
      if (!icon) continue;
      const key = (name === 'sigils' || name === 'sprint' ? '--hud-' : '--winter-') + name;
      const url = iconUrl(icon);
      style.setProperty(key, url ? `url(${url})` : icon);
      afterOpening(ctx, () => {
        const image = new Image();
        image.onload = () => {
          style.removeProperty?.(key);
          if (url) URL.revokeObjectURL(url);
        };
        image.src = ctx.base + (name === 'sprint' ? 'textures/CT-control/sprint.webp'
          : 'ui/' + name + (globalThis.devicePixelRatio >= 1.5 ? '@2x' : '') + '.webp');
      });
    }
  } catch { return; }
}

export function plaza(ctx: Ctx) {
  return packs.get(ctx);
}

export function mounts(pack: Pack, kind: string) {
  const anchors = new Map<string, Vector3>();
  for (const [name, point] of pack.mounts[kind] ?? []) {
    const anchor = new Vector3(...point);
    if (kind === 'plaza') anchor.y = /_(0|8)$/.test(name) ? 1.13 : anchor.y - .032;
    anchors.set(name, anchor);
  }
  return anchors;
}

export function afterOpening(ctx: Ctx, task: () => void) {
  const phase = (event: Event) => {
    if (!['explore', 'letter', 'finale'].includes((event as CustomEvent).detail.phase)) return;
    ctx.bus.removeEventListener('story:phase', phase);
    setTimeout(() => { void Promise.resolve(beforeExtras()).then(task).catch(error => console.warn('[plaza]', error)); }, 1500);
  };
  ctx.bus.addEventListener('story:phase', phase);
}

export function textures(ctx: Ctx, onUpgrade?: (map: Texture) => void) {
  const pack = packs.get(ctx);
  if (!pack || upgrading.has(ctx)) return new TextureLoader();
  const first = new TextureLoader();
  class Preview extends TextureLoader {
    override load(url: string, onLoad?: (map: Texture<HTMLImageElement>) => void,
      onProgress?: (event: ProgressEvent) => void, onError?: (error: unknown) => void) {
      const path = this.path + url;
      const image = pack?.images[path.slice(ctx.base.length)];
      if (!image || upgrading.has(ctx)) return super.load(url, onLoad, onProgress, onError);
      const texture = first.load(image, onLoad, onProgress, onError);
      upgrade(ctx, texture, path, onUpgrade);
      return texture;
    }
  }
  return new Preview();
}

const queues = new WeakMap<Ctx, Array<() => Promise<void>>>();
const upgrading = new WeakSet<Ctx>();

export async function warmAtlas(ctx: Ctx, texture: Texture) {
  if (ctx.quality.tier !== 0 || !ctx.renderer?.initTexture) return;
  const image = texture.image as HTMLImageElement;
  if (!image?.decode) return;
  let disposed = false;
  const cancel = () => { disposed = true; };
  texture.addEventListener('dispose', cancel);
  try {
    await image.decode();
    if (!disposed && texture.image === image) ctx.renderer.initTexture(texture);
  } catch {
    return;
  } finally {
    texture.removeEventListener('dispose', cancel);
  }
}

function upgrade(ctx: Ctx, texture: Texture, path: string, onUpgrade?: (map: Texture) => void) {
  let jobs = queues.get(ctx);
  if (!jobs) {
    const queue: Array<() => Promise<void>> = [];
    jobs = queue;
    queues.set(ctx, jobs);
    afterOpening(ctx, async () => {
      upgrading.add(ctx);
      for (const run of queue) await run();
      queues.delete(ctx);
    });
  }
  let disposed = false;
  const cancel = () => { disposed = true; };
  texture.addEventListener('dispose', cancel);
  jobs.push(async () => {
    if (disposed) return;
    const image = await new ImageLoader().loadAsync(path).catch(() => null);
    texture.removeEventListener('dispose', cancel);
    if (image && !disposed) {
      let full: HTMLImageElement | HTMLCanvasElement = image;
      const side = Math.max(image.width, image.height);
      if (side > 1024) {
        const canvas = globalThis.document?.createElement?.('canvas');
        if (!canvas) return;
        canvas.width = Math.max(1, Math.round(image.width * 1024 / side));
        canvas.height = Math.max(1, Math.round(image.height * 1024 / side));
        const paint = canvas.getContext?.('2d');
        if (!paint) return;
        paint.drawImage(image, 0, 0, canvas.width, canvas.height);
        full = canvas;
      }
      texture.dispose();
      texture.image = full;
      texture.needsUpdate = true;
      onUpgrade?.(texture);
    }
  });
}
