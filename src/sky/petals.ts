import { STAR_Y } from '../tree/profile';
import { instances, type Layers } from './layers';

export function petals(layers: Layers) {
  const start = { value: -100 };
  const veil = layers.add('Cánh hoa', instances([35, 67, 105][layers.tier]), 18, {
    depthTest: false,
    uniforms: { start },
    vertexShader: `
      uniform float start;
      varying vec2 local;
      varying float opacity, shade, rolling;
      void main() {
        float age = uTime - start;
        float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
        local = position.xy * 2.;
        if (gl_InstanceID == 0) {
          vec4 tip = projectionMatrix * viewMatrix * vec4(0.,${STAR_Y},0.,1.);
          opacity = smoothstep(45.,51.,age);
          float size = .35 + opacity * .77;
          gl_Position = vec4(tip.xy/tip.w + local * size / vec2(aspect,1.),0.,1.);
          shade = -1.;
          rolling = 0.;
          return;
        }
        vec3 seed = fract(float(gl_InstanceID) * vec3(.618034,.37657,.81749));
        float depth = seed.z * seed.z;
        float fall = age - 40.;
        float phase = fall * (.52 + seed.y) + seed.x * 35.;
        float life = fract(seed.y + fall * (.061 + depth * .058));
        vec2 centre = vec2(2.24 * seed.x - 1.12 + .105 * sin(phase * .63),1.14 - 2.28 * life);
        opacity = smoothstep(40.,43.,age) * fade(life,1.,.12) * (.53 + depth * .47);
        shade = seed.x;
        rolling = .16 + .84 * abs(cos(phase));
        float turn = phase * .77 + sin(phase);
        vec2 offset = mat2(cos(turn),sin(turn),-sin(turn),cos(turn)) * (local * vec2(rolling,1.));
        float size = .016 + depth * .067;
        gl_Position = vec4(centre + offset * size / vec2(aspect,1.),0.,1.);
      }`,
    fragmentShader: `
      varying vec2 local;
      varying float opacity, shade, rolling;
      void main() {
        float radius = length(local);
        if (shade < 0.) {
          vec2 crosshair = abs(local);
          float rays = exp(-220. * min(crosshair.x, crosshair.y)) + .42 * exp(-210. * abs(crosshair.x-crosshair.y));
          float glow = 1.3 * exp(-6. * radius) + 4.2 * rays * exp(-3.9 * radius);
          gl_FragColor = vec4(vec3(1.8,1.12,.46) * glow * opacity,1.);
          return;
        }
        vec2 petal = local * vec2(3.25,2.03);
        petal.x += .33 * petal.y * petal.y - .12;
        petal.y += .23 * exp(-19. * petal.x * petal.x) * smoothstep(.25,.85,petal.y);
        float edge = length(petal) - .2 * petal.y;
        float silk = (1. - smoothstep(.75,1.,edge)) * (.64 + .25 * petal.y + .23 * rolling);
        float vein = exp(-19. * abs(petal.x)) * max(0.,.9 - edge);
        vec3 tint = mix(vec3(1.7,.20,.29),vec3(1.9,1.07,.43),shade);
        gl_FragColor = vec4(opacity * (tint * (silk + .35 * exp(-5. * radius)) + vein),1.);
      }`,
  });
  veil.visible = false;
  return (origin: number, now: number) => {
    start.value = origin;
    veil.visible = origin >= 0 && now - origin >= 40;
  };
}
