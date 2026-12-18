import type { Matrix4, ShaderMaterial, Texture } from 'three';
import { portraitMap } from './animeMaps';

const lighting = `
  uniform mat4 portraitFrame;
  uniform sampler2D celRamp;
  vec3 ramp(float cosine, float row) {
    return texture2D(celRamp, vec2(.5 + .5 * cosine, row)).rgb;
  }
`;

export function relight(pass: ShaderMaterial, frame: Matrix4, ramps: Texture, shading: string) {
  pass.uniforms.portraitFrame = { value: frame };
  pass.uniforms.celRamp = { value: ramps };
  pass.fragmentShader = lighting + pass.fragmentShader
    .replace('material.shadingShift = shadingShiftFactor;', `$&
      vec3 moonDir = vec3(0.);
      #if NUM_DIR_LIGHTS > 0
        moonDir = directionalLights[0].direction;
      #endif
      vec3 pivot = portraitFrame[3].xyz;
      vec2 eye = cameraPosition.xz - pivot.xz;
      eye /= max(.001, length(eye));
      vec3 key = mat3(viewMatrix) * vec3(.78 * eye.x - .69 * eye.y, .50, .78 * eye.y + .69 * eye.x);
      vec3 kicker = mat3(viewMatrix) * vec3(.85 * eye.y - .42 * eye.x, .46, -.85 * eye.x - .42 * eye.y);
      vec3 studioKey = key + .13 * moonDir;
      float lantern = 0.;`)
    .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `$&
      studioKey += directLight.direction * min(.94 * directLight.color.r, .87);
      lantern += max(0., directLight.color.r - directLight.color.b);`)
    .replace('col += totalEmissiveRadiance;', `
      float facing = dot(normal, normalize(studioKey));
      vec2 footprint = fwidth(uv);
      mat3 axes = mat3(viewMatrix * portraitFrame);
      axes *= 1. / length(axes[0]);
      vec3 local = (-vViewPosition - (viewMatrix * vec4(pivot, 1.)).xyz) * axes;
      float edge = 1. - clamp(dot(normal, viewDir), 0., 1.);
      float rimLight = smoothstep(.42, .95, edge) * smoothstep(-.16, .7, dot(normal, kicker));
      float lamp = min(1., 1.5 * lantern);
      vec3 warmth = mix(vec3(1., .99, 1.05), vec3(1.16, .96, .83), lamp);
      vec3 bounce = mix(vec3(.096, .145, .31), vec3(.33, .147, .097), lamp);
      ${shading}
      $&`);
}

export function lightFace(face: ShaderMaterial, frame: Matrix4, ramps: Texture, coat: boolean) {
  const brow = 'uv.x > .5 && uv.y > .12 && uv.y < .24';
  face.vertexShader = face.vertexShader.replace('#include <begin_vertex>', `$&
    if (${brow}) {
      float arch = smoothstep(.0, .1, abs(abs(uv.x - .75) - .112));
      transformed.y += .058 * (uv.y - .19) - ${coat ? '.004' : '.011'} - .005 * arch;
    }`);
  face.uniforms.portraitMap = { value: portraitMap(coat) };
  face.fragmentShader = 'uniform sampler2D portraitMap;\n' + face.fragmentShader;
  relight(face, frame, ramps, `
    if (uv.x < .5 && uv.y < .5) {
      vec3 sun = normalize(studioKey) * axes;
      float side = abs(uv.x - .25);
      float angle = acos(clamp(sun.z / max(.001, length(sun.xz)), -1., 1.)) / PI;
      vec2 lookup = vec2(sun.x < 0. ? uv.x : .5 - uv.x, uv.y);
      float threshold = texture2D(portraitMap, 2. * lookup).r;
      float soft = clamp(2. * max(footprint.x, .6 * footprint.y), .003, .055);
      float sweep = min(angle, .51) * (1. - smoothstep(.72, 1., angle));
      float shade = smoothstep(threshold - soft, threshold + soft, sweep);
      vec2 projected = local.xy + sun.xy * clamp(.123 - local.z, .003, .024);
      vec2 fringeUV = (vec2(.096, .14) + vec2(projected.x, -projected.y)) / vec2(.192, .144);
      float fringe = texture2D(portraitMap, fringeUV).g * smoothstep(.04, .55, sun.z);
      float shadow = max(shade, .32 * fringe * (1. - smoothstep(.218, .25, uv.y)));
      vec3 base = material.diffuseColor * warmth * vec3(.93, .735, .69);
      col = base * mix(vec3(1.), vec3(.92, .64, .61), shadow);
      col += .32 * bounce * rimLight * smoothstep(.11, .155, side);
      vec2 cheek = (vec2(side, uv.y) - vec2(.08, .333)) / vec2(.052, .026);
      float blush = exp(-dot(cheek, cheek)) * ${coat ? '.5' : '.92'};
      col *= vec3(1.) + vec3(.16, -.27, -.12) * blush;
      vec2 nose = (lookup - vec2(.255, .335)) / vec2(.0063, .0026);
      nose.x += .6 * nose.y;
      float noseShadow = (1. - smoothstep(.64, 1.23, length(nose))) * smoothstep(.04, .23, sweep);
      col *= 1. - vec3(.08, .43, .42) * noseShadow;
      vec2 tip = (uv - vec2(.25, .329)) / vec2(.0048, .0033);
      col += vec3(.26, .17, .115) * exp(-dot(tip, tip));
      float lips = 1. - smoothstep(.0, .03, length(vec2(side, 2. * (uv.y - .379))));
      col *= 1. - vec3(.14, .46, .39) * lips;
    } else if (${brow}) {
      col = vec3(.018, .012, .027) + material.diffuseColor.g * vec3(.32, .26, .33);
    } else if (uv.x < .5 && uv.y > .75) {
      vec2 iris = vec2(mod(uv.x, .25) - .125, uv.y - .875);
      float pixel = min(.06, max(footprint.x, footprint.y));
      float pin = length(iris + vec2(.021, .017));
      float catchlight = 1. - smoothstep(.005 + .29 * pixel, .011 + .62 * pixel, pin);
      vec3 glass = vec3(.064, .087, .158) * smoothstep(.003, .062, iris.y);
      col = min(vec3(.87), material.diffuseColor * 1.19 + glass);
      col = max(col, vec3(1.34, 1.29, 1.22) * catchlight * (1. + .21 * smoothstep(.009, .03, pixel)));
      col += vec3(.12, .105, .094) * (1. - smoothstep(.006, .023, pin));
      col += vec3(.72, .63, .49) * (1. - smoothstep(.001, .008, length(iris - vec2(.028, .025))));
    }`);
}

export function hairLight(coat: boolean) {
  return `
    float moonRim = smoothstep(.27, .95, edge) * smoothstep(-.2, .65, dot(normal, moonDir));
    vec3 silk = ramp(facing, 5./6.);
    vec3 fibre = axes[1] - normal * dot(axes[1], normal);
    vec3 halfWay = normalize(viewDir + key);
    float along = dot(fibre, halfWay);
    float flow = uv.x * ${coat ? '920.' : '580.'} + sin(uv.y * 39. + 28. * uv.x);
    float detail = 1. - smoothstep(.004, .014, footprint.x);
    float wisps = sin(flow) * detail;
    float lock = sin(flow * .27) * (1. - smoothstep(.011, .026, footprint.x));
    float crossing = local.y + .052 * abs(local.x) + .003 * lock + .0014 * wisps;
    crossing += .022 * along - .019 * dot(viewDir, axes[1]);
    float band = abs(crossing - ${coat ? '.137' : '.11'});
    float sheen = (1. - smoothstep(.001, .0085, band)) * (.56 + .3 * lock + .14 * wisps);
    sheen += .13 * (1. - smoothstep(.004, .024, band));
    float streaks = .12 + .88 * smoothstep(-.44, .8, facing);
    vec3 gloss = mix(vec3(.143, .19, .34), vec3(.29, .17, .29), lamp);
    col = col * .58 + vec3(.016, .015, .037) * silk * (1. + .24 * wisps + .3 * lock);
    col += gloss * sheen * streaks;
    col += vec3(.084, .14, .31) * moonRim + bounce * .59 * rimLight;
  `;
}
