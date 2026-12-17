import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Layers } from './layers';
import type { moonFlight } from './flight';

export function aurora(layers: Layers, moon: ReturnType<typeof moonFlight>['passage']) {
  const beatAt = { value: -100 };
  const accent = { value: 0 };
  const curtain = new THREE.PlaneGeometry(1, 1, [192, 320, 448][layers.tier], 1);
  const sky = layers.tier ? mergeGeometries([curtain, new THREE.PlaneGeometry().translate(0, 0, 1)]) : curtain;
  layers.add('Lụa cực quang', sky, -2, {
    defines: layers.tier ? { MOON_SHAFTS: 1 } : {},
    uniforms: { moonDirection: moon.moonDirection, moonRadius: moon.moonRadius, beatAt, accent },
    vertexShader: `
      uniform float beatAt, accent, moonRadius;
      uniform vec3 moonDirection;
      varying vec2 silk;
      varying float light;
      varying vec3 direction;
      void main() {
        #ifdef MOON_SHAFTS
          if (position.z > .5) {
            vec3 right = normalize(cross(moonDirection,vec3(0.,1.,0.)));
            vec3 up = cross(right,moonDirection);
            silk = uv * vec2(8.,9.) - vec2(4.,6.35);
            direction = moonDirection + moonRadius * (silk.x * right + silk.y * up);
            light = -1.;
            gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * direction * 10.,1.);
            return;
          }
        #endif
        float angle = uv.x * 6.2831853;
        float drift = still ? 0. : uTime * (.126 + uWind * .05);
        float curl = sin(4. * angle - drift + 1.5 * sin(3. * angle + drift * .71));
        float fold = sin(11. * angle + drift + 1.42 * curl);
        float breath = .5 + .5 * sin(drift * 4.75 + angle * 2. - curl);
        float age = uTime - beatAt;
        float beat = still ? 0. : accent * smoothstep(0.,.13,age) * exp(-3.5 * max(0.,age-.13));
        float base = .205 + .038 * curl + .026 * fold + .021 * breath + .007 * beat;
        direction = vec3(sin(angle), base + (uv.y - .14) * (.21 + breath * .078), -cos(angle));
        silk = vec2(angle + .044 * fold + .04 * drift, uv.y);
        light = (.34 + .66 * uReveal) * (.31 + .82 * breath + .67 * beat) * (.72 + .28 * fold);
        gl_Position = distant(direction);
      }`,
    fragmentShader: `
      uniform float moonRadius, uTime, uReveal;
      uniform bool still;
      uniform vec3 moonDirection;
      varying vec2 silk;
      varying float light;
      varying vec3 direction;
      void main() {
        #ifdef MOON_SHAFTS
          if (light < 0.) {
            float radius = length(silk);
            float drift = still ? 0. : .19 * uTime;
            float angle = silk.x / max(.7,-silk.y) + .044 * sin(drift);
            float comb = .5 + .5 * sin(24. * angle + sin(34. * angle + drift));
            float beam = .66 * exp(-55. * (angle-.42)*(angle-.42)) + .4 * exp(-31. * (angle+.31)*(angle+.31));
            beam += exp(-106. * (angle-.08)*(angle-.08));
            float shafts = beam * (.38 + .62 * comb) * smoothstep(.3,1.2,-silk.y) * (1. - smoothstep(1.35,6.3,radius));
            float rim = exp(-3.8 * abs(radius-1.09)) + .36 * exp(-9. * abs(radius-1.65));
            vec3 glow = vec3(.063,.088,.15) * rim + vec3(.046,.079,.123) * shafts;
            gl_FragColor = vec4(glow,smoothstep(.98,1.13,radius) * (.35 + .65 * uReveal));
            return;
          }
        #endif
        float longitude = silk.x + silk.y * .047;
        float ribs = .5 + .5 * sin(109. * longitude + 2.3 * sin(41. * longitude));
        float lace = .5 + .5 * sin(279. * longitude + 1.6 * sin(67. * longitude));
        float height = silk.y - .14 + .014 * ribs;
        float front = smoothstep(-.105,.01,height) * exp(-5.4 * abs(height));
        float seam = exp(-32. * abs(height)) * (.45 + .55 * lace);
        float threads = (.59 + .42 * ribs + .23 * lace) * (1. - smoothstep(.52,.85,height));
        vec3 tint = mix(vec3(.018,.295,.217),vec3(.225,.031,.39),smoothstep(-.02,.29,height));
        float clearance = distance(normalize(direction),moonDirection) / moonRadius;
        vec3 glow = tint * front * threads + vec3(.069,.23,.184) * seam;
        gl_FragColor = vec4(glow, light * smoothstep(1.05,2.35,clearance));
      }`,
  });
  return (now: number, beat: number) => {
    beatAt.value = now;
    accent.value = beat === 0 ? 1 : .58;
  };
}
