import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Layers } from './layers';

export function snowLights(ctx: Ctx, layers: Layers) {
  const anchor = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const pull = { value: 0 };
  const count = layers.tier === 1 ? 88 : 144;
  const seeds = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    seeds[3 * index] = index * 2.399963;
    seeds[3 * index + 1] = (index * .41421356) % 1;
    seeds[3 * index + 2] = (index * .75487766) % 1;
  }
  const swarm = new THREE.BufferGeometry();
  swarm.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const lights = layers.add('Đom đóm tuyết', swarm, .12, {
    uniforms: { anchor: { value: anchor }, pull },
    vertexShader: `
      uniform vec3 anchor;
      uniform float pull;
      varying vec4 glow;
      void main() {
        float phase = position.x;
        float seed = position.y;
        float drift = uTime * (.39 + .22 * seed);
        float angle = phase + .34 * sin(drift) + drift * .23;
        float cycle = fract(position.z + uTime * (.025 + .018 * seed));
        float radius = 3.28 + 2.35 * seed + .41 * sin(phase + drift) - cycle * 1.6;
        vec3 home = vec3(cos(angle) * radius, .22 + 5.95 * cycle * cycle, sin(angle) * radius);
        float sweep = smoothstep(.42 * seed,.86 + .42 * seed,pull) * step(seed,.285);
        float orbit = phase + drift * .56;
        vec3 close = anchor + vec3(cos(orbit) * (1.26 - seed),
          .36 + 1.88 * position.z + .22 * sin(phase + drift * 1.7), sin(orbit) * (.74 + seed));
        vec3 mote = mix(home,close,sweep);
        mote.y += .9 * sin(3.14159 * sweep) + .12 * sin(phase + drift * 1.8);
        vec4 eye = viewMatrix * vec4(mote,1.);
        vec4 face = viewMatrix * vec4(anchor + vec3(0.,1.52,0.),1.);
        float clearance = length(face.xy - eye.xy * face.z / min(eye.z,-.01));
        float veil = mix(1.,smoothstep(.23,.52,clearance),pull);
        float distanceFade = smoothstep(.58,1.62,-eye.z) * (1. - smoothstep(17.,33.,-eye.z));
        float pulse = .5 + .5 * sin(phase * 4. + drift * 4.4);
        float fadeIn = mix(fade(cycle,1.,.135),1.,sweep);
        vec3 tint = mix(vec3(1.,.49,.11), vec3(.38,.89,1.), smoothstep(.65,.81,fract(phase)));
        glow = vec4(tint, distanceFade * veil * fadeIn * (.24 + .87 * pulse * pulse) * uReveal);
        gl_PointSize = clamp((.082 + .055 * pulse) * pixels * projectionMatrix[1][1] / max(1.,-eye.z), 6., 48.);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec4 glow;
      void main() {
        vec2 point = gl_PointCoord * 2. - 1.;
        vec2 square = point * point;
        float radius = square.x + square.y;
        float flare = exp(-272. * min(square.x,square.y) - 8. * radius);
        float core = exp(-83. * radius);
        vec3 light = glow.rgb * (.58 * flare + 3.8 * core + .42 * exp(-5. * radius)) + .76 * core;
        gl_FragColor = vec4(light,glow.a);
      }`,
  }, true);
  let since = -1;
  function update(now: number, dt: number, exploring: boolean) {
    const player = ctx.player;
    lights.visible = !layers.still.value && ctx.uniforms.uReveal.value > 0 && ctx.camera.position.lengthSq() < 40 * 40;
    if (!exploring || !lights.visible || !player?.active) {
      since = -1;
      pull.value = 0;
      return;
    }
    const feet = player.position;
    const near = feet.x * feet.x + feet.z * feet.z < 12 * 12;
    if (since < 0 || !near || previous.distanceToSquared(feet) > .018 ** 2) {
      previous.copy(feet);
      since = now;
    }
    const rest = near && now - since > .55;
    if (rest) anchor.lerp(feet, pull.value < .02 ? 1 : 1 - Math.exp(-3 * dt));
    pull.value = THREE.MathUtils.clamp(pull.value + dt * (rest ? .36 : -.87), 0, 1);
  }
  return update;
}
