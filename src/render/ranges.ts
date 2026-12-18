import * as THREE from 'three';

type Section = { end: number; bounds: THREE.Box3 | THREE.Sphere; enabled?: () => boolean };

export function clipSections(mesh: THREE.Mesh, sections: Section[]) {
  const { geometry } = mesh;
  const index = geometry.index!;
  const source = index.array.slice();
  const ranges = sections.map(({ bounds, end, enabled }, slot) => ({
    bounds, enabled, visible: true, indices: source.subarray(sections[slot - 1]?.end ?? 0, end),
  }));
  index.setUsage(THREE.DynamicDrawUsage);
  const view = new THREE.Matrix4(), previous = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const conditional = ranges.some(range => range.enabled);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    if (!conditional && view.equals(previous)) return;
    previous.copy(view);
    frustum.setFromProjectionMatrix(view);
    let firstChange = -1, count = 0;
    for (const range of ranges) {
      const { bounds } = range;
      const visible = (!range.enabled || range.enabled()) &&
        (bounds instanceof THREE.Box3 ? frustum.intersectsBox(bounds) : frustum.intersectsSphere(bounds));
      if (visible !== range.visible && firstChange < 0) firstChange = count;
      range.visible = visible;
      if (visible) {
        if (firstChange >= 0) index.array.set(range.indices, count);
        count += range.indices.length;
      }
    }
    if (firstChange < 0) return;
    geometry.setDrawRange(0, count);
    if (count > firstChange) {
      for (const range of index.updateRanges) firstChange = Math.min(firstChange,range.start);
      index.clearUpdateRanges();
      index.addUpdateRange(firstChange, count - firstChange);
      index.needsUpdate = true;
    }
  };
}

export function clipSurface(mesh: THREE.Mesh, padding = 0) {
  const { index, attributes: { position } } = mesh.geometry;
  if (!index || index.count < 3000) return;
  const point = new THREE.Vector3(), sections: Section[] = [];
  for (let start = 0; start < index.count; start += 96) {
    const end = Math.min(start + 96, index.count);
    const bounds = new THREE.Box3();
    for (let offset = start; offset < end; offset++) {
      bounds.expandByPoint(point.fromBufferAttribute(position, index.getX(offset)));
    }
    sections.push({ end, bounds: bounds.expandByScalar(padding) });
  }
  clipSections(mesh, sections);
}

export function clipVillage(scene: THREE.Scene) {
  for (const mesh of scene.getObjectByName('village')?.children ?? []) {
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.ShaderMaterial)) continue;
    if (mesh instanceof THREE.InstancedMesh) {
      const pond = mesh.material.uniforms.pond?.value;
      if (mesh.name === 'ice/reflections' && pond instanceof THREE.Vector4 && mesh.material.defines.MIRROR) {
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(pond.x, .022, pond.y), Math.max(pond.z, pond.w));
        mesh.frustumCulled = true;
      }
      continue;
    }
    const parapets = !mesh.name && mesh.geometry.attributes.paint && mesh.material.vertexShader.includes('mat4 frame = modelMatrix;');
    if (!mesh.material.transparent && (mesh.name === 'snow/streets' || mesh.name === 'garlands/stars' || parapets)) clipSurface(mesh);
    if (mesh.name === 'snow/streets') {
      const banks = mesh.getObjectByName('snow/drifts');
      if (banks instanceof THREE.Mesh) clipSurface(banks);
    }
  }
}
