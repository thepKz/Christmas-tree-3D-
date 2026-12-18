import * as THREE from 'three';
import { clipVillage } from './ranges';
import { distantSquare } from './distance';
import {
  BlendFunction, BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, FXAAEffect,
  RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode,
} from 'postprocessing';
import type { Ctx, Tier } from '../types';
import { DPR_CAP } from '../core/quality';
import { renderLimits } from '../mobile/pacing';
import { facadeBatches } from './facades';
import { hairDetail, refineMobileTier } from './mobileTier';
import { plazaLink } from './plazaLink.ts';

export interface Post { render(dt: number): void; setSize(w: number, h: number): void; }

const edgeDispersion = `
  vec2 shift = lens * texelSize * 0.17 * smoothstep(0.48, 1.95, radiusSq);
  color.r = texture2D(inputBuffer, uv + shift).r;
  color.b = texture2D(inputBuffer, uv - shift).b;
`;

function diffraction(bloom: BloomEffect, tier: Tier) {
  return new Effect('Diffraction', `
    uniform mediump sampler2D brightPass, haze;
    vec3 glint(vec2 coord) {
      vec3 energy = texture2D(brightPass, coord).rgb;
      float level = dot(energy, vec3(0.31, 0.59, 0.10));
      return min(vec3(8.0), energy) * smoothstep(1.48, 3.8, level);
    }
    void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
      vec2 stepSize = texelSize * ${tier === 2 ? '1.0' : '2.0'};
      vec3 core = texture2D(brightPass, uv).rgb;
      vec3 mist = ${tier === 2 ? 'texture2D(haze, uv).rgb' : `mix(
        textureLod(brightPass, uv, 1.4).rgb, textureLod(brightPass, uv, 3.0).rgb,
        ${bloom.mipmapBlurPass.radius.toFixed(2)})`};
      vec3 light = 0.21 * core + vec3(0.28, 0.077, 0.04) * mist.r;
      ${tier === 2 ? '' : `light += mist * ${bloom.intensity.toFixed(2)};`}
      ${tier > 0 ? `
        vec3 rays = vec3(0.0);
        for (int tap = 0; tap < ${tier === 2 ? 7 : 2}; tap++) {
          vec2 offset = vec2((1.5 + 2.0 * float(tap)) * stepSize.x, 0.0);
          rays += (glint(uv + offset) + glint(uv - offset)) * exp2(-${tier === 2 ? '0.59' : '1.35'} * float(tap));
        }
        ${tier === 2 ? `
          for (int tap = 0; tap < 3; tap++) {
            vec2 offset = vec2(0.0, (1.5 + 2.0 * float(tap)) * stepSize.y);
            rays += (glint(uv + offset) + glint(uv - offset)) * 0.55 * exp2(-1.04 * float(tap));
          }
        ` : ''}
        light += rays * vec3(0.049, 0.038, 0.047);
      ` : ''}
      outputColor = vec4(light, 0.0);
    }
  `, {
    blendFunction: BlendFunction.ADD,
    uniforms: new Map([
      ['brightPass', new THREE.Uniform(bloom.luminancePass.texture)],
      ['haze', new THREE.Uniform(bloom.texture)],
    ]),
  });
}

const enchanted = `
  float warm = smoothstep(0.012, 0.17, color.r - color.b);
  float whites = smoothstep(0.34, 0.78, light);
  float shadows = 1.0 - smoothstep(0.025, 0.36, light);
  float density = 0.22 + 0.83 * smoothstep(0.044, 0.45, light);
  density = mix(density, 1.02, warm * 0.74);
  color = max(vec3(0.0), mix(vec3(light), color, 1.19 - 0.15 * whites)) * density;
  vec3 cool = mix(vec3(0.96, 0.85, 1.34), vec3(0.69, 1.08, 1.21), smoothstep(0.02, 0.16, light));
  color *= mix(vec3(1.0), cool, shadows * (1.0 - warm));
  color += vec3(0.0015, 0.0023, 0.0075) * shadows;
  color += (1.0 - color) * vec3(0.10, 0.042, 0.017) * whites;
  float falloff = smoothstep(0.24, 1.94, radiusSq);
  color *= 1.0 - 0.43 * falloff * (1.0 - whites * 0.72);
  color += vec3(0.012, 0.003, 0.022) * falloff * (1.0 - falloff) * shadows;
`;

class FilmPrint extends Effect {
  constructor(ctx: Ctx, dispersion: boolean, legacy: boolean) {
    super('FilmPrint', `
      uniform float uTime;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 lens = 2.0 * uv - 1.0;
        float radiusSq = dot(lens, lens);
        vec3 color = inputColor.rgb;
        ${dispersion ? edgeDispersion : ''}
        float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
        ${legacy ? `
        float shadows = 1.0 - smoothstep(0.025, 0.24, light);
        float highlights = smoothstep(0.34, 0.82, light);
        color *= 1.0 + shadows * vec3(-0.052, 0.012, 0.105);
        color += highlights * (1.0 - color) * vec3(0.048, 0.019, 0.0);
        color *= 1.0 - 0.20 * smoothstep(0.34, 2.0, radiusSq);
        ` : enchanted}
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
  const query = new URLSearchParams(globalThis.location?.search);
  refineMobileTier(quality, query);
  const phone = quality.isMobile && quality.tier < 2;
  if (phone) {
    DPR_CAP[0] = DPR_CAP[1] = 4;
    const ratio = Math.min(devicePixelRatio, DPR_CAP[quality.tier]);
    quality.scale = renderLimits(quality.tier, innerWidth, innerHeight, ratio).ceiling;
  }
  const { uHairDetail } = Object.assign(ctx.uniforms, { uHairDetail: { value: 1 } });
  const desktop = quality.tier === 2;
  const legacy = query.get('look') === '0';
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new BloomEffect({
    blendFunction: BlendFunction.ADD, mipmapBlur: true,
    luminanceThreshold: legacy ? 1.0 : 0.68, luminanceSmoothing: 0.42,
    levels: [2, 2, 4][quality.tier],
    radius: (legacy ? [0.62, 0.68, 0.74] : [0.72, 0.78, 0.81])[quality.tier],
    intensity: (legacy ? [0.52, 0.56, 0.44] : [0.94, 1.05, 1.12])[quality.tier],
  });
  const extraction = bloom.luminancePass.resolution;
  extraction.scale = desktop ? .75 : phone && quality.tier === 0 && devicePixelRatio >= 2 ? .25 : .375;
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  const finish = new FilmPrint(ctx, desktop, legacy);
  const compact = !desktop && !legacy;
  if (compact) {
    bloom.luminancePass.texture.generateMipmaps = true;
    bloom.luminancePass.texture.minFilter = THREE.LinearMipmapLinearFilter;
    composer.addPass(bloom.luminancePass);
  }
  const lens: Effect[] = compact ? [] : [bloom];
  if (phone && compact) {
    const edges = new FXAAEffect();
    edges.samples = 4;
    edges.subpixelQuality = .4;
    lens.push(edges);
  }
  if (!legacy) lens.push(diffraction(bloom, quality.tier));
  lens.push(tone);
  if (desktop) {
    composer.addPass(new EffectPass(camera, new SMAAEffect(), ...lens));
    composer.addPass(new EffectPass(camera, finish));
  } else {
    composer.addPass(new EffectPass(camera, ...lens, finish));
  }
  const sizeBlur = () => {
    if (!compact) bloom.mipmapBlurPass.setSize(extraction.width, extraction.height);
  };
  let lost = false;
  ctx.canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    composer.inputBuffer.dispose();
    composer.outputBuffer.dispose();
    for (const pass of composer.passes) pass.setSize(1,1);
  });
  ctx.canvas.addEventListener('webglcontextrestored', () => { lost = false; });
  sizeBlur();
  if ((quality.tier === 0 || plazaLink()) && typeof globalThis.window?.addEventListener === 'function') {
    const compileForComposer = (event: Event) => {
      const { done, total } = (event as CustomEvent).detail;
      if (done !== total) return;
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(composer.inputBuffer);
      window.addEventListener('scene-ready', () => renderer.setRenderTarget(previous), { once:true });
    };
    window.addEventListener('boot-progress', compileForComposer);
    window.addEventListener('scene-ready', () => window.removeEventListener('boot-progress', compileForComposer), { once:true });
  }
  const distant = quality.tier === 0 ? distantSquare(ctx) : undefined;
  let batches: ReturnType<typeof facadeBatches> | undefined;
  ctx.bus.addEventListener('plaza:detail', () => { batches = undefined; }, { once:true });
  return {
    render(dt) {
      if (lost) return;
      uHairDetail.value = ctx.player?.active ? hairDetail(quality.tier, camera.fov) : 1;
      if (!batches && !scene.getObjectByName('village')?.userData.preview) {
        clipVillage(scene);
        batches = renderer.extensions.has('WEBGL_multi_draw') ? facadeBatches(scene, quality.tier === 0) : [];
      }
      if (batches) for (const sync of batches) sync();
      if (distant) distant(() => composer.render(dt));
      else composer.render(dt);
    },
    setSize(width, height) {
      if (lost) return;
      composer.setSize(width, height, false);
      sizeBlur();
    },
  };
}
