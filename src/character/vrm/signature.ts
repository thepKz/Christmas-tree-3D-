import { Bone, DoubleSide, MeshLambertMaterial, RepeatWrapping, Skeleton, SkinnedMesh, TextureLoader, Vector3 } from 'three';
import type { Color, Group } from 'three';
import type { Look } from '../../wardrobe/style';
import { tailor } from './tailor';

function textile(base: string, tier: number) {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const ready = { value: 0 };
  if (typeof document !== 'undefined') {
    const map = new TextureLoader().load(base + 'textures/W-vrm/knit.webp', () => { ready.value = 1; });
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 1 << tier;
    material.map = map;
  }
  material.onBeforeCompile = shader => {
    shader.uniforms.knitted = ready;
    shader.vertexShader = 'attribute vec3 pattern; varying vec3 motif;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '$&\n motif = pattern;');
    shader.fragmentShader = 'uniform float knitted; varying vec3 motif;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 stitch = motif.xy;
        float finish = motif.z;
        vec2 size = fwidth(stitch);
        if (finish < 2.5) {
          bool cap = finish < 1.5;
          #ifdef USE_MAP
            float yarn = texture2D(map, stitch * (cap ? vec2(8., 1.48) : vec2(4., 1.26))).r;
            diffuseColor.rgb *= 1. + knitted * (yarn - .776) * (cap ? 1.9 : 2.7);
          #endif
          float repeatCount = cap ? 108. : 72.;
          float close = 1. - smoothstep(.15, .63, repeatCount * size.x);
          float rib = .5 + .5 * cos(6.283185 * repeatCount * stitch.x);
          if (cap && stitch.y < .323) {
            diffuseColor.rgb *= 1. - .34 * rib * close;
            if (abs(stitch.y - .218) < .008) diffuseColor.rgb += vec3(.25,.105,.029) * close;
          } else if (!cap && stitch.y < .304) {
            float edge = abs(stitch.y - .196);
            float diamond = abs(fract(stitch.x * 36.) - .5) + edge * 8.;
            float trim = max(1. - smoothstep(.07, .16, abs(diamond - .34)),
                             1. - smoothstep(.005, .017, abs(edge - .064)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85,.46,.14), .82 * trim * close);
          }
        } else if (finish < 3.5) {
          vec2 spot = vec2(stitch.y * 4. + .5, (stitch.x - .5) * 3.);
          spot.x += .5 * mod(floor(spot.y + .5), 2.);
          float dots = 1. - smoothstep(.16, .22 + size.y, length(fract(spot + .5) - .5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .865, .69), dots);
        }`)
      .replace('#include <opaque_fragment>', `
        vec3 key = normalize(vec3(-.48, .72, .56));
        vec3 eye = normalize(vViewPosition);
        float rim = pow(1. - clamp(dot(normal, eye), 0., 1.), 2.8);
        float sheen = pow(max(dot(normal, normalize(key + eye)), 0.), 26.);
        float lit = smoothstep(-.24, .34, dot(normal, key));
        vec3 tint = mix(vec3(.26,.20,.25), vec3(.88,.78,.68), lit);
        outgoingLight = .59 * outgoingLight + tint * diffuseColor.rgb;
        outgoingLight += vec3(.11,.13,.24) * rim + vec3(1.,.82,.69) * sheen * (finish < 2.5 ? .028 : .67);
        if (finish > 4.5) outgoingLight += 2.4 * diffuseColor.rgb;
        #include <opaque_fragment>`);
  };
  return material;
}

export function signature(scene: Group, coat: boolean, scale: number, base: string, tier: number, dye?: Color) {
  const head = scene.getObjectByName('J_Bip_C_Head'), neck = scene.getObjectByName('J_Bip_C_Neck');
  if (!(head instanceof Bone && neck instanceof Bone)) return;
  const origin = scene.worldToLocal(head.getWorldPosition(new Vector3()));
  const cut = (hat: Look['head'], scarf: Look['scarf']) => tailor(origin, .001 / scale, coat, hat, scarf);
  const standard = cut('none', 'none');
  const mesh = new SkinnedMesh(standard, textile(base, tier));
  mesh.name = 'WinterKnit';
  mesh.frustumCulled = false;
  scene.add(mesh);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([head, neck]));
  mesh.material.addEventListener('dispose', () => {
    if (mesh.geometry !== standard) standard.dispose();
  });
  return {
    mesh,
    dress(look: Look, color: string) {
      const geometry = look.head === 'none' && look.scarf === 'none' ? standard : cut(look.head, look.scarf);
      mesh.geometry = geometry;
      dye?.set(look.dye === 'original' ? 0 : color);
      return () => {
        dye?.set(0);
        mesh.geometry = standard;
        if (geometry !== standard) geometry.dispose();
      };
    },
  };
}
