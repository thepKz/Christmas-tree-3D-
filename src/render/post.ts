import * as THREE from 'three';
import {
  BlendFunction, BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass,
  RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode,
} from 'postprocessing';
import type { Ctx } from '../types';

export interface Post { render(dt: number): void; setSize(w: number, h: number): void; }

const edgeDispersion = `
  vec2 shift = lens * texelSize * 0.17 * smoothstep(0.48, 1.95, radiusSq);
  color.r = texture2D(inputBuffer, uv + shift).r;
  color.b = texture2D(inputBuffer, uv - shift).b;
`;

class FilmPrint extends Effect {
  constructor(ctx: Ctx, dispersion: boolean) {
    super('FilmPrint', `
      uniform float uTime;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 lens = 2.0 * uv - 1.0;
        float radiusSq = dot(lens, lens);
        vec3 color = inputColor.rgb;
        ${dispersion ? edgeDispersion : ''}
        float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
        float shadows = 1.0 - smoothstep(0.025, 0.24, light);
        float highlights = smoothstep(0.34, 0.82, light);
        color *= 1.0 + shadows * vec3(-0.052, 0.012, 0.105);
        color += highlights * (1.0 - color) * vec3(0.048, 0.019, 0.0);
        color *= 1.0 - 0.20 * smoothstep(0.34, 2.0, radiusSq);
        vec2 stock = gl_FragCoord.xy + mod(floor(uTime * 24.0), 128.0);
        float grain = fract(52.982 * fract(dot(stock, vec2(0.06711056, 0.00583715)))) - 0.5;
        color += grain * (0.00056 + 0.014 * sqrt(max(0.0, light)));
        outputColor = vec4(clamp(color, 0.0, 1.0), inputColor.a);
      }
    `, {
      blendFunction: BlendFunction.SRC,
      attributes: dispersion ? EffectAttribute.CONVOLUTION : EffectAttribute.NONE,
      uniforms: new Map([['uTime', ctx.uniforms.uTime as THREE.Uniform<number>]]),
    });
  }
}

export function createPost(ctx: Ctx): Post {
  const { renderer, scene, camera, quality } = ctx;
  const desktop = quality.tier === 2;
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({
    blendFunction: BlendFunction.ADD, mipmapBlur: true,
    luminanceThreshold: 1.0, luminanceSmoothing: 0.42,
    levels: [3, 4, 6][quality.tier], radius: [0.62, 0.68, 0.74][quality.tier],
    intensity: [0.52, 0.56, 0.44][quality.tier],
  });
  const extraction = bloom.luminancePass.resolution;
  extraction.scale = desktop ? 1 : 0.5;
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  const finish = new FilmPrint(ctx, desktop);
  if (desktop) {
    composer.addPass(new EffectPass(camera, new SMAAEffect(), bloom, tone));
    composer.addPass(new EffectPass(camera, finish));
  } else {
    composer.addPass(new EffectPass(camera, bloom, tone, finish));
  }
  const sizeBlur = () => bloom.mipmapBlurPass.setSize(extraction.width, extraction.height);
  sizeBlur();
  return {
    render: (dt) => composer.render(dt),
    setSize(width, height) {
      composer.setSize(width, height, false);
      sizeBlur();
    },
  };
}
