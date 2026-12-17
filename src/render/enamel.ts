import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Coating = THREE.MeshStandardMaterial;

export function enamel(parts: THREE.Mesh[]) {
  const textures: THREE.Texture[] = [];
  const matrices = parts.map(mesh => mesh.matrix);
  const surfaces = parts.map(({ geometry, material }, index) => {
    const source = geometry as THREE.BufferGeometry;
    const { position, normal, uv, color, sway } = source.attributes;
    const shape = new THREE.BufferGeometry();
    const coordinates = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2);
    const shade = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    const glow = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    const finish = new THREE.BufferAttribute(new Float32Array(position.count * 4), 4);
    const indices = source.index!;
    const groups = Array.isArray(material) ? source.groups : [{ start: 0, count: indices.count, materialIndex: 0 }];
    for (const group of groups) {
      const paint = (Array.isArray(material) ? material[group.materialIndex!] : material) as Coating;
      if (paint.map && !textures.includes(paint.map)) textures.push(paint.map);
      const tile = paint.map ? textures.indexOf(paint.map) : -1;
      const tint = paint.color;
      const light = paint.emissive.clone().multiplyScalar(paint.emissiveIntensity);
      for (let corner = group.start; corner < group.start + group.count; corner++) {
        const vertex = indices.getX(corner);
        if (uv) coordinates.setXY(vertex, uv.getX(vertex), uv.getY(vertex));
        shade.setXYZ(vertex, tint.r * (color?.getX(vertex) ?? 1), tint.g * (color?.getY(vertex) ?? 1),
          tint.b * (color?.getZ(vertex) ?? 1));
        finish.setXYZW(vertex, paint.roughness, paint.metalness, tile, index);
        glow.setXYZ(vertex, light.r, light.g, light.b);
      }
    }
    return shape.setIndex(indices).setAttribute('position', position).setAttribute('normal', normal)
      .setAttribute('uv', coordinates).setAttribute('color', shade).setAttribute('finish', finish)
      .setAttribute('glow', glow).setAttribute('sway', sway ?? new THREE.BufferAttribute(new Float32Array(position.count), 1));
  });
  const first = [parts[0].material].flat()[0] as Coating;
  const material = new THREE.MeshStandardMaterial({ name: first.name, vertexColors: true, side: first.side });
  material.customProgramCacheKey = () => `${first.name}-${textures.length}-${parts.length}`;
  material.onBeforeCompile = (shader, renderer) => {
    first.onBeforeCompile(shader, renderer);
    shader.uniforms.poses = { value: matrices };
    shader.uniforms.tiles = { value: textures };
    shader.vertexShader = `uniform mat4 poses[${parts.length}]; attribute vec4 finish; attribute vec3 glow;
      varying vec2 coords; varying vec3 coat, lightColor;\n` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        mat4 pose = poses[int(finish.w)];
        objectNormal = mat3(pose) * objectNormal;
        coords = uv; coat = finish.xyz; lightColor = glow;`)
      .replace('#include <project_vertex>', 'transformed = (pose * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    const tiles = textures.map((_, index) =>
      `if (abs(coat.z - ${index}.0) < .5) ink = texture2D(tiles[${index}], coords).rgb;`).join('\n');
    shader.fragmentShader = `varying vec2 coords; varying vec3 coat, lightColor;
      uniform sampler2D tiles[${Math.max(1, textures.length)}];\n` + shader.fragmentShader
      .replace('#include <map_fragment>', `vec3 ink = vec3(1.);\n${tiles}\n diffuseColor.rgb *= ink;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = lightColor * ink;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = coat.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = coat.y;');
  };
  const merged = new THREE.Mesh(mergeGeometries(surfaces), material);
  merged.name = first.name;
  merged.frustumCulled = false;
  for (const part of parts) part.visible = false;
  return merged;
}
