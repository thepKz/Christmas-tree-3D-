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
      vec2 projected = local.xy + sun.xy * clamp((.128 - local.z) / max(.4, sun.z), .008, .019);
      vec2 fringeUV = (vec2(.096, .14) + vec2(projected.x, -projected.y)) / vec2(.192, .144);
      float fringe = texture2D(portraitMap, fringeUV).g * smoothstep(-.17, .54, sun.z);
      float shadow = max(shade, .86 * fringe * (1. - smoothstep(.231, .264, uv.y)));
      vec3 base = material.diffuseColor * warmth * vec3(.93, .735, .69);
      col = base * mix(vec3(1.), vec3(.92, .64, .61), shadow);
      col *= 1. - vec3(.038, .095, .082) * max(0., shadow - shade);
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

export function hairRegion(coat: boolean) {
  return coat ? 'uv.y < .25 && (uv.x < .125 || (uv.x < .25 && uv.y > .125))'
    : 'uv.x > .5 && (uv.y < .25 || (uv.x < .75 && uv.y < .5))';
}

export function hairLight(coat: boolean) {
  return `
    float fall = smoothstep(${coat ? '-.12, .073' : '.01, .29'}, -local.y);
    vec3 dome = vec3(local.x, max(0., local.y - .07), local.z + ${coat ? '.012' : '.081'} * fall);
    vec3 mass = axes * normalize(dome);
    float plane = mix(dot(mass, normalize(studioKey)), facing, .34 - .09 * fall);
    float root = smoothstep(${coat ? '.176, .228' : '.108, .142'}, local.y);
    float fibre = smoothstep(.007, .081, material.diffuseColor.b);
    float detail = 1. - smoothstep(.004, .018, footprint.x);
    float lock = sin(uv.x * ${coat ? '274.' : '152.'} + uv.y * 13.) * detail;
    vec3 tone = ramp(plane - .54 * root - .16 * fall + .058 * lock, 5./6.);
    col = tone * vec3(.031, .033, .059) * warmth * (.68 + .54 * fibre + .16 * lock);
    col += .28 * min(material.diffuseColor, vec3(.055, .061, .107));
    col += mix(vec3(.009, .006, .019), vec3(.021, .007, .014), lamp) * fall;

    float front = dot(mass, viewDir);
    vec3 tangent = axes[1] - mass * dot(axes[1], mass);
    float shift = dot(tangent, normalize(viewDir + key));
    float phase = local.x * ${coat ? '67.' : '93.'} + local.z * 43. + 1.7 * lock;
    float brush = sin(phase);
    float arc = ${coat ? '.119' : '.088'} + .028 * front - .014 * shift + .003 * lock;
    float stroke = local.y - arc + .002 * brush;
    float feather = clamp(.0016 * vViewPosition.z, .0016, .009);
    float width = .003 + .003 * brush + .002 * fibre;
    float band = 1. - smoothstep(width - feather, width + feather, abs(stroke));
    float glint = smoothstep(-.39, .29, brush + .46 * lock);
    float echo = 1. - smoothstep(.0005, .002 + feather, abs(stroke + .011 + .004 * lock));
    float silk = band * (.15 + .53 * glint + .2 * fibre) + .19 * echo * glint * detail;
    silk += (.06 + .18 * glint) * (1. - smoothstep(.004, .028, abs(stroke)));
    vec3 sheen = mix(${coat ? 'vec3(.13, .162, .231)' : 'vec3(.147, .158, .322)'}, vec3(.21, .146, .211), lamp);
    col += sheen * silk * (.24 + .76 * smoothstep(-.31, .78, plane));
    ${coat ? '' : `
    float wave = local.y + .18 + .034 * lock - .07 * front;
    col += mix(vec3(.009, .011, .025), vec3(.024, .011, .018), lamp)
      * (1. - smoothstep(.0, .109, abs(wave))) * smoothstep(-.34, .68, plane);`}
    float fresnel = 1. - min(1., abs(front));
    float moonRim = smoothstep(-.4, .55, dot(mass, moonDir));
    float rim = smoothstep(-.25, .68, dot(mass, kicker));
    col += (vec3(.084, .137, .26) * moonRim + .48 * bounce * rim) * fresnel * fresnel * mix(.16, 1., edge);
    if (!gl_FrontFacing) col *= vec3(.65, .64, .72);
  `;
}
