// Shared GLB loader (meshopt-compressed models from the Blender lane). Missing files resolve to null
// so modules can ship a procedural fallback until the baked asset exists.
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LoaderUtils } from 'three';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Resolves null on 404, wrong type, error or after `timeoutMs` (default 12 s) so a slow model never blocks the gift. */
export async function loadGLB(url: string, timeoutMs = 12000): Promise<GLTF | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function read() {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !/gltf|octet|model/i.test(response.headers.get('content-type') ?? '')) {
      controller.abort();
      return null;
    }
    const bytes = await response.arrayBuffer();
    return loader.parseAsync(bytes, LoaderUtils.extractUrlBase(url));
  }
  const deadline = new Promise<null>(resolve => {
    timer = setTimeout(() => {
      console.warn('[gltf] timeout', url);
      resolve(null);
      controller.abort();
    }, timeoutMs);
  });
  try {
    return await Promise.race([read(), deadline]);
  } catch (e) {
    console.warn('[gltf] failed', url, e);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
