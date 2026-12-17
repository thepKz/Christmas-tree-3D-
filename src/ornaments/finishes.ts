import {
  DataTexture, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, TextureLoader,
} from 'three';
import type { Ctx } from '../types';

const lacquer = `
  vec2 surfaceUv = vDetail.xy;
  float patina = texture2D(uGilt, surfaceUv * vec2(2., 1.)).b;
  float belt = clamp((surfaceUv.y - vDetail.w) * 1.76 + 0.5, 0.002, 0.998);
  vec2 decal = texture2D(uGilt, vec2(2.0 * surfaceUv.x + 0.5, belt)).rg;
  float stamp = vDetail.z < 0.5 ? 0.0 : (vDetail.z < 1.5 ? decal.r : decal.g);
  float foil = smoothstep(0.025, 0.72, stamp);
  vec3 goldLeaf = vec3(1., 0.61, 0.19) * (0.42 + 0.58 * stamp);
  if (diffuseColor.r > 0.6 && diffuseColor.b < 0.4) goldLeaf *= vec3(0.59, 0.42, 0.26);
  diffuseColor.rgb = mix(diffuseColor.rgb * (0.73 + 0.4 * patina), goldLeaf, foil);
  roughnessFactor = mix(0.245 - 0.115 * patina, 0.34 - 0.14 * stamp, foil);
  vec2 relief = vec2(dFdx(stamp), dFdy(stamp));
  normal = normalize(normal - vec3(relief * 0.18, 0.));

  vec2 grains = surfaceUv * vec2(42.0, 20.0);
  vec2 pixel = fwidth(grains);
  vec3 seed = fract(vec3(floor(grains).xyx) * vec3(0.143, 0.127, 0.151));
  seed += dot(seed, seed.yxz + 19.19);
  vec2 flake = fract((seed.xx + seed.yz) * seed.zy);
  vec3 direction = normalize(normal + vec3(flake - 0.5, 0.));
  vec3 halfway = normalize(normalize(vViewPosition) + vec3(0.42, 0.65, 0.63));
  float shine = pow(clamp(dot(direction, halfway), 0.0, 1.0), 86.0);
  float coverage = 1. - smoothstep(0.46, 1.45, max(pixel.x, pixel.y));
  float grain = 1. - smoothstep(0.08, 0.38, length(fract(grains) - 0.5));
  totalEmissiveRadiance += vec3(14., 10., 5.) * grain * shine * foil * coverage * uReveal;
`;

const engraving = `
  float panel = clamp((-vDetail.w - 9.35) / 5.1, 0.002, 0.998);
  float etching = texture2D(uGilt, vec2(2.0 * vDetail.x + 0.5, panel)).r;
  float line = 1.0 - smoothstep(0.012, 0.038, abs(abs(panel - 0.5) - 0.43));
  float relief = max(etching, line);
  diffuseColor.rgb *= mix(vec3(1.), vec3(0.56, 0.23, 0.11), relief);
  normal = normalize(normal - 0.23 * vec3(dFdx(relief), dFdy(relief), 0.));
  roughnessFactor += 0.13 * relief;
`;

const peppermint = `
  float spiral = vDetail.x + 8.0 * vDetail.y;
  float gradient = min(fwidth(spiral) * 0.5, 0.25);
  float broad = abs(fract(spiral) - 0.5);
  float pinstripe = abs(fract(spiral - 0.32) - 0.5);
  float red = 1. - smoothstep(0.168 - gradient, 0.168 + gradient, broad);
  red += 1. - smoothstep(0.037 - gradient, 0.037 + gradient, pinstripe);
  diffuseColor.rgb *= mix(vec3(1., 0.91, 0.74), vec3(0.68, 0.008, 0.024), min(red, 1.));
`;

const selvage = `
  float edgeWidth = min(vDetail.x, 1. - vDetail.x);
  float grad = clamp(fwidth(vDetail.x) * 0.5, 0.001, 0.08);
  float braid = 1. - smoothstep(0.025 - grad, 0.025 + grad, abs(edgeWidth - 0.05));
  float stitch = 0.76 + 0.24 * sin(vDetail.y * 128.) * (1. - smoothstep(0.01, 0.03, fwidth(vDetail.y)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., 0.65, 0.28) * stitch, braid);
  metalnessFactor = braid;
  roughnessFactor = mix(roughnessFactor, 0.31, braid);
`;

const shimmer = `
  float glimmer = 0.86 + 0.14 * sin(1.63 * uTime + vDetail.z * 0.42);
  totalEmissiveRadiance *= smoothstep(0.86, 1.0, uReveal) * glimmer;
`;

export async function finishes(ctx: Ctx) {
  const loader = new TextureLoader();
  async function texture(name: string, fallback: number[]) {
    const map = await loader.loadAsync(`${ctx.base}textures/ornaments/${name}.webp`).catch(() => {
      const neutral = new DataTexture(new Uint8Array(fallback), 1, 1);
      neutral.needsUpdate = true;
      return neutral;
    });
    map.wrapS = map.wrapT = RepeatWrapping;
    return map;
  }
  const [gilt, pile] = await Promise.all([texture('gilt', [0, 0, 155, 255]), texture('pile', [228, 228, 228, 255])]);
  const base = { envMap: ctx.envMap, vertexColors: true };
  const { uTime, uReveal, uWind } = ctx.uniforms;
  const nap = { roughnessMap: pile, bumpMap: pile, bumpScale: 0.34, sheen: 1, sheenRoughness: 0.51 };
  const materials = {
    glass: new MeshPhysicalMaterial({ ...base, metalness: 1, roughness: 0.2, clearcoat: 0.75, clearcoatRoughness: 0.1 }),
    gold: new MeshStandardMaterial({ ...base, metalness: 1, roughness: 0.235 }),
    bell: new MeshStandardMaterial({ ...base, metalness: 1, roughness: 0.21 }),
    ice: new MeshPhysicalMaterial({ ...base, metalness: 0.63, roughness: 0.115, flatShading: true, clearcoat: 1 }),
    pine: new MeshStandardMaterial({ ...base, roughness: 0.71, metalness: 0.18 }),
    mint: new MeshPhysicalMaterial({ ...base, roughness: 0.26, clearcoat: 0.65, clearcoatRoughness: 0.13 }),
    felt: new MeshPhysicalMaterial({ ...base, ...nap, roughness: 1, sheenColor: 0xc5515d }),
    velvet: new MeshPhysicalMaterial({ ...base, ...nap, roughness: 0.94, sheenColor: 0xe34e60, side: DoubleSide }),
    satin: new MeshPhysicalMaterial({ ...base, ...nap, roughness: 0.44, sheenColor: 0xd5936c, side: DoubleSide }),
    amber: new MeshStandardMaterial({ ...base, metalness: 0.44, roughness: 0.18, emissive: 0xffb853, emissiveIntensity: 4.8 }),
  };
  function detail(material: MeshStandardMaterial, name: string, fragment: string) {
    const glass = material === materials.glass;
    material.customProgramCacheKey = () => name;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { uTime, uReveal, uWind, uGilt: { value: gilt } });
      shader.vertexShader = `varying vec4 vDetail;\nuniform float uTime, uWind;\n${glass ? 'attribute vec2 finishBand;' : ''}\n` +
        shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
          vDetail = vec4(uv, ${glass ? 'finishBand' : 'position.xy'});`);
      if (material === materials.satin) {
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.x += 0.014 * uWind * sin(1.32 * uTime + uv.y) * smoothstep(0., 4., uv.y);`);
      }
      shader.fragmentShader = `varying vec4 vDetail;
        uniform sampler2D uGilt;
        uniform float uTime, uReveal;\n` + shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + fragment);
    };
  }
  detail(materials.glass, 'mercury', lacquer);
  detail(materials.bell, 'engraved', engraving);
  detail(materials.mint, 'peppermint', peppermint);
  detail(materials.velvet, 'selvage', selvage);
  detail(materials.satin, 'satin', selvage);
  detail(materials.amber, 'crown', shimmer);
  return {
    ...materials,
    dispose() {
      for (const material of Object.values(materials)) material.dispose();
      gilt.dispose();
      pile.dispose();
    },
  };
}
