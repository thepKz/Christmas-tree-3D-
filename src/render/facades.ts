import * as THREE from 'three';

type Facade = THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

function matches(left: THREE.ShaderMaterial, right: THREE.ShaderMaterial) {
  return left.vertexShader === right.vertexShader && left.fragmentShader === right.fragmentShader &&
    JSON.stringify(left.defines) === JSON.stringify(right.defines) &&
    Object.entries(left.uniforms).every(([key, uniform]) => uniform.value === right.uniforms[key]?.value);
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
  const matrix = new THREE.Matrix4();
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
    for (const entry of entries) {
      const { mesh, ids } = entry;
      const count = mesh.visible ? mesh.count : 0;
      if (entry.count === count && entry.version === mesh.instanceMatrix.version) continue;
      entry.count = count;
      entry.version = mesh.instanceMatrix.version;
      for (let index = 0; index < ids.length; index++) {
        batch.setVisibleAt(ids[index], index < count);
        if (index < count) {
          mesh.getMatrixAt(index, matrix);
          batch.setMatrixAt(ids[index], matrix);
        }
      }
    }
  };
}

export function facadeBatches(scene: THREE.Scene) {
  const sets: Facade[][] = [];
  for (const mesh of scene.getObjectByName('village')?.children ?? []) {
    if (!(mesh instanceof THREE.InstancedMesh) || !(mesh.material instanceof THREE.ShaderMaterial) ||
      mesh.material.transparent || !mesh.geometry.index || !mesh.geometry.attributes.paint || mesh.instanceColor ||
      !mesh.material.vertexShader.includes('mat4 frame = modelMatrix;') || !mesh.matrix.equals(new THREE.Matrix4())) continue;
    const set = sets.find(group => matches(group[0].material, mesh.material));
    if (set) set.push(mesh as Facade);
    else sets.push([mesh as Facade]);
  }
  return sets.filter(group => group.length > 1).map(combine);
}
