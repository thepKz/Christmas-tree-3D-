import * as THREE from 'three';
import type { Ctx } from '../types';

const wind = `
  vec3 treePos = transformed;
  #ifdef USE_INSTANCING
    treePos = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif
  float flex = clamp(length(treePos.xz) * 0.61 + treePos.y * 0.16, 0.0, 1.0);
  float phase = dot(treePos, vec3(1.8, 1.1, -1.3));
  float gust = sin(phase + uTime * 0.83) + 0.23 * sin(phase * 3.2 + uTime * 2.07);
  vec3 displacement = vec3(gust, gust * 0.22, 0.46 * sin(phase + uTime * 1.13));
  vec4 mvPosition = modelViewMatrix * vec4(treePos + displacement * (0.024 * uWind * flex * flex), 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vFirLight.xyz = mat3(modelViewMatrix) * (firLamp.xyz - treePos);
  vFirLight.w = smoothstep(0.0, 0.055, uReveal - 0.945 * firLamp.w);
  #ifdef FIR_SNOW
    vSnowPosition = treePos;
  #else
    vFirFrost = flex * (0.63 + 0.24 * sin(phase * 6.1) + 0.18 * sin(dot(treePos, vec3(-27.0, 8.0, 16.0))));
  #endif
`;

const dust = `
  #ifdef FIR_SNOW
    vec3 grain = fract(floor(vSnowPosition * 680.0) * vec3(0.1031, 0.1030, 0.0973));
    grain += dot(grain, grain.yzx + 33.33);
    float ice = fract((grain.x + grain.y) * grain.z);
    diffuseColor.rgb *= 0.83 + ice * 0.23;
    roughnessFactor -= smoothstep(0.94, 1.0, ice) * 0.26;
  #else
    float facingSky = transformNormalByInverseViewMatrix(normal, viewMatrix).y;
    #ifdef FIR_NEEDLES
      diffuseColor.rgb *= mix(vec3(0.49, 0.61, 0.69), vec3(1.0, 1.14, 1.04), smoothstep(-0.85, 0.32, facingSky));
    #endif
    float frost = smoothstep(0.36, 0.89, facingSky) * smoothstep(0.49, 0.93, vFirFrost + diffuseColor.g * 0.54);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.67, 0.79, 0.88), frost * 0.74);
  #endif
`;

const spill = `
  float distanceSq = max(dot(vFirLight.xyz, vFirLight.xyz), 0.00001);
  vec3 toLamp = vFirLight.xyz * inversesqrt(distanceSq);
  vec3 eye = normalize(vViewPosition);
  float pool = max(0.0, 1.0 - 17.0 * distanceSq);
  float scatter = 0.38 + 0.62 * max(0.0, dot(normal, toLamp));
  vec3 pigment = sqrt(max(vec3(0.0), diffuseColor.rgb));
  #ifdef FIR_NEEDLES
    scatter += max(0.0, dot(-normal, toLamp)) * (0.32 + 0.6 * pow4(max(0.0, dot(-toLamp, eye))));
    #if NUM_DIR_LIGHTS > 0
      vec3 moon = directionalLights[0].direction;
      float wrap = max(0.0, 0.42 - 0.58 * dot(normal, moon));
      float edge = pow4(max(0.0, dot(-moon, eye)));
      reflectedLight.indirectDiffuse += pigment * directionalLights[0].color * wrap * (0.095 + 0.34 * edge);
    #endif
  #endif
  reflectedLight.indirectDiffuse += pigment * vec3(0.74, 0.35, 0.104) * scatter * pool * pool * vFirLight.w;
`;

export function firMaterial(ctx: Ctx, options: THREE.MeshStandardMaterialParameters) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.81, envMap: ctx.envMap,
    envMapIntensity: ctx.scene.environmentIntensity, ...options,
  });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, ctx.uniforms);
    const varying = `
      varying vec4 vFirLight;
      #ifdef FIR_SNOW
        varying vec3 vSnowPosition;
      #else
        varying float vFirFrost;
      #endif
    `;
    shader.vertexShader = varying + `
      attribute vec4 firLamp;
      uniform float uTime, uReveal, uWind;
    ` + shader.vertexShader.replace('#include <project_vertex>', wind);
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <alphatest_fragment>', `
        #ifdef USE_ALPHATEST
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
          diffuseColor.a += (grain - 0.5) * 0.18;
        #endif
        #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + dust)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + spill);
  };
  return material;
}
