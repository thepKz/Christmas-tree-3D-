import { Color, type ShaderMaterial } from 'three';

function relight(pass: ShaderMaterial, shading: string) {
  pass.fragmentShader = pass.fragmentShader
    .replace('material.shadingShift = shadingShiftFactor;', `$&
      vec3 moonDir = vec3(0.);
      #if NUM_DIR_LIGHTS > 0
        moonDir = directionalLights[0].direction;
      #endif
      vec3 snowBounce = mat3(viewMatrix) * vec3(-.58, .19, .62);
      vec3 studioKey = .6 * moonDir + snowBounce + .53 * normalize(vViewPosition);`)
    .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `$&
      studioKey += directLight.direction * min(2.2 * directLight.color.r, 2.);`)
    .replace('col += totalEmissiveRadiance;', `
      float facing = dot(normal, normalize(studioKey));
      vec3 tint = material.shadeColor / max(material.diffuseColor, vec3(.01));
      vec2 footprint = fwidth(uv);
      ${shading}
      $&`);
}

const coatFolds = `
      vec2 panel = vec2(abs(tile.x - .25), tile.y) * 512.;
      if (panel.y < 53.) {
        vec2 sleeve = vec2((51. - panel.y) / 24., (panel.x - 32.) / 86.);
        float armhole = (1. - smoothstep(.18, .31, sleeve.y)) * (1. - smoothstep(.52, .86, sleeve.x));
        shadow = max(shadow, max(armhole, sleeveFold(sleeve)));
        float fill = min(1.12, 1.42 * reflectedLight.directSpecular.g);
        col = mix(col, material.diffuseColor * fill, .72 * armhole);
      } else {
        float notch = tuck(panel, vec2(7., 66.), vec2(25., 72.), 1.2);
        float lapel = tuck(panel, vec2(24., 76.), vec2(2., 97.), 1.7);
        float tension = tuck(panel, vec2(36., 91.), vec2(13., 102.), 2.9);
        shadow = max(shadow, max(.6 * notch, max(.68 * lapel, .61 * tension)));
        float seam = 1. - smoothstep(.26, .395, material.diffuseColor.g);
        col *= 1. - .32 * seam;
        vec2 button = panel - (panel.y < 114. ? vec2(10.9, 103.6) :
          panel.y < 135. ? vec2(9.55, 125.5) : vec2(11., 145.35));
        float detail = 1. - smoothstep(.5, 1.9, 1024. * footprint.y);
        col *= 1. - .75 * detail * (1. - smoothstep(1.24, 1.72, length(button)));
        col += .12 * detail * (1. - smoothstep(.0, .66, length(button - vec2(.45, -.72))));
      }`;

const hoodieFolds = `
      vec2 panel = vec2(abs(tile.x - .25), tile.y) * 1024.;
      if (panel.y > 246.) {
        float hood = 1. - smoothstep(279., 296., panel.y + .32 * panel.x);
        float tuckIn = tuck(panel, vec2(96., 332.), vec2(32., 368.), 6.);
        float tuckOut = tuck(panel, vec2(95., 336.), vec2(50., 316.), 5.);
        shadow = max(shadow, max(.51 * hood, max(.77 * tuckIn, .55 * tuckOut)));
      } else if (panel.x > 101.) {
        vec2 sleeve = vec2((panel.x - 128.) / 60., (panel.y - 58.) / 158.);
        shadow = max(shadow, sleeveFold(sleeve));
      }`;

export function lightStudio(face: ShaderMaterial, body: ShaderMaterial, coat: boolean, male = false) {
  const fringeStart = male ? '.17' : '.205';
  const fringeEnd = male ? '.29' : '.256';
  const fringeWeight = male ? '.32' : '.86';
  const skinTint = male ? 'vec3(.9, .86, .8)' : 'vec3(.8, .73, .65)';
  const hair = coat ? 'uv.y < .25 && (uv.x < .125 || (uv.x < .25 && uv.y > .125))'
    : 'uv.x > .5 && (uv.y < .25 || (uv.x < .75 && uv.y < .5))';
  relight(face, `
    if (uv.x < .5 && uv.y < .5) {
      float side = abs(uv.x - .25);
      float fringe = 1. - smoothstep(${fringeStart}, ${fringeEnd}, uv.y - .048 * smoothstep(.055, .13, side)
        - .038 * (1. - smoothstep(.0, .044, side)));
      ${coat ? `float roots = (1. - smoothstep(.165, .202, uv.y)) * (1. - smoothstep(.07, .12, side));
      col *= mix(vec3(1.), vec3(.006, .009, .023), roots);` : ''}
      float jaw = smoothstep(.391, .441, uv.y + .25 * side);
      float shade = 1. - getShading(.36 * facing, 1., -.069);
      shade *= .28 + .72 * smoothstep(.015, .052, side);
      vec3 peach = clamp(tint * ${skinTint}, .38, .76);
      col *= mix(vec3(1.), peach, max(max(jaw, ${fringeWeight} * fringe), .9 * shade));
      vec2 cheek = vec2((side - .082) / .059, (uv.y - .324) / .026);
      float blush = exp(-dot(cheek, cheek)) * ${coat ? '.38' : '1.'};
      col *= vec3(1.) + vec3(.14, -.31, -.185) * blush;
    } else if (uv.x < .5 && uv.y > .75) {
      vec2 iris = vec2(mod(uv.x, .25) - .125, uv.y - .875);
      float pixel = min(.06, max(footprint.x, footprint.y));
      float pin = 1. - smoothstep(.004, .011 + .82 * pixel, length(iris + vec2(.016, .016)));
      float catchlight = pin * (1. - .65 * smoothstep(.009, .032, pixel));
      col = col * 1.21 + vec3(.041, .05, .081) * smoothstep(.005, .065, iris.y);
      col = mix(col, vec3(.98, .94, 1.), .9 * catchlight);
    }`);

  body.uniforms.garmentDye = { value: new Color(0) };
  body.fragmentShader = `
    uniform vec3 garmentDye;
    float tuck(vec2 point, vec2 root, vec2 tip, float width) {
      vec2 axis = tip - root;
      float along = clamp(dot(point - root, axis) / dot(axis, axis), 0., 1.);
      float taper = 4. * along * (1. - along);
      float dist = length(point - root - along * axis);
      return taper * (1. - smoothstep(.12 * width, width * (.2 + taper), dist));
    }
    float sleeveFold(vec2 sleeve) {
      float inside = 1. - smoothstep(.0, .38, sleeve.x);
      float elbow = tuck(sleeve, vec2(.03, .38), vec2(.83, .5), .052);
      float gather = tuck(sleeve, vec2(.11, .57), vec2(.63, .46), .035);
      return max(inside * smoothstep(.02, .25, sleeve.y), max(.75 * elbow, .62 * gather));
    }
  ` + body.fragmentShader;
  relight(body, `
    vec2 tile = ${coat ? '2. * uv - vec2(0., 1.)' : 'uv'};
    if (abs(tile.x - .25) < .08 && tile.y > .5 && tile.y < .61) {
      float chin = 1. - smoothstep(.536, .559, tile.y + .25 * abs(tile.x - .25));
      float shade = 1. - getShading(.6 * facing, 1., -.13);
      vec3 peach = clamp(tint * vec3(.67, .66, .62), .38, .76);
      col *= mix(vec3(1.), peach, max(chin, .8 * shade));
    } else if (tile.x < .5 && tile.y > 0. && tile.y < .5) {
      float shadow = 1. - getShading(.77 * facing, 1., -.425);
      ${coat ? coatFolds : hoodieFolds}
      vec3 fold = clamp(tint * vec3(.65, .59, .56), .34, .68);
      col *= mix(vec3(1.06), fold, shadow);
      if (garmentDye.r > 0.) {
        float thread = col.r * ${coat ? '.92' : '1.12'};
        col = thread * garmentDye;
      }
    }${coat ? ` else if (uv.x < .25 && uv.y > .25 && uv.y < .5) {
      float collar = smoothstep(.29, .314, uv.y);
      col *= mix(.56, 1.35, collar * smoothstep(-.24, .5, facing));
    }` : ''} else if (${hair}) {
      #if NUM_DIR_LIGHTS > 0
      float edge = 1. - smoothstep(.08, .7, dot(normal, viewDir));
      float moonRim = edge * smoothstep(-.34, .33, dot(normal, moonDir));
      col += vec3(.029, .052, .128) * moonRim * min(1., directionalLights[0].color.b);
      #endif
    }`);
}
