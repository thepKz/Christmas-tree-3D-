import { SRGBColorSpace, UnsignedByteType, type Material, type Mesh, type ShaderMaterial, type Texture } from 'three';
import type { Ctx } from '../types';

export async function fitScenery({ scene, quality }: Ctx) {
  if (quality.tier === 2 || typeof createImageBitmap !== 'function' || typeof ImageBitmap === 'undefined') return;
  const maps = new Set<Texture>();
  function collect(value: unknown) {
    const map = value as Texture | null;
    if (!map?.isTexture || map.isRenderTargetTexture || map.type !== UnsignedByteType ||
        map.colorSpace !== SRGBColorSpace || map.mipmaps?.length) return;
    if (map.image instanceof HTMLImageElement || map.image instanceof ImageBitmap) maps.add(map);
  }
  function inspect(material: Material) {
    Object.values(material).forEach(collect);
    const uniforms = (material as ShaderMaterial).uniforms;
    if (uniforms) for (const uniform of Object.values(uniforms)) collect(uniform.value);
  }
  scene.traverse(object => {
    const material = (object as Mesh).material;
    if (Array.isArray(material)) material.forEach(inspect);
    else if (material) inspect(material);
  });

  const bytes = (map: Texture) => {
    const image = map.image as ImageBitmap | HTMLImageElement;
    return image.width * image.height * 4 * (map.generateMipmaps ? 4 / 3 : 1);
  };
  const budget = [32, 56][quality.tier] * 1024 * 1024;
  const total = [...maps].reduce((sum, map) => sum + bytes(map), 0);
  if (total <= budget) return;
  const ratio = Math.sqrt(budget / total);
  const sources = new Set<Texture['source']>();
  for (const map of maps) {
    const image = map.image as ImageBitmap | HTMLImageElement;
    if (sources.has(map.source) || Math.min(image.width, image.height) < 512) continue;
    sources.add(map.source);
    const scale = Math.max(ratio, 512 / Math.min(image.width, image.height));
    if (scale > 0.94) continue;
    try {
      const bitmap = await createImageBitmap(image, {
        resizeWidth: Math.round(image.width * scale), resizeHeight: Math.round(image.height * scale),
        resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
        imageOrientation: image instanceof HTMLImageElement && map.flipY ? 'flipY' : 'from-image',
      });
      if (map.image === image && bitmap.width < image.width) {
        map.image = bitmap;
        map.needsUpdate = true;
      } else bitmap.close();
    } catch { return; }
  }
}
