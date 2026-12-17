import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';

export async function paints(ctx: Ctx) {
  const loader = plazaTextures(ctx);
  const textures: Record<string, THREE.IUniform<THREE.Texture>> = {};
  const colours = { cobbles: 0x918e8c, snow: 0xe5ebfa, timber: 0xb28463, window: 0xffad5e, wreath: 0x143628, ice: 0x284a66,
    'fir-rope': 0x123d32, 'lantern-silk': 0xffbf6d, knit: 0x945463, sprig: 0x123d32,
    ...(ctx.quality.tier>0 && { flame: 0x000000 }) };
  await Promise.all(Object.entries(colours).map(async ([key, colour]) => {
    const pixel = new THREE.DataTexture(new Uint8Array([colour >> 16, colour >> 8, colour, key === 'wreath' ? 0 : 255]), 1, 1);
    const texture = await Promise.race([
      loader.loadAsync(`${ctx.base}textures/village/${key}.webp`).catch(() => pixel),
      new Promise<THREE.Texture>(resolve => setTimeout(() => resolve(pixel), 8000)),
    ]);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (key === 'fir-rope') texture.wrapS = THREE.RepeatWrapping;
    else if (!['window','wreath','lantern-silk','flame','sprig'].includes(key)) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = [1, 2, 4][ctx.quality.tier];
    texture.needsUpdate = true;
    textures[key] = { value: texture };
  }));
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { ...textures, ...ctx.uniforms, uTime: still ? { value: 0 } : ctx.uniforms.uTime } as
    Record<string, THREE.IUniform> & Ctx['uniforms'];
}

export type Paints = Awaited<ReturnType<typeof paints>>;
export const haze = `
  vec3 atmosphere(vec3 light, float range) {
    return mix(light, vec3(.023,.046,.103), smoothstep(12., 69., range));
  }
`;

export function facade(maps: Paints, simple = false, surface?: THREE.MeshStandardMaterial, glass?: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { ...maps, atlas: { value: surface?.map ?? null }, relief: { value: surface?.normalMap ?? null },
      glass: { value: glass ?? null } },
    defines: { ...(maps.flame ? {} : { QUIET: 1 }), ...(simple && { DISTANT: 1 }), ...(!simple && surface?.normalMap && { RELIEF: 1 }) },
    vertexShader: `
      attribute vec4 paint;
      varying vec4 finish;
      varying vec2 coords;
      varying vec3 place, direction;
      varying float seed;
      void main() {
        mat4 frame = modelMatrix;
        #ifdef USE_INSTANCING
          frame *= instanceMatrix;
        #endif
        direction = normalize(mat3(frame) * normal);
        place = (frame * vec4(position,1.)).xyz;
        coords = uv;
        finish = paint;
        seed = dot(frame[3].xz,vec2(2.19,5.13));
        gl_Position = projectionMatrix * viewMatrix * vec4(place,1.);
      }`,
    fragmentShader: `
      uniform sampler2D timber, snow, cobbles, window, wreath, atlas, glass, relief;
      uniform float uTime, uReveal;
      varying vec4 finish;
      varying vec2 coords;
      varying vec3 place, direction;
      varying float seed;
      ${haze}
      float silhouette(vec2 point, float lean) {
        float head = length((point-vec2(lean,.561))*vec2(1.,.86))-.088;
        float bun = length(point-vec2(lean-sign(lean)*.082,.607))-.049;
        float collar = length((point-vec2(lean*.52,.408))*vec2(.74,1.))-.071;
        float coat = length((point-vec2(0.,.08))*vec2(1.,.49))-.164;
        return 1.-smoothstep(.0,.048,min(min(head,bun),min(coat,collar)));
      }
      void main() {
        int kind = int(finish.w+.5);
        vec3 eye = cameraPosition - place;
        vec3 facing = normalize(direction);
        vec3 base = finish.rgb;
        #ifdef RELIEF
          vec3 east = dFdx(place), north = dFdy(place);
          vec2 across = dFdx(coords), along = dFdy(coords);
          vec3 first = cross(north,facing), second = cross(facing,east);
          vec3 tangent = first*across.x + second*along.x;
          vec3 bitangent = first*across.y + second*along.y;
          float scale = inversesqrt(max(1.e-14,max(dot(tangent,tangent),dot(bitangent,bitangent))));
          vec2 offset = texture2D(relief,coords).xy-.5;
          if (kind == 7) facing = normalize(facing + scale*1.24*(offset.x*tangent + offset.y*bitangent));
        #endif
        float moon = max(0.,dot(facing,vec3(.39,.82,-.41)));
        vec3 light = vec3(.126,.187,.333) + moon*vec3(.31,.44,.66);
        float dimmer = .29 + .71*uReveal;
        if (kind == 7) base *= texture2D(atlas,coords).rgb;
        #ifndef DISTANT
          if (kind == 1) base *= texture2D(timber,coords).rgb*1.65;
          if (kind == 2) base *= texture2D(snow,coords).rgb;
          if (kind == 3) base *= texture2D(cobbles,coords).rgb*2.;
          if (kind == 4) {
            vec4 foliage = texture2D(wreath,coords);
            if (foliage.a < .46) discard;
            base = foliage.rgb*1.45;
          }
          float rim = pow(1.-abs(dot(facing,normalize(eye))),3.);
          light += vec3(.17,.34,.44)*rim;
          light += dimmer * vec3(.53,.21,.064) * max(0.,dot(facing,normalize(vec3(.01,2.,.01)-place)));
          light *= .68+.32*smoothstep(0.,1.3,place.y);
        #endif
        vec3 colour = base * light;
        if (kind == 5 || kind == 6 || kind == 8) {
          float warmth = .9+.1*sin(seed+place.y*.23+uTime*.88);
          colour = base * dimmer * warmth * (kind == 6 ? 3.7 : 1.);
          #ifndef DISTANT
            if (kind == 5 || kind == 8) {
              vec2 pane = coords;
              if (kind == 8) {
                colour *= texture2D(glass,coords).rgb*2.95;
                pane = (vec2(coords.x,1.-coords.y)/.75-.055)/.89;
              } else colour *= texture2D(window,pane).rgb * 2.8;
              if (max(pane.x,pane.y) <= 1.01) {
                vec2 edge = min(pane,1.-pane);
                float clear = smoothstep(.0,.075,min(edge.x,edge.y));
                #ifndef QUIET
                float room = seed*4.3+dot(direction.xz,vec2(7.,13.))+step(2.8,place.y)*8.9;
                float moment = mod(uTime+room,23.);
                float near = smoothstep(1.,4.1,moment)*(1.-smoothstep(7.,10.,moment));
                float separation = .65-.49*near;
                float pass = smoothstep(11.,18.,moment);
                float visitor = silhouette(pane-vec2(-.26+1.52*pass,.022*sin(8.*moment)),.054);
                float sway = .016*sin(2.3*moment);
                float couple = max(silhouette(pane-vec2(.5-separation,.045+sway),.067+sway),
                                   silhouette(pane-vec2(.5+separation,-.02-sway),-.065));
                float movement = max(near*couple,visitor*step(0.,cos(room)));
                float folds = edge.x+.09*sin(pane.y*4.4)-.012*sin(1.5*uTime+room+pane.y*3.);
                float drape = 1.-smoothstep(.122,.144,folds);
                colour *= .76+.24*clear-.82*movement*clear*(1.-.9*drape);
                colour *= 1.-drape*vec3(.38,.72,.77)*(.81+.19*cos(108.*folds));
                colour += vec3(.34,.15,.037)*drape*(1.-smoothstep(.009,.015,abs(folds-.107)));
                #endif
                colour += (1.-clear)*vec3(.047,.09,.165);
              }
            }
          #else
            colour *= kind == 8 ? texture2D(glass,coords).rgb*2.6 : vec3(1.6,.73,.24);
          #endif
        }
        gl_FragColor = vec4(atmosphere(colour,length(eye)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
