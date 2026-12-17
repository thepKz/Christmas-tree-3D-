import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { heart } from './fireworks';
import { instances, type Layers } from './layers';

export function starSigns(ctx: Ctx, layers: Layers) {
  const count = [16, 22, 28][layers.tier];
  const segments = instances(count + 1);
  const points = Array.from({ length: count }, (_, index) => heart(index / count));
  const links = points.flatMap((point, index) => [...point, ...points[(index + 1) % count]]);
  links.push(.95, .956, .06, .517);
  segments.setAttribute('link', new THREE.InstancedBufferAttribute(new Float32Array(links), 4));
  const frame = new THREE.Matrix3();
  const field = new THREE.Vector2();
  const birth = { value: -100 };
  const meteor = { value: false };
  const stars = layers.add('Chòm sao', segments, -1.8, {
    uniforms: { frame: { value: frame }, field: { value: field }, birth, meteor },
    vertexShader: `
      uniform float birth;
      uniform bool meteor;
      uniform mat3 frame;
      uniform vec2 field;
      attribute vec4 link;
      varying vec2 offset;
      varying float span, brightness, line;
      vec2 form(vec2 target, float age) {
        vec2 scatter = .13 * sin(target.yx * vec2(34.,78.));
        float join = still ? 1. : smoothstep(.16, 2.4, age - .17 * target.y);
        float pulse = still ? 1. : 1. + .053 * exp(-16. * (age-2.74)*(age-2.74));
        return field * vec2(.84,.824) + target * min(field.x*.22,field.y*.14) * pulse + scatter * (1.-join);
      }
      void main() {
        if ((gl_InstanceID == ${count}) != meteor) { gl_Position = vec4(2.,2.,2.,1.); return; }
        float age = uTime - birth;
        vec2 head, tail;
        if (meteor) {
          head = field * mix(link.xy,link.zw,min(1.,age/.65));
          tail = field * mix(link.xy,link.zw,max(0.,(age-.25)/.65));
          brightness = fade(age,.9,.22);
          line = brightness;
        } else {
          head = form(link.xy,age);
          tail = form(link.zw,age);
          float pulse = still ? .9 : .83 + .23 * sin(4. * age + float(gl_InstanceID) * 7.);
          brightness = fade(age,7.4,1.15) * pulse;
          line = brightness * (still ? 1. : smoothstep(1.45,2.6,age));
        }
        vec2 axis = normalize(tail - head + vec2(.000001));
        float unit = max(.00115, 2. * field.y / max(pixels, 1.));
        span = length(tail-head)/unit;
        offset = vec2(mix(-12.,span+12.,uv.x), 24. * position.y);
        vec2 point = head + unit * mat2(axis, vec2(-axis.y,axis.x)) * offset;
        gl_Position = distant(frame * vec3(point,-1.));
      }`,
    fragmentShader: `
      uniform bool meteor;
      varying vec2 offset;
      varying float span, brightness, line;
      void main() {
        float radius = dot(offset,offset);
        float glint = exp(-.038*radius) * (.23 + exp(-2. * min(offset.x*offset.x,offset.y*offset.y)));
        float star = meteor ? 8.2 * exp(-.25*radius) + 2.2 * glint : 4.2 * exp(-.55*radius) + .69 * glint;
        float thread = 0.;
        if (offset.x >= 0. && offset.x <= span) {
          float taper = 1. - offset.x / max(span,1.);
          float side = offset.y * offset.y;
          thread = meteor ? taper * taper * (3.7 * exp(-side) + .34 * exp(-.057*side)) : .34 * exp(-1.7*side);
        }
        vec3 tint = meteor ? mix(vec3(1.,.85,.54),vec3(.24,.66,1.),smoothstep(0.,17.,offset.x)) : vec3(1.,.72,.38);
        gl_FragColor = vec4(tint * (star * brightness + line * thread),1.);
      }`,
  });
  let next = Infinity;
  let finale = false;
  function start(phase: BusEvents['story:phase']['phase'], now: number) {
    finale = phase === 'finale';
    next = finale ? now + (layers.still.value ? .15 : 7.85) : phase === 'explore' ? now + 16 : Infinity;
    birth.value = -100;
  }
  function update(now: number, exploring: boolean, wait: boolean) {
    if (!finale && (!exploring || layers.still.value)) {
      stars.visible = false;
      return;
    }
    if (wait && !finale) next = Math.max(next, now + 1.7);
    if (now >= next) {
      meteor.value = !finale;
      birth.value = now;
      frame.setFromMatrix4(ctx.camera.matrixWorld);
      const half = Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov * .5));
      field.set(half * Math.min(ctx.camera.aspect, meteor.value ? 1.6 : 1.15), half);
      next = finale ? Infinity : now + 52;
    }
    stars.visible = now - birth.value < (finale ? 7.4 : .9);
  }
  return { start, update };
}
