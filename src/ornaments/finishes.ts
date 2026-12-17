import {
  AdditiveBlending, DataTexture, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial,
  RepeatWrapping, ShaderMaterial, SRGBColorSpace, TextureLoader,
} from 'three';
import type { Ctx } from '../types';

const film = `
  vec3 viewDirJewel = normalize(vViewPosition);
  float incidence = clamp(dot(normal, viewDirJewel), 0., 1.);
  float rim = pow(1. - incidence, 2.65);
  vec3 pearl = 0.54 + 0.46 * cos(vec3(0.0, 2.1, 4.2) + incidence * 9.6 + normal.y * 1.7);
  vec3 opal = mix(vec3(1., 0.65, 0.35), pearl, 0.72);
`;

const lacquer = `
  ${film}
  vec2 surfaceUv = vDetail.xy;
  float patina = texture2D(uNap, surfaceUv * vec2(3., 1.5)).r;
  float offset = (surfaceUv.y - vDetail.w) * 1.62;
  vec2 motifUV = vec2(2.0 * surfaceUv.x + 0.5, clamp(offset + 0.5, 0.005, 0.995));
  vec3 paint = texture2D(uGilt, motifUV).rgb;
  float style = mod(vDetail.z, 4.);
  float stamp = smoothstep(0.005, 0.46, paint.g) * step(0.5, style);
  vec3 enamel = diffuseColor.rgb;
  if (style > 2.5) {
    float stripe = abs(offset);
    enamel = mix(vec3(0.018, 0.35, 0.29), vec3(0.74, 0.038, 0.091), smoothstep(0.21, 0.22, stripe));
    enamel = mix(enamel, vec3(1., 0.68, 0.38), 1. - smoothstep(0.012, 0.03, abs(stripe - 0.42)));
  } else if (style > 1.5) {
    enamel = mix(enamel, paint, 1. - smoothstep(0.35, 0.37, abs(offset)));
  }
  vec3 leaf = paint * vec3(1.3, 1.36, 1.47);
  diffuseColor.rgb = mix(enamel * (0.56 + 0.56 * patina), leaf, stamp);
  roughnessFactor = mix(0.295 - 0.155 * patina, 0.31 - 0.14 * paint.g, stamp);
  normal = normalize(normal - vec3(dFdx(stamp), dFdy(stamp), 0.) * 0.14);
  float breath = 0.84 + 0.16 * sin(uTime * 1.31 + vDetail.z + surfaceUv.y * 2.);
  vec3 core = mix(enamel, vec3(1., 0.51, 0.18), 0.37) * pow(incidence, 5.) * step(3.5, vDetail.z);
  vec3 shell = opal * (0.008 + 0.62 * rim) + diffuseColor.rgb * (0.16 + 0.27 * stamp);
  totalEmissiveRadiance += (shell + core * breath * 0.42) * uReveal;

  vec2 grains = surfaceUv * vec2(31., 15.);
  vec2 pixel = fwidth(grains);
  vec3 seed = fract(vec3(floor(grains).xyx) * vec3(0.143, 0.127, 0.151));
  seed += dot(seed, seed.yxz + 19.19);
  vec2 flake = fract((seed.xx + seed.yz) * seed.zy);
  vec3 direction = normalize(normal + vec3(flake - 0.5, 0.));
  vec3 halfway = normalize(viewDirJewel + vec3(0.42, 0.65, 0.63));
  float shine = pow(clamp(dot(direction, halfway), 0.0, 1.0), 72.0);
  float coverage = 1. - smoothstep(0.52, 1.72, max(pixel.x, pixel.y));
  float grain = 1. - smoothstep(0.08, 0.4, length(fract(grains) - 0.5));
  totalEmissiveRadiance += vec3(18., 12., 5.) * grain * shine * (0.18 + stamp) * coverage * uReveal;
  vec3 mirror = inverseTransformDirection(reflect(-viewDirJewel, normal), viewMatrix);
  vec2 strand = vec2(atan(mirror.z, mirror.x) * 5.093, mirror.y * 2.55 + 0.19 * mirror.x);
  float spot = length(fract(strand) - 0.5);
  float lights = (1.0 - smoothstep(0.05, 0.17, spot)) * (1. - smoothstep(0.36, 0.75, abs(mirror.y)));
  totalEmissiveRadiance += vec3(3.6, 1.93, 0.65) * lights * coverage * uReveal;
`;

const keepsakes = `
  ${film}
  metalnessFactor = vCoat.x;
  roughnessFactor = vCoat.y;
  if (vCoat.z > 0.5) {
    totalEmissiveRadiance += opal * (0.05 + 1.92 * rim) * uReveal;
    if (vCoat.z > 1.5) totalEmissiveRadiance += diffuseColor.rgb * uReveal * 0.36;
  } else if (vCoat.z < -3.5) {
    float fleck = texture2D(uNap, vDetail.xy).r;
    diffuseColor.rgb *= (0.74 + 0.39 * fleck) * smoothstep(-0.14, 0.18, vDetail.w);
    metalnessFactor = 0.14 + 0.53 * smoothstep(0.24, 0.55, diffuseColor.g);
  } else if (vCoat.z < -2.5) {
    float grain = texture2D(uNap, vDetail.zw * vec2(0.08, 0.012)).r;
    float stripe = sin(vDetail.z * 10. + 5. * grain + 0.52 * vDetail.w);
    diffuseColor.rgb *= 0.91 + 0.18 * grain + 0.09 * stripe;
    roughnessFactor += 0.07 * stripe;
  } else if (vCoat.z < -1.5) {
    float crumb = texture2D(uNap, vDetail.zw * 0.034).r;
    diffuseColor.rgb *= clamp(crumb * 1.87 - 0.28, 0.61, 1.5);
  } else if (vCoat.z < -0.5) {
    float light = 1.48 + 0.24 * cos(uTime * 1.8 + vDetail.w * 0.25);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., 0.46, 0.21) * light * uReveal;
  }
  float bounce = vCoat.z < -1.5 ? 0.43 + 0.18 * dot(normal, vec3(-0.52, 0.75, 0.38)) : 0.23;
  totalEmissiveRadiance += diffuseColor.rgb * bounce * uReveal;
`;

const engraving = `
  float panel = clamp((-vDetail.w - 9.35) / 5.1, 0.002, 0.998);
  float etching = smoothstep(0.015, 0.43, texture2D(uGilt, vec2(2.0 * vDetail.x + 0.5, panel)).g);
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
  float braid = 1. - smoothstep(0.031 - grad, 0.031 + grad, abs(edgeWidth - 0.05));
  float stitch = 0.76 + 0.24 * sin(vDetail.y * 128.) * (1. - smoothstep(0.01, 0.03, fwidth(vDetail.y)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., 0.65, 0.28) * stitch, braid);
  metalnessFactor = braid;
  roughnessFactor = mix(roughnessFactor, 0.31, braid);
  float nap = 1. - abs(dot(normal, normalize(vViewPosition)));
  totalEmissiveRadiance += uReveal * diffuseColor.rgb * (0.19 + 0.78 * nap * nap + 0.46 * braid);
`;

const shimmer = `
  float sweep = dot(vDetail.zw, vec2(0.067, 0.034)) - 1.58 * sin(0.71 * uTime);
  float flash = exp(-sweep * sweep * 31.);
  float glimmer = 0.88 + 0.12 * sin(1.63 * uTime + vDetail.z * 0.42);
  totalEmissiveRadiance *= glimmer * mix(vec3(0.16, 0.08, 0.04), diffuseColor.rgb, 0.84);
  totalEmissiveRadiance += vec3(3.2, 2.3, 1.4) * flash;
  totalEmissiveRadiance *= smoothstep(0.86, 1.0, uReveal);
`;

function halo(ctx: Ctx) {
  return new ShaderMaterial({
    uniforms: { uReveal: ctx.uniforms.uReveal, uTime: ctx.uniforms.uTime },
    transparent: true, blending: AdditiveBlending, depthWrite: false,
    vertexShader: `
      varying vec2 vHalo;
      void main() {
        vHalo = uv * 2. - 1.;
        vec4 center = modelViewMatrix * vec4(0., 0., 0., 1.);
        center.xyz += vec3(position.xy, 0.108) * length(modelViewMatrix[0].xyz);
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      uniform float uReveal, uTime;
      varying vec2 vHalo;
      void main() {
        vec2 ray = abs(vHalo);
        float radius = length(ray);
        float angle = atan(vHalo.y, vHalo.x + 0.000001) - uTime * 0.19;
        float pulse = 0.86 + 0.14 * cos(uTime * 1.24);
        float feather = max(0.003, fwidth(radius) * 0.72);
        float ring = 1. - smoothstep(0., feather + 0.006, abs(radius - 0.495));
        float inner = 1. - smoothstep(0., feather + 0.004, abs(radius - 0.458));
        float arcs = 0.49 + 0.51 * cos(5. * angle);
        float diamonds = abs(sin(5. * angle)) * 0.083 + abs(radius - 0.495);
        float beads = 1. - smoothstep(0.004, 0.019 + feather, diamonds);
        float glare = exp(-min(ray.x, ray.y) * 92. / pulse) * exp(-4.1 * radius);
        float mist = exp(-radius * radius * 8.0);
        vec3 gold = vec3(1., 0.59, 0.22);
        vec3 light = gold * (ring * (0.08 + 0.51 * arcs) + 0.32 * inner * (1. - arcs) + 2.3 * beads);
        light += vec3(1., 0.84, 0.56) * glare * ${[2.8, 3.6, 4.2][ctx.quality.tier]} + mist * gold * 0.28;
        float strength = smoothstep(0.86, 1., uReveal) * (1. - smoothstep(0.66, 1., radius));
        gl_FragColor = vec4(light * pulse, strength);
      }
    `,
  });
}

export async function finishes(ctx: Ctx, hooks: DataTexture) {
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
  const [gilt, pile, wool] = await Promise.all([
    texture('gilt', [117, 11, 27, 255]), texture('pile', [228, 228, 228, 255]), texture('felt', [165, 165, 165, 255]),
  ]);
  gilt.colorSpace = SRGBColorSpace;
  const base = { envMap: ctx.envMap, vertexColors: true };
  const { uTime, uReveal, uWind } = ctx.uniforms;
  const nap = { roughnessMap: pile, bumpMap: pile, bumpScale: 0.34, sheen: 1, sheenRoughness: 0.51 };
  const materials = {
    glass: new MeshPhysicalMaterial({ ...base, metalness: 1, roughness: 0.2, clearcoat: 0.75, clearcoatRoughness: 0.1 }),
    gold: new MeshStandardMaterial({ ...base, metalness: 1, roughness: 0.235 }),
    regalia: new MeshStandardMaterial({ ...base, metalness: 1, roughness: 0.186 }),
    keepsakes: new MeshStandardMaterial({ ...base, side: DoubleSide }),
    satin: new MeshPhysicalMaterial({ ...base, ...nap, roughness: 0.38, sheenColor: 0xffb377, sheen: 0.56,
      bumpScale: 0.085, side: DoubleSide, anisotropy: ctx.quality.tier ? 0.68 : 0, anisotropyRotation: Math.PI / 2 }),
    halo: halo(ctx),
    amber: new MeshStandardMaterial({ ...base, metalness: 0.44, roughness: 0.18, emissive: 0xffb853, emissiveIntensity: 4.8 }),
  };
  function detail(material: MeshStandardMaterial, name: string, fragment: string) {
    const glass = material === materials.glass;
    material.customProgramCacheKey = () => name;
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { uTime, uReveal, uWind, uGilt: { value: gilt }, uNap: { value: glass ? pile : wool } });
      shader.vertexShader = `varying vec4 vDetail;\nuniform float uTime, uWind;\n` +
        shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
          vDetail = vec4(uv, ${glass ? 'mount.yz' : 'position.xy'});`);
      if (glass || material === materials.keepsakes) {
        shader.uniforms.uHooks = { value: hooks };
        shader.vertexShader = `attribute vec4 mount;
          uniform highp sampler2D uHooks;
          varying vec3 vCoat;\n` + shader.vertexShader
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            int row = int(mount.x);
            mat4 pivot = mat4(texelFetch(uHooks, ivec2(0,row),0), texelFetch(uHooks, ivec2(1,row),0),
                              texelFetch(uHooks, ivec2(2,row),0), texelFetch(uHooks, ivec2(3,row),0));
            vCoat = mount.yzw;
            objectNormal = mat3(pivot) * objectNormal;`)
          .replace('#include <begin_vertex>', 'vec3 transformed = (pivot * vec4(position, 1.)).xyz;');
        shader.fragmentShader = 'varying vec3 vCoat;\n' + shader.fragmentShader;
      }
      if (material === materials.satin) {
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.x += 0.014 * uWind * sin(1.32 * uTime + uv.y) * smoothstep(0., 4., uv.y);`);
      }
      shader.fragmentShader = `varying vec4 vDetail;
        uniform sampler2D uGilt, uNap;
        uniform float uTime, uReveal;\n` + shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + fragment);
    };
  }
  detail(materials.glass, 'mercury', lacquer);
  const embroidery = `
    float fiber = texture2D(uNap, vDetail.xy).r;
    vec2 weave = vDetail.zw + vec2(0., 10.94);
    float angle = atan(weave.y, weave.x + 0.0001);
    float radius = length(weave);
    float spoke = abs(sin(angle * 4.)) * radius;
    float tip = 2.32 + 0.52 * cos(angle * 4.);
    float filterWidth = clamp(fwidth(radius), 0.018, 0.25);
    float thread = (1. - smoothstep(0.27, 0.32 + filterWidth, spoke)) * (1. - smoothstep(tip - 0.4, tip, radius));
    float knot = 1. - smoothstep(0.11, 0.18 + filterWidth, length(vec2(spoke * 0.28, radius - tip - 0.34)));
    float stitch = max(thread, knot) * (0.73 + 0.27 * sin(23. * radius + angle) * (1. - smoothstep(0.04, 0.16, filterWidth)));
    diffuseColor.rgb = mix(diffuseColor.rgb * clamp(2.45 * fiber - 0.6, 0.32, 1.6), vec3(1., 0.71, 0.39), stitch);
    totalEmissiveRadiance += diffuseColor.rgb * uReveal * (0.10 + 0.49 * diffuseColor.g);
  `;
  detail(materials.keepsakes, 'keepsakes', `
    metalnessFactor = vCoat.x;
    roughnessFactor = vCoat.y;
    if (vCoat.z < 2.5) { ${keepsakes} }
    else if (vCoat.z < 3.5) { ${peppermint} }
    else if (vCoat.z < 4.5) { ${engraving} }
    else if (vCoat.z < 5.5) { ${embroidery} }
    else { ${selvage} }
  `);
  detail(materials.satin, 'satin', selvage);
  detail(materials.amber, 'crown', shimmer);
  detail(materials.regalia, 'scrolls', `
    float sweep = dot(vDetail.zw, vec2(0.067, 0.034)) - 1.58 * sin(0.71 * uTime);
    float curls = smoothstep(0.61, 0.82, diffuseColor.g);
    float fire = 0.11 + 0.83 * curls + 1.26 * exp(-sweep * sweep * 31.);
    fire *= 0.63 + 0.37 * dot(normal, normalize(vec3(-0.68, 0.7, 0.21)));
    totalEmissiveRadiance += diffuseColor.rgb * fire * smoothstep(0.86, 1.0, uReveal);
  `);
  return {
    ...materials,
    dispose() {
      for (const material of Object.values(materials)) material.dispose();
      gilt.dispose();
      pile.dispose();
      wool.dispose();
    },
  };
}
