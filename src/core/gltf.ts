// Shared GLB loader (meshopt-compressed models from the Blender lane). Missing files resolve to null
// so modules can ship a procedural fallback until the baked asset exists.
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function loadGLB(url: string): Promise<GLTF | null> {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') ?? '').match(/gltf|octet|model/)) return null;
    return await loader.loadAsync(url);
  } catch (e) {
    console.warn('[gltf] failed', url, e);
    return null;
  }
}
