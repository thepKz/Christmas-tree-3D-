import { Color, type Matrix4, type ShaderMaterial } from 'three';
import { hairLight, hairRegion, lightFace, relight } from './anime';
import { toonRamps } from './animeMaps';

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
        col *= 1. - .91 * detail * (1. - smoothstep(1.24, 1.72, length(button)));
        col += .18 * detail * (1. - smoothstep(.0, .66, length(button - vec2(.45, -.72))));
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

export function lightStudio(face: ShaderMaterial, body: ShaderMaterial, coat: boolean, frame: Matrix4) {
  const hair = hairRegion(coat);
  const ramps = toonRamps();
  lightFace(face, frame, ramps, coat);

  body.vertexShader = 'uniform mat4 portraitFrame;\n' + body.vertexShader;
  if (!coat) {
    body.vertexShader = body.vertexShader.replace('#include <skinning_vertex>', `$&
      if (uv.x > .5 && uv.x < .75 && uv.y < .5 && position.y < 1.45 && position.z < -.04) {
        vec3 axis = modelMatrix[2].xyz;
        float lean = dot(portraitFrame[3].xyz - modelMatrix[3].xyz, axis) / dot(axis, axis);
        float stride = smoothstep(-.016, .042, lean);
        float tail = 1. - smoothstep(mix(1.19, 1.31, stride), 1.45, position.y);
        float shoulder = smoothstep(.055, .172, abs(transformed.x));
        float clearance = .126 + .026 * stride + (.034 + .076 * stride) * shoulder;
        transformed.x *= 1. - .19 * tail * shoulder;
        transformed.z -= tail * max(0., transformed.z + clearance);
      }`);
  }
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
  relight(body, frame, ramps, `
    vec2 tile = ${coat ? '2. * uv - vec2(0., 1.)' : 'uv'};
    if (abs(tile.x - .25) < .08 && tile.y > .5 && tile.y < .61) {
      float chin = 1. - smoothstep(.536, .559, tile.y + .25 * abs(tile.x - .25));
      col = mix(material.diffuseColor * warmth, col, .37) * ramp(min(facing, 1. - 1.6 * chin), 1./6.);
    } else if (tile.x < .5 && tile.y > 0. && tile.y < .5) {
      col = mix(material.diffuseColor * warmth, col, .54);
      float shadow = 0.;
      ${coat ? coatFolds : hoodieFolds}
      col *= mix(ramp(facing, .5), ramp(-.62, .5), shadow);
      col += bounce * rimLight * .68;
      if (garmentDye.r > 0.) {
        float thread = col.r * ${coat ? '.92' : '1.12'};
        col = thread * garmentDye;
      }
    }${coat ? ` else if (uv.x < .25 && uv.y > .25 && uv.y < .5) {
      float collar = smoothstep(.29, .314, uv.y);
      col *= mix(.56, 1.35, collar * smoothstep(-.24, .5, facing));
    }` : ''} else if (${hair}) {
      ${hairLight(coat)}
    }`);
}
