import * as THREE from 'three';
import { BASE_RADIUS, TREE_HEIGHT } from '../tree/profile';
import type { Tier } from '../types';
import { layout, type Site } from '../village/layout';
import { haze } from '../village/materials';
import type { PineSite } from './clearing';

export type Dawn = { amount: THREE.IUniform<number>; pines: PineSite[] };

function longShadows(tier: Tier, pines: PineSite[], cards?: THREE.Object3D) {
  const size = [256,512,1024][tier];
  const scale = size / 144;
  const pixels = new Uint8Array(size * size);
  const sites: Omit<Site, 'matrix'>[] = layout(tier);
  sites.push({ kind: 'tree', center: new THREE.Vector3(),
    width: BASE_RADIUS * 2, depth: BASE_RADIUS * 2, height: TREE_HEIGHT, yaw: 0 });
  if (cards instanceof THREE.InstancedMesh && cards.count === pines.length) {
    const pose = new THREE.Matrix4();
    pines.forEach(({ height, width }, index) => {
      cards.getMatrixAt(index, pose);
      const center = new THREE.Vector3().setFromMatrixPosition(pose);
      if (center.lengthSq() > 72 ** 2) return;
      const spread = .44 * width * height;
      sites.push({ kind: 'tree', center, width: spread, depth: spread, height, yaw: 0 });
    });
  }
  for (const { center, kind, width, depth, height, yaw } of sites) {
    const tree = kind === 'tree', post = kind === 'lamp_post';
    const reach = height / .32;
    const east = Math.abs(.6*Math.cos(yaw) - .8*Math.sin(yaw));
    const south = Math.abs(.8*Math.cos(yaw) + .6*Math.sin(yaw));
    const extent = tree ? width * .5 : (width*east + depth*south)*.5;
    const apron = tree || post ? .15 : (width*south + depth*east)*.45;
    const padding = extent + apron + 1;
    const start = Math.max(0, Math.floor(size*.5 + scale*(center.x - .8*reach - padding)));
    const end = Math.min(size, Math.ceil(size*.5 + scale*(center.x + padding)));
    const first = Math.max(0, Math.floor(size*.5 + scale*(center.z - padding)));
    const last = Math.min(size, Math.ceil(size*.5 + scale*(center.z + .6*reach + padding)));
    for (let row = first; row < last; row++) {
      const vertical = (row + .5 - size*.5)/scale - center.z;
      for (let column = start; column < end; column++) {
        const horizontal = (column + .5 - size*.5)/scale - center.x;
        const along = .6*vertical - .8*horizontal;
        const across = Math.abs(.8*vertical + .6*horizontal);
        const progress = THREE.MathUtils.clamp(along/reach,0,1);
        let half = extent;
        if (tree) {
          const bough = .87 + .12*Math.cos(progress*63) + .055*Math.sin(horizontal*11);
          half = progress < .076 ? .32 : extent * (1.-progress) * bough;
        } else if (post) {
          half = progress > .77 ? .36 : .11;
        } else if (kind === 'church') {
          half *= 1 - .81 * THREE.MathUtils.smoothstep(progress,.36,.51);
        } else if (height > 2) {
          half *= 1 - .84 * THREE.MathUtils.smoothstep(progress,.67,1);
        }
        const edge = Math.max(across - half, -apron - along, along - reach);
        const softness = .105 + .026 * Math.max(0, along);
        const shade = 1 - THREE.MathUtils.smoothstep(edge,-softness,softness);
        const index = row * size + column;
        pixels[index] = Math.max(pixels[index], Math.round(255 * shade * (1 - .43*progress)));
      }
    }
  }
  const texture = new THREE.DataTexture(pixels,size,size,THREE.RedFormat);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const road = `
  if (uDawn > .5) {
    float shadow = texture2D(morningShade,ground/144.+.5).r * (1.-smoothstep(66.,72.,radius));
    float sun = clamp(.65+1.8*dot(slope.xz,vec2(.8,-.6)),.08,1.);
    vec3 tint = mix(vec3(1.04,1.19,1.39),vec3(1.66,1.44,1.27),sun);
    float snow = smoothstep(.86,1.08,shore);
    tint = mix(vec3(1.06,1.08,1.09),tint,snow);
    colour *= mix(tint,vec3(.55,.71,1.02),shadow);
    colour += (1.-shadow)*vec3(.061,.049,.055)*powder;
    if (shore < 1.08) {
      float gleam = max(0.,dot(ray,normalize(vec3(.8,.32,-.6))));
      float streak = pow(gleam,38.)*.37 + pow(gleam,270.)*.41;
      colour += vec3(.89,.43,.22)*streak*(1.-snow)*(1.-shadow)*(.38+.65*powder.r);
    }
    #ifdef DAWN_CRYSTALS
      float flash = sunCrystal * (1.-.84*shadow) * (1.-smoothstep(6.,12.,length(eye)));
    #else
      float frost = fract(dot(floor(ground*8.),vec2(.0413,.317)));
      float flash = smoothstep(.97,1.,frost)*smoothstep(.81,.95,powder.r)*max(0.,1.-length(eye)*.14);
    #endif
    colour += vec3(2.54,3.17,3.64) * flash * snow;
  }
`;

const walls = `
  if (uDawn > .5) {
    float sun = max(0.,dot(facing,normalize(vec3(.8,.32,-.6))));
    if (kind == 5 || kind == 8) {
      float glassRim = pow(max(0.,1.-abs(dot(facing,normalize(eye)))),3.);
      colour *= .29+.13*fract(seed*.791);
      colour += vec3(.043,.082,.15)*(.43+glassRim);
    } else if (kind != 6) {
      colour += base * (vec3(.097,.134,.19) + sun * vec3(.81,.48,.28));
    }
  }
`;

export function morningVillage(root: THREE.Object3D, tier: Tier, dawn: Dawn, finish: string) {
  const materials = new Map<THREE.ShaderMaterial, string>();
  let shadeMap: THREE.DataTexture | undefined;
  root.traverse(child => {
    if (!(child instanceof THREE.Mesh && child.material instanceof THREE.ShaderMaterial)) return;
    const paint = child.material;
    const original = paint.fragmentShader;
    if (materials.has(paint) || !original.includes(haze)) return;
    let source = original;
    if (child.name === 'snow/streets' && original.includes(finish)) {
      shadeMap ??= longShadows(tier, dawn.pines, root.parent?.getObjectByName('Fir: skyline'));
      paint.uniforms.morningShade = { value: shadeMap };
      if (tier && paint.uniforms.streetAtlas) source = '#define DAWN_CRYSTALS\n' + original;
      source = 'uniform sampler2D morningShade;\n' + source.replace(finish,road+finish);
    } else if (paint.uniforms.window && original.includes('int kind = int(finish.w+.5);') && original.includes(finish)) {
      source = original.replace(finish,walls+finish);
    } else if (paint.uniforms.bones && original.includes('float blink = smoothstep(.987,1.,cos(time*1.72));')) {
      source = original.replace('float blink = smoothstep(.987,1.,cos(time*1.72));',
        `float blink = smoothstep(.987,1.,cos(time*1.72));
        if (uDawn > .5) blink = mix(.31+.065*sin(time*.83),1.,smoothstep(.84,.996,cos(time*1.22)));`)
        .replace('float lid = mix', 'eye.y *= 1. + .18*uDawn; float lid = mix')
        .replace('*(1.-blink);', '*(1.-blink);\n        if (uDawn > .5) span = spot(eye,vec2(1.,.86)) * (1.-smoothstep(lid-.08,lid+.08,eye.y)) * (1.-smoothstep(.64,1.,blink));')
        .replace('float shade = dot(normalDir,key);',
          'key = mix(key,normalize(vec3(.8,.32,-.6)),uDawn); float shade = dot(normalDir,key);');
    } else return;
    materials.set(paint, original);
    paint.uniforms.uDawn = dawn.amount;
    paint.fragmentShader = 'uniform float uDawn;\n' + source.replace(haze,
      haze.replace('vec3(.023,.046,.103)', 'mix(vec3(.023,.046,.103),vec3(.177,.239,.395),uDawn)'));
    paint.needsUpdate = true;
  });
  return () => {
    for (const [paint, original] of materials) {
      delete paint.uniforms.uDawn;
      delete paint.uniforms.morningShade;
      paint.fragmentShader = original;
      paint.needsUpdate = true;
    }
    shadeMap?.dispose();
  };
}
