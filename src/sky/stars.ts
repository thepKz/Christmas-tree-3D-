import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { STAR_TIP } from '../tree/profile';
import { heart } from './fireworks';
import { instances, type Layers } from './layers';

export function starSigns(ctx: Ctx, layers: Layers, moon: THREE.Vector3) {
  const count = [16, 22, 28][layers.tier];
  const segments = instances(count);
  const points = Array.from({ length: count }, (_, index) => heart(index / count));
  const links = points.flatMap((point, index) => [...point, ...points[(index + 1) % count]]);
  segments.setAttribute('link', new THREE.InstancedBufferAttribute(new Float32Array(links), 4));
  const frame = new THREE.Matrix3();
  const field = new THREE.Vector2();
  const birth = { value: -100 };
  const meteor = { value: false };
  const sequence = { value: false };
  const trail = new THREE.Vector4();
  const crown = new THREE.Vector3();
  const stars = layers.add('Chòm sao', segments, -1.8, {
    uniforms: { frame: { value: frame }, field: { value: field }, birth, meteor, sequence, trail: { value: trail }, crown: { value: crown } },
    vertexShader: `
      uniform float birth;
      uniform bool meteor, sequence;
      uniform mat3 frame;
      uniform vec2 field;
      uniform vec4 trail;
      uniform vec3 crown;
      attribute vec4 link;
      varying vec2 offset;
      varying float span, brightness, line;
      vec2 form(vec2 target, float age) {
        vec2 scatter = .13 * sin(target.yx * vec2(34.,78.));
        float join = still || sequence ? 1. : smoothstep(.16, 2.4, age - .17 * target.y);
        float delta = age - (sequence ? 4.8 : 2.74);
        float pulse = still ? 1. : 1. + .053 * exp(-16. * delta * delta);
        if (crown.z > 0.) return crown.xy + crown.z * (target * pulse + scatter * 9. * (1.-join));
        return field * vec2(.84,.824) + target * min(field.x*.22,field.y*.14) * pulse + scatter * (1.-join);
      }
      void main() {
        float age = uTime - birth;
        vec2 head, tail;
        if (meteor) {
          head = trail.xy;
          tail = trail.zw;
          brightness = fade(age,2.4,.3) * (.96 + .14 * sin(age * 14.));
          line = brightness;
        } else {
          head = form(link.xy,age);
          tail = form(link.zw,age);
          float pulse = still ? .9 : .83 + .23 * sin(4. * age + float(gl_InstanceID) * 7.);
          brightness = fade(age,7.4,1.15) * pulse;
          line = brightness * (still ? 1. : smoothstep(1.45,2.6,age));
          if (sequence && !still) {
            float ignition = age - float(gl_InstanceID) * ${4.2 / count};
            float spark = max(0., ignition - .12);
            brightness = (pulse + 2.1 * exp(-6. * spark)) * smoothstep(0.,.18,ignition);
            line = .85 * smoothstep(.08,.38,ignition);
          }
        }
        vec2 axis = normalize(tail - head + vec2(.000001));
        float pixel = 2. * field.y / max(pixels,1.);
        float unit = crown.z > 0. ? pixel * clamp(crown.z / (.18 * field.y),.57,1.3) : max(.00115,pixel);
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
          float dust = sin(1.71 * offset.x + 3. * offset.y) * sin(.69 * offset.x - offset.y);
          thread = meteor ? taper * taper * (3.7 * exp(-side) + .34 * exp(-.057*side))
            + taper * smoothstep(.79,1.,dust) * exp(-.04*side) : .34 * exp(-1.7*side);
        }
        vec3 tint = meteor ? mix(vec3(1.,.85,.54),vec3(.24,.66,1.),smoothstep(0.,17.,offset.x)) : vec3(1.,.72,.38);
        gl_FragColor = vec4(tint * (star * brightness + line * thread),1.);
      }`,
  });
  let next = Infinity;
  let finale = false;
  let pass = 0;
  let descent = 0;
  let hugUntil = -1;
  const eye = new THREE.Vector3();
  function start(phase: BusEvents['story:phase']['phase'], now: number) {
    finale = phase === 'finale';
    sequence.value = finale;
    next = finale ? now : phase === 'explore' ? now + 4.5 : Infinity;
    birth.value = -100;
    pass = 0;
    hugUntil = -1;
    crown.set(0, 0, 0);
    stars.visible = false;
  }
  function hug(now: number) {
    hugUntil = now + 35;
  }
  function overTree(now: number) {
    const camera = ctx.camera;
    eye.set(0, STAR_TIP, 0).applyMatrix4(camera.matrixWorldInverse);
    if (eye.z >= 0) return false;
    const height = 1 / camera.projectionMatrix.elements[5];
    const width = height * camera.aspect;
    const horizontal = eye.x / -eye.z;
    const top = eye.y / -eye.z;
    const radius = finale ? .245 * height : THREE.MathUtils.clamp(1.08 / -eye.z, .172 * height, .34 * height);
    const size = Math.min(radius, .32 * width, (height - top) * .39);
    if (size < .058 * height || Math.abs(horizontal) + size > width || top < -height) return false;
    if (!finale && !crown.z) birth.value = now;
    frame.setFromMatrix4(camera.matrixWorld);
    field.set(width, height);
    crown.set(horizontal, top + 1.35 * size, size);
    meteor.value = false;
    segments.instanceCount = count;
    if (!finale) next = Math.max(next, birth.value + 9);
    return true;
  }
  function update(now: number, exploring: boolean, wait: boolean, elapsed: number) {
    if (finale) {
      birth.value = layers.still.value ? now - 4 : next;
      stars.visible = elapsed >= 0 && (layers.still.value ? elapsed < 5 : now >= next && elapsed < 15) && overTree(now);
      return;
    }
    if (!exploring) {
      stars.visible = false;
      return;
    }
    if (now < hugUntil && (!stars.visible || !meteor.value) && overTree(now)) {
      stars.visible = now - birth.value < 7.4;
      if (!stars.visible) hugUntil = -1;
      return;
    }
    if (crown.z || layers.still.value) {
      crown.z = 0;
      stars.visible = false;
      birth.value = -100;
      return;
    }
    if (wait) next = Math.max(next, now + .65);
    if (now >= next) {
      meteor.value = true;
      segments.instanceCount = 1;
      birth.value = now;
      frame.setFromMatrix4(ctx.camera.matrixWorld);
      const half = 1 / ctx.camera.projectionMatrix.elements[5];
      eye.copy(moon).transformDirection(ctx.camera.matrixWorldInverse);
      const side = eye.z > -.7 ? (pass % 2 ? -1 : 1) : eye.x < 0 ? 1 : -1;
      field.set(half * Math.min(ctx.camera.aspect, 1.85) * side, half);
      descent = .27 + .034 * (pass % 3);
      next = now + 16 + 1.35 * (pass % 3);
      pass++;
    }
    const age = now - birth.value;
    stars.visible = age < 2.4;
    if (stars.visible && meteor.value) {
      const head = Math.min(1, age / 1.92);
      const tail = Math.max(0, (age - .48) / 1.92);
      trail.set(field.x * (.88 - .71 * head), field.y * (.89 - descent * head),
        field.x * (.88 - .71 * tail), field.y * (.89 - descent * tail));
    }
  }
  function hit(event: PointerEvent) {
    if (!stars.visible || !meteor.value || layers.still.value) return false;
    const bounds = ctx.canvas.getBoundingClientRect();
    const camera = ctx.camera;
    eye.set(trail.x, trail.y, -1).applyMatrix3(frame).transformDirection(camera.matrixWorldInverse);
    if (eye.z >= 0) return false;
    eye.applyMatrix4(camera.projectionMatrix);
    const offsetX = event.clientX - bounds.left - (eye.x + 1) * bounds.width * .5;
    const offsetY = event.clientY - bounds.top - (1 - eye.y) * bounds.height * .5;
    const headX = eye.x, headY = eye.y;
    eye.set(trail.z, trail.w, -1).applyMatrix3(frame).transformDirection(camera.matrixWorldInverse);
    if (eye.z >= 0) return false;
    eye.applyMatrix4(camera.projectionMatrix);
    const dx = (eye.x - headX) * bounds.width * .5, dy = (headY - eye.y) * bounds.height * .5;
    const along = THREE.MathUtils.clamp((offsetX * dx + offsetY * dy) / Math.max(1, dx * dx + dy * dy), 0, 1);
    return Math.hypot(offsetX - along * dx, offsetY - along * dy) <= 24;
  }
  function catchStar() {
    birth.value = -100;
    stars.visible = false;
  }
  return { start, update, hit, catchStar, hug };
}
