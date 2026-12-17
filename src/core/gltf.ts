// Shared GLB loader (meshopt-compressed models from the Blender lane). Missing files resolve to null
// so modules can ship a procedural fallback until the baked asset exists.
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Resolves null on 404, wrong type, error or after `timeoutMs` (default 12 s) so a slow model never blocks the gift. */
export async function loadGLB(url: string, timeoutMs = 12000): Promise<GLTF | null> {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') ?? '').match(/gltf|octet|model/)) return null;
    return await Promise.race([
      loader.loadAsync(url),
      new Promise<null>((resolve) => setTimeout(() => { console.warn('[gltf] timeout', url); resolve(null); }, timeoutMs)),
    ]);
  } catch (e) {
    console.warn('[gltf] failed', url, e);
    return null;
  }
}
