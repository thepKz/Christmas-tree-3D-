import { registerHooks } from 'node:module';
import { PerspectiveCamera } from 'three';
import { World } from '../../src/core/world.ts';
import './codec.mjs';

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.{1,2}\/(?:[\w-]+\/|\.\.\/)*[\w-]+$/.test(specifier) && context.parentURL?.includes('/src/')) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});

export const { loadVrmCharacter, parseVrm } = await import('../../src/character/vrm/index.ts');
export const { stage } = await import('../../src/character/vrm/stage.ts');

export function context(tier) {
  return {
    world: new World(), camera: new PerspectiveCamera(40, 16 / 9, .05, 400), base: '/gift/', quality: { tier },
    uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uWind: { value: .35 } },
  };
}

export function totals(object) {
  let calls = 0, triangles = 0;
  object.traverseVisible(node => {
    if (!node.isMesh) return;
    if (Array.isArray(node.material)) {
      for (const group of node.geometry.groups) {
        if (!node.material[group.materialIndex].visible) continue;
        calls++;
        triangles += group.count / 3;
      }
    } else if (node.material.visible) {
      calls++;
      triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
    }
  });
  return { calls, triangles };
}
