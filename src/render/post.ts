// Post-processing pipeline (lane C owns and tunes this file).
// Baseline: HDR half-float buffers -> mipmap bloom on emissive > 1 -> AgX tone mapping -> vignette (+SMAA on tier 2).
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode,
  VignetteEffect, SMAAEffect,
} from 'postprocessing';
import type { Ctx } from '../types';

export interface Post { render(dt: number): void; setSize(w: number, h: number): void; }

export function createPost(ctx: Ctx): Post {
  const { renderer, scene, camera, quality } = ctx;
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, intensity: 1.4, radius: 0.72 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.62 });
  const effects = quality.tier === 2 ? [bloom, tone, vignette, new SMAAEffect()] : [bloom, tone, vignette];
  composer.addPass(new EffectPass(camera, ...effects));
  return {
    render: (dt) => composer.render(dt),
    setSize: (w, h) => composer.setSize(w, h),
  };
}
