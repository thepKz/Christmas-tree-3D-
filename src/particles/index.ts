import { streetView } from '../render/mobileTier.ts';
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { createSnow } from './snow';
import { createPowder } from './powder';
import { createDust, createTrail } from './sparks';
import { createFinale } from './finale';

function storyState(ctx: Ctx) {
  const state = { memory: false, letter: false, pending: null as string | null };
  ctx.on('memory:open', () => { state.memory = true; });
  ctx.on('memory:close', () => { state.memory = false; });
  ctx.on('story:phase', ({ phase }) => { state.letter = phase === 'letter'; });
  ctx.on('finale:heart', ({ name }) => { state.pending = name; });
  return state;
}

export async function createParticles(ctx: Ctx): Promise<SceneModule> {
  const group = new THREE.Group();
  const state = storyState(ctx);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const uniforms = {
    ...ctx.uniforms,
    uMotion: { value: Number(!reduceMotion.matches) },
    uAtmosphere: { value: 1 },
    uViewport: { value: new THREE.Vector3() },
  };
  const { flurry, ice, atlas, stellar } = createSnow(ctx, uniforms);
  const dust = createDust(ctx, uniforms);
  const trail = createTrail(ctx, uniforms);
  const finale = createFinale(ctx, uniforms);
  const powder = createPowder(ctx, uniforms);
  const layers = [flurry, ice, dust, powder.points, trail.points, finale.points];
  layers.forEach((layer, index) => {
    layer.frustumCulled = false;
    layer.renderOrder = 10 + index;
    group.add(layer);
  });
  return {
    name: 'particles', object: group,
    update() {
      if (state.pending !== null) {
        finale.play(state.pending);
        state.pending = null;
      }
      const focus = finale.update();
      uniforms.uMotion.value = Number(!reduceMotion.matches);
      uniforms.uViewport.value.set(ctx.canvas.width, ctx.canvas.height, ctx.renderer.getPixelRatio());
      uniforms.uAtmosphere.value = state.memory ? 0 : state.letter ? 0.2 : 1 - 0.95 * focus;
      powder.update();
      group.visible = !state.memory || powder.points.visible;
      const wide = streetView(ctx);
      flurry.visible = !state.memory;
      ice.visible = !state.memory && !document.documentElement.hasAttribute('data-cinema');
      flurry.geometry.setDrawRange(0,wide ? (ctx.quality.tier ? 1600 : 900) : Infinity);
      ice.geometry.instanceCount = wide ? (ctx.quality.tier ? 72 : 36) : ice.geometry.attributes.aOrigin.count;
      dust.visible = !wide && ctx.uniforms.uReveal.value > 0 && !state.letter && !state.memory;
      trail.update();
    },
    dispose() {
      trail.dispose();
      powder.dispose();
      atlas.dispose();
      stellar.dispose();
      for (const layer of layers) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
      group.clear();
    },
  };
}
