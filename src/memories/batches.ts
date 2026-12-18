import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Print } from './prints';

type Part = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

function combine(parts: Part[], channel?: 'map' | 'emissiveMap') {
  const matrices = parts.map(part => part.parent!.matrix);
  const geometry = mergeGeometries(parts.map((part, index) => {
    const source = part.geometry;
    const shape = new THREE.BufferGeometry();
    shape.setIndex(source.index);
    for (const [key, attribute] of Object.entries(source.attributes)) shape.setAttribute(key, attribute);
    shape.setAttribute('slot', new THREE.BufferAttribute(new Uint8Array(source.attributes.position.count).fill(index), 1));
    return shape;
  }));
  const first = parts[0].material;
  const material = first.clone();
  material.customProgramCacheKey = () => `prints-${channel}-${parts.length}`;
  material.onBeforeCompile = (shader, renderer) => {
    first.onBeforeCompile(shader, renderer);
    shader.uniforms.frames = { value: matrices };
    shader.vertexShader = `attribute float slot; uniform mat4 frames[${parts.length}]; varying float vSlot;\n` +
      shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        mat4 pivot = frames[int(slot)];
        mat4 frameView = modelViewMatrix * pivot;
        vSlot = slot;`)
        .replaceAll('modelViewMatrix[', 'frameView[')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = mat3(pivot) * objectNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = (pivot * vec4(position,1.)).xyz;');
    if (!channel) return;
    shader.uniforms.sheets = { value: parts.map(part => part.material[channel]) };
    const sample = parts.slice(1).map((_, index) =>
      `if (vSlot > ${index + .5}) ink = texture2D(sheets[${index + 1}], coords);`).join('\n');
    shader.fragmentShader = `varying float vSlot; uniform sampler2D sheets[${parts.length}];
      vec4 printAt(vec2 coords) { vec4 ink = texture2D(sheets[0], coords); ${sample} return ink; }\n` +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= printAt(vEmissiveMapUv).rgb;');
    if (channel === 'map') shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor *= printAt(vMapUv);');
  };
  const batch = new THREE.Mesh(geometry, material);
  const bounds = new THREE.Sphere();
  for (const part of parts) {
    const frame = part.parent!;
    const shape = part.geometry;
    if (!shape.boundingSphere) shape.computeBoundingSphere();
    const sphere = shape.boundingSphere!;
    const scale = Math.max(frame.scale.x, frame.scale.y, frame.scale.z);
    const reach = (sphere.center.length() + sphere.radius) * scale;
    bounds.union(new THREE.Sphere(frame.position, reach + .25));
  }
  geometry.boundingSphere = bounds;
  return batch;
}

export function printBatches(group: THREE.Group, frames: Print[]) {
  const batches = new THREE.Group();
  const parts = frames.flatMap(({frame}) => frame.children);
  for (let start = 0; start < frames.length; start += 8) {
    const pack = frames.slice(start, start + 8);
    const metal = pack.map(print => print.hardware);
    const cards = pack.flatMap(print => print.card ? [print.card] : []);
    const hardware = combine(metal);
    if (group.name === 'memories') hardware.name = 'tree/photo-hardware';
    batches.add(hardware, combine(pack.map(print => print.photo), 'emissiveMap'));
    if (cards.length) batches.add(combine(cards, 'map'));
  }
  group.add(batches);
  return {
    update(viewing: boolean) {
      batches.visible = !viewing;
      for (const part of parts) part.visible = viewing;
    },
    dispose() {
      for (const batch of batches.children) if (batch instanceof THREE.Mesh) {
        batch.geometry.dispose();
        batch.material.dispose();
      }
    },
  };
}
