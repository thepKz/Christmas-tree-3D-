import * as THREE from 'three';
import type { Ctx } from '../types';

export function treeSkirt(ctx: Ctx, velvet: THREE.Texture) {
  const tier = ctx.quality.tier;
  const sides = [56, 104, 176][tier];
  const panels = [0, 0.05, 0.145, 0.44, 0.69, 0.885, 0.936, 0.962, 1];
  if (tier > 0) panels.push(0.26, 0.78, 0.916, 0.95);
  if (tier === 2) panels.push(0.929, 0.944);
  panels.sort((left, right) => left - right);
  const geometry = new THREE.PlaneGeometry(1, 1, sides, panels.length - 1);
  const { position, uv } = geometry.attributes;
  for (const [row, across] of panels.entries()) {
    const lip = THREE.MathUtils.smoothstep(across, 0.962, 1);
    const hem = Math.exp(-(((across - 0.936) / 0.014) ** 2));
    for (let side = 0; side <= sides; side++) {
      const angle = 2 * Math.PI * side / sides;
      const wave = Math.sin(9 * angle + across * 1.7 + 0.41 * Math.sin(3 * angle));
      const fold = 0.5 + 0.34 * wave + 0.16 * Math.cos(17 * angle - 2 * across);
      const radius = 0.061 + across * (1.23 + 0.029 * wave + 0.017 * Math.cos(4 * angle));
      const gather = 0.155 * Math.exp(-17 * across);
      const height = (0.008 + gather + (0.017 + 0.46 * gather) * fold + 0.009 * hem) * (1 - lip) - 0.001 * lip;
      const index = row * (sides + 1) + side;
      position.setXYZ(index, Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      uv.setXY(index, 9 * side / sides + 0.5, 1 - across);
    }
  }
  geometry.computeVertexNormals();
  velvet.wrapS = THREE.RepeatWrapping;
  velvet.anisotropy = [1, 2, 4][tier];
  const material = new THREE.MeshStandardMaterial({
    map: velvet, roughness: 0.87, envMap: ctx.envMap, envMapIntensity: ctx.scene.environmentIntensity,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uReveal = ctx.uniforms.uReveal;
    shader.fragmentShader = 'uniform float uReveal;\n' + shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', `
        float thread = smoothstep(0.014, 0.12, diffuseColor.g);
        diffuseColor.rgb *= 1.0 - 0.72 * smoothstep(0.66, 0.98, vMapUv.y);
        float metalnessFactor = thread * 0.55;
        roughnessFactor -= 0.51 * thread;`)
      .replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        float nap = pow4(1.0 - saturate(dot(normal, normalize(vViewPosition))));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.71, 0.38)
          * (0.14 + 0.37 * nap + uReveal * (0.23 + 0.65 * thread));`);
  };
  return new THREE.Mesh(geometry, material);
}
