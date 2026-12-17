import * as THREE from 'three';
import type { Ctx } from '../types';
import { BASE_RADIUS, TREE_HEIGHT, TREE_SCALE, TRUNK_HEIGHT } from './profile';

const wind = `
  vec3 treePos = transformed;
  #ifdef USE_INSTANCING
    treePos = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif
  float flex = clamp(length(treePos.xz) * 0.61 + treePos.y * 0.16, 0.0, 1.0);
  float phase = dot(treePos, vec3(1.8, 1.1, -1.3));
  float gust = sin(phase + uTime * 0.83) + 0.23 * sin(phase * 3.2 + uTime * 2.07);
  vec3 displacement = vec3(gust, gust * 0.22, 0.46 * sin(phase + uTime * 1.13));
  float bend = 0.0;
  float shed = 0.0;
  for (int slot = 0; slot < 4; slot++) {
    float amount = slot < 2 ? (slot == 0 ? uFirShed.x : uFirShed.y) : (slot == 2 ? uFirShed.z : uFirShed.w);
    if (amount > 0.0) {
      vec3 offset = treePos - uFirTouch[slot].xyz;
      float influence = 1.0 - smoothstep(0.003, 0.45 * 0.45, dot(offset, offset));
      bend += influence * uFirTouch[slot].w;
      shed = max(shed, influence * amount);
    }
  }
  vec3 moved = treePos + displacement * (0.024 * uWind * flex * flex);
  moved.y -= 0.11 * clamp(bend, -0.55, 0.88);
  vec4 mvPosition = modelViewMatrix * vec4(moved, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vFirLight.xyz = mat3(modelViewMatrix) * (firLamp.xyz - moved) * ${1 / TREE_SCALE};
  vFirLight.w = smoothstep(0.0, 0.06, uReveal - 0.94 * firLamp.w);
  #ifdef FIR_SNOW
    vSnowPosition = treePos;
  #else
    float radius = max(0.04, (${TREE_HEIGHT / TREE_SCALE} - treePos.y) * ${BASE_RADIUS / (TREE_HEIGHT - TRUNK_HEIGHT)});
    float depth = 1.0 - smoothstep(0.4, 0.89, length(treePos.xz) / radius);
    float facet = sin(dot(treePos, vec3(-27.0, 8.0, 16.0)));
    float breath = 0.88 + 0.12 * sin(1.24 * uTime - 1.7 * treePos.y);
    vFirCore = depth * breath * vFirLight.w * (0.73 + 0.27 * facet) * smoothstep(0.42, 0.79, treePos.y);
    vFirFrost = flex * (0.63 + 0.24 * sin(phase * 6.1) + 0.18 * facet) * (1.0 - shed);
    #if defined(FIR_NEEDLES) && FIR_TIER > 0
      vCrystal = treePos * 39.0;
    #endif
  #endif
`;

const dust = `
  #ifdef FIR_SNOW
    vec3 grain = fract(floor(vSnowPosition * 680.0) * vec3(0.1031, 0.1030, 0.0973));
    grain += dot(grain, grain.yzx + 33.33);
    float ice = fract((grain.x + grain.y) * grain.z);
    diffuseColor.rgb *= 0.83 + ice * 0.23;
    roughnessFactor -= smoothstep(0.94, 1.0, ice) * 0.26;
  #elif !defined(FIR_HEART)
    float facingSky = transformNormalByInverseViewMatrix(normal, viewMatrix).y;
    #ifdef FIR_NEEDLES
      #ifdef FIR_MANTLE
        float snowCover = smoothstep(0.13, 0.44, diffuseColor.b);
        float powder = smoothstep(-0.16, 0.52, facingSky) * smoothstep(0.0, 0.25, vFirFrost);
        diffuseColor.rgb *= mix(vec3(0.79, 1.52, 1.95), vec3(0.13, 0.24, 0.17), snowCover);
      #endif
      float tips = smoothstep(0.045, 0.18, diffuseColor.g);
      float frost = smoothstep(0.03, 0.8, facingSky) * smoothstep(0.26, 0.84, vFirFrost) * tips;
      diffuseColor.rgb *= mix(vec3(0.16, 0.63, 0.18), vec3(0.35, 1.23, 0.45), smoothstep(-0.85, 0.32, facingSky));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.86, 0.95), frost * 0.84);
      #ifdef FIR_MANTLE
        frost = max(frost, snowCover * powder);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.83, 1.0), snowCover * powder);
      #endif
      roughnessFactor -= 0.28 * frost;
    #else
      float frost = smoothstep(0.36, 0.89, facingSky) * smoothstep(0.49, 0.93, vFirFrost);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.67, 0.79, 0.88), frost * 0.74);
    #endif
  #endif
`;

const spill = `
  vec3 pigment = sqrt(max(vec3(0.0), diffuseColor.rgb));
  #ifndef FIR_SNOW
    totalEmissiveRadiance += vec3(0.195, 0.079, 0.007) * vFirCore * vFirCore * (0.064 + pigment.g);
  #endif
  #ifdef FIR_HEART
    float oblique = saturate(dot(normal, normalize(vViewPosition)));
    if (oblique < 0.152 - 0.29 * pigment.g) discard;
    reflectedLight.directDiffuse *= 0.4 + 0.6 * oblique;
    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.09, 0.16, 0.18);
  #else
    float distanceSq = max(dot(vFirLight.xyz, vFirLight.xyz), 0.00001);
    vec3 toLamp = vFirLight.xyz * inversesqrt(distanceSq);
    float pool = max(0.0, 1.0 - 14.0 * distanceSq);
    float glow = pool * pool * vFirLight.w;
    float scatter = 0.25 + 0.75 * max(0.0, dot(normal, toLamp));
    #ifdef FIR_NEEDLES
      vec3 eye = normalize(vViewPosition);
      float fresnel = pow4(1.0 - saturate(dot(normal, eye)));
      float rim = (0.19 + tips) * fresnel + frost * 0.38;
      float back = max(0.0, dot(-normal, toLamp));
      scatter += back * (0.26 + 0.6 * pow4(max(0.0, dot(-toLamp, eye))));
      float lit = glow * (0.52 + 0.48 * dot(normal, toLamp));
      vec3 iridescence = mix(vec3(0.17, 0.052, 0.32), vec3(0.016, 0.37, 0.41), smoothstep(-0.25, 0.6, facingSky));
      #if NUM_DIR_LIGHTS > 0
        vec3 moon = directionalLights[0].direction;
        float wrap = max(0.0, 0.42 - 0.58 * dot(normal, moon));
        float edge = pow4(max(0.0, dot(-moon, eye)));
        reflectedLight.indirectDiffuse += pigment * directionalLights[0].color * wrap * (0.024 + 0.11 * edge);
        iridescence += vec3(0.071, 0.15, 0.23) * wrap;
      #endif
      vec3 glint = mix(iridescence, vec3(1.9, 0.91, 0.22), smoothstep(0.018, 0.55, lit));
      totalEmissiveRadiance += glint * rim * (0.31 + 0.94 * lit);
      #ifdef FIR_MANTLE
        reflectedLight.indirectDiffuse += pigment * vec3(0.06, 0.18, 0.14) + vec3(0.18, 0.23, 0.32) * snowCover * powder;
      #endif
      #if FIR_TIER > 0
        vec3 cell = floor(vCrystal);
        vec3 grain = fract(cell * vec3(0.1031, 0.1030, 0.0973));
        grain += dot(grain, grain.yzx + 33.33);
        float ice = fract((grain.x + grain.y) * grain.z);
        float sparkle = smoothstep(0.89, 1.0, ice) * pow4(max(0.0, sin(1.86 * uTime + ice * 105.0 + eye.x * 5.0)));
        #if FIR_TIER == 2
          vec3 spot = fract(vCrystal) - 0.5;
          sparkle *= 1.0 - smoothstep(0.01, 0.18, dot(spot, spot));
        #endif
        totalEmissiveRadiance += (glint + 0.54) * sparkle * frost * (FIR_TIER == 2 ? 7.5 : 3.1);
      #endif
    #endif
    reflectedLight.indirectDiffuse += pigment * vec3(0.47, 0.235, 0.058) * scatter * glow;
  #endif
`;

export function firMaterial(ctx: Ctx, motion: Record<string, THREE.IUniform>, options: THREE.MeshStandardMaterialParameters) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.81, envMap: ctx.envMap,
    envMapIntensity: ctx.scene.environmentIntensity, ...options,
  });
  material.defines = { ...material.defines, FIR_TIER: ctx.quality.tier };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, ctx.uniforms, motion);
    const varying = `
      uniform float uTime;
      varying vec4 vFirLight;
      #ifdef FIR_SNOW
        varying vec3 vSnowPosition;
      #else
        varying float vFirCore, vFirFrost;
        #if defined(FIR_NEEDLES) && FIR_TIER > 0
          varying vec3 vCrystal;
        #endif
      #endif
    `;
    shader.vertexShader = varying + `
      attribute vec4 firLamp;
      uniform vec4 uFirTouch[4], uFirShed;
      uniform float uReveal, uWind;
    ` + shader.vertexShader.replace('#include <project_vertex>', wind);
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <map_fragment>', `
        #if defined(FIR_NEEDLES) && defined(USE_MAP)
          diffuseColor *= texture2D(map, vMapUv, FIR_TIER == 0 ? -0.28 : -0.68);
        #else
          #include <map_fragment>
        #endif`)
      .replace('#include <alphatest_fragment>', `
        #ifdef USE_ALPHATEST
          float dither = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
          #ifdef FIR_MANTLE
            if (dither < smoothstep(4.35, 6.5, length(vViewPosition))) discard;
          #endif
          diffuseColor.a += (dither - 0.5) * 0.105;
        #endif
        #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + dust)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + spill);
  };
  return material;
}
