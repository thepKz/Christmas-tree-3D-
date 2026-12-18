import * as THREE from 'three';

type Facade = THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
const atlasFinish = 7, glassFinish = 8;

function samples(mesh: Facade, kind: number) {
  const paint = mesh.geometry.attributes.paint;
  for (let vertex = 0; vertex < paint.count; vertex++) {
    if (paint.getW(vertex) === kind) return true;
  }
  return false;
}

const sharedMaps = new Map([['atlas','alpine'], ['glass','light'], ['relief','alpine_normal']]);

function sameMap(key: string, left: unknown, right: unknown) {
  return left instanceof THREE.Texture && right instanceof THREE.Texture && left.name === sharedMaps.get(key) &&
    right.name === left.name && left.colorSpace === right.colorSpace && left.flipY === right.flipY &&
    left.wrapS === right.wrapS && left.wrapT === right.wrapT && left.minFilter === right.minFilter &&
    left.magFilter === right.magFilter && left.matrix.equals(right.matrix);
}

function matches(left: THREE.ShaderMaterial, mesh: Facade, mobile: boolean) {
  const right = mesh.material;
  if (left.vertexShader !== right.vertexShader || left.fragmentShader !== right.fragmentShader) return false;
  const plain = !right.uniforms.atlas?.value && !samples(mesh, atlasFinish);
  const defines = { ...left.defines };
  if (plain && !right.defines.RELIEF) delete defines.RELIEF;
  if (JSON.stringify(defines) !== JSON.stringify(right.defines)) return false;
  return Object.entries(left.uniforms).every(([key, uniform]) => {
    const value = right.uniforms[key]?.value;
    if (uniform.value === value || (mobile && sameMap(key, uniform.value, value))) return true;
    if (key === 'atlas' || key === 'relief') return plain;
    return key === 'glass' && !right.uniforms.glass?.value && !samples(mesh, glassFinish);
  });
}

function combine(sources: Facade[]) {
  const original = sources[0].material;
  const material = new THREE.ShaderMaterial({
    defines: original.defines, uniforms: original.uniforms, fragmentShader: original.fragmentShader,
    vertexShader: '#include <batching_pars_vertex>\n' + original.vertexShader.replace('mat4 frame = modelMatrix;',
      '#include <batching_vertex>\n mat4 frame = modelMatrix * batchingMatrix;'),
  });
  const batch = new THREE.BatchedMesh(
    sources.reduce((total, mesh) => total + mesh.instanceMatrix.count, 0),
    sources.reduce((total, mesh) => total + mesh.geometry.attributes.position.count, 0),
    sources.reduce((total, mesh) => total + mesh.geometry.index!.count, 0), material,
  );
  batch.frustumCulled = batch.sortObjects = false;
  const matrix = new THREE.Matrix4(), previous = new THREE.Matrix4();
  const entries = sources.map(mesh => {
    const geometry = batch.addGeometry(mesh.geometry);
    const ids = Array.from({ length: mesh.instanceMatrix.count }, () => batch.addInstance(geometry));
    mesh.layers.disable(0);
    return { mesh, ids, version: -1, count: -1 };
  });
  sources[0].parent!.add(batch);
  original.addEventListener('dispose', () => {
    batch.removeFromParent();
    batch.dispose();
    material.dispose();
    for (const mesh of sources) mesh.layers.enable(0);
  });
  return () => {
    let visible = 0;
    for (const entry of entries) {
      const { mesh, ids } = entry;
      const count = mesh.visible ? mesh.count : 0;
      visible += count;
      if (entry.count === count && entry.version === mesh.instanceMatrix.version) continue;
      const oldCount = entry.count < 0 ? ids.length : entry.count;
      for (let index = Math.min(oldCount,count); index < Math.max(oldCount,count); index++) {
        batch.setVisibleAt(ids[index], index < count);
      }
      entry.count = count;
      entry.version = mesh.instanceMatrix.version;
      for (let index = 0; index < count; index++) {
        mesh.getMatrixAt(index, matrix);
        batch.getMatrixAt(ids[index], previous);
        if (!matrix.equals(previous)) batch.setMatrixAt(ids[index], matrix);
      }
    }
    batch.visible = visible > 0;
  };
}

export function facadeBatches(scene: THREE.Scene, mobile = false) {
  const candidates: Facade[] = [];
  const sets: Facade[][] = [];
  for (const mesh of scene.getObjectByName('village')?.children ?? []) {
    if (!(mesh instanceof THREE.InstancedMesh) || !(mesh.material instanceof THREE.ShaderMaterial) ||
      mesh.material.transparent || !mesh.geometry.index || !mesh.geometry.attributes.paint || mesh.instanceColor ||
      !mesh.material.vertexShader.includes('mat4 frame = modelMatrix;') || !mesh.matrix.equals(new THREE.Matrix4())) continue;
    candidates.push(mesh as Facade);
  }
  const coverage = ({ material: { uniforms } }: Facade) =>
    Number(!!uniforms.atlas?.value) + Number(!!uniforms.glass?.value) + Number(!!uniforms.relief?.value);
  candidates.sort((first, second) => coverage(second) - coverage(first));
  for (const mesh of candidates) {
    const set = sets.find(group => matches(group[0].material, mesh, mobile));
    if (set) set.push(mesh);
    else sets.push([mesh]);
  }
  return sets.filter(group => group.length > 1).map(combine);
}
