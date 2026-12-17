import * as THREE from 'three';
import type { Ctx } from '../types';
import { randomSequence, type Landscape } from './assets';

function firmament(ctx: Ctx, maps: Landscape, moonDirection: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    name: 'Polar night', side: THREE.BackSide, depthWrite: false,
    uniforms: {
      ...ctx.uniforms, lunar: { value: maps.moon }, galaxy: { value: maps.dust }, noiseMap: { value: maps.wind },
      moonDirection: { value: moonDirection }, capture: { value: 0 },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }`,
    fragmentShader: `
      uniform float uTime, uWind, uReveal, capture;
      uniform vec3 moonDirection;
      uniform sampler2D lunar, galaxy, noiseMap;
      varying vec3 direction;

      vec3 aurora(vec3 ray) {
        float longitude = atan(ray.x, -ray.z) * .15915494;
        float drift = uTime * (.003 + .002 * uWind);
        vec2 folds = texture2D(noiseMap, vec2(2. * longitude + drift, .43 + .15 * ray.y)).rg - .5;
        float curve = longitude * 6. + folds.x * .055 + .03 * ray.y - drift;
        vec2 ribs = texture2D(noiseMap, vec2(curve, .63 + .08 * ray.y + drift)).rg;
        float base = .195 + .26 * folds.x + .048 * folds.y + .03 * ribs.x;
        float height = ray.y - base;
        float trailing = height - .046 + folds.x * .12 + .04 * ribs.x;
        float front = smoothstep(-.019, .012, height) * exp(-13. * max(height, 0.));
        float back = smoothstep(-.04, .01, trailing) * exp(-9. * max(trailing, 0.));
        vec3 mint = mix(vec3(.016,.25,.174), vec3(.08,.137,.26), smoothstep(.01,.11,height));
        vec3 veils = mint * front + vec3(.105,.039,.175) * back;
        return veils * (.32 + ribs.y * .72) * (.54 + ribs.x) * (.73 + .27 * uReveal);
      }

      void main() {
        vec3 ray = normalize(direction);
        vec3 sky = mix(vec3(.058,.114,.204), vec3(.0034,.0096,.0296), smoothstep(-.04,.36,ray.y));
        vec2 band = vec2(.5 + (ray.x - .27) * .68, .5 + (ray.y - .36 * ray.x + .152 * ray.z) * 1.42);
        vec3 dust = texture2D(galaxy, band).rgb;
        sky += (dust * .38 + sqrt(dust) * .065) * smoothstep(.25,.92,-ray.z);
        sky += aurora(ray) * smoothstep(.025,.145,ray.y) * (1. - smoothstep(.4,.66,ray.y));
        vec3 offset = ray - moonDirection;
        float distanceSq = dot(offset, offset);
        vec3 axis = normalize(cross(moonDirection,vec3(0.,1.,0.)));
        vec2 disk = vec2(dot(offset,axis),dot(offset,cross(axis,moonDirection))) / .033;
        float maria = texture2D(lunar, .5 + .49 * disk).r;
        float disc = 1. - smoothstep(.00099, .00110, distanceSq);
        vec3 glow = vec3(.51,.71,1.) * (.16 * exp(-57.*distanceSq) + .40 * exp(-713.*distanceSq));
        vec3 moon = vec3(.86,.96,1.12) * (.14 + 2.89 * maria * maria) * (1. + capture * 12.);
        sky = mix(sky + glow, moon, disc);
        vec3 ground = vec3(.095,.144,.235) + capture * vec3(.14,.15,.17);
        gl_FragColor = vec4(mix(ground, sky * (1. + capture), smoothstep(-.08,.015,ray.y)), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), material);
  dome.frustumCulled = false;
  dome.renderOrder = 99;
  return dome;
}

function stars(ctx: Ctx, moonDirection: THREE.Vector3) {
  const random = randomSequence(24012);
  const positions = [];
  const count = [3500, 6700, 10500][ctx.quality.tier];
  for (let index = 0; index < count; index++) {
    const angle = random() * Math.PI * 2;
    const height = .04 + .96 * Math.pow(random(), 1.32);
    const radius = Math.sqrt(1 - height * height);
    const point = new THREE.Vector3(radius * Math.cos(angle), height, radius * Math.sin(angle));
    if (point.distanceToSquared(moonDirection) > .00155) positions.push(...point.toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    name: 'Scintillation', uniforms: ctx.uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      varying vec3 light;
      void main() {
        float phase = dot(position,vec3(361.1,317.7,571.3));
        float power = pow(fract(phase), 7.);
        float twinkle = .78 + .22 * sin(phase + uTime * (1.15 + fract(phase * 21.) * 2.));
        vec3 tint = mix(vec3(.52,.71,1.),vec3(1.,.84,.66),fract(phase*17.));
        light = tint * (.31 + 2.12*power) * twinkle * smoothstep(.08,.25,position.y);
        gl_PointSize = 1.3 + power * 2.25;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position,1.)).xyww;
      }`,
    fragmentShader: `
      varying vec3 light;
      void main() {
        vec2 delta = gl_PointCoord - .5;
        gl_FragColor = vec4(light, exp(-15. * dot(delta,delta)));
      }`,
  });
  const result = new THREE.Points(geometry, material);
  result.frustumCulled = false;
  result.renderOrder = -2;
  return result;
}

export function sky(ctx: Ctx, group: THREE.Group, maps: Landscape) {
  const direction = new THREE.Vector3(ctx.camera.aspect < .8 ? -.114 : -.258, .25, -1).normalize();
  const dome = firmament(ctx, maps, direction);
  const captureScene = new THREE.Scene();
  captureScene.add(dome);
  const generator = new THREE.PMREMGenerator(ctx.renderer);
  dome.material.uniforms.capture.value = 1;
  const reflection = generator.fromScene(captureScene, 0, .05, 400);
  generator.dispose();
  dome.material.uniforms.capture.value = 0;
  const moon = new THREE.DirectionalLight('#bdd6ff', 1.28);
  moon.position.copy(direction).setY(.87);
  const fill = new THREE.HemisphereLight('#b3cbff', '#809bc1', 1.04);
  maps.ridge.repeat.x = 5;
  maps.ridge.offset.x = -.17;
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(76, 76, 22, 96, 1, true),
    new THREE.MeshBasicMaterial({ map: maps.ridge, side: THREE.BackSide, alphaTest: .42, fog: false }));
  ridge.position.y = 7;
  ridge.renderOrder = 98;
  maps.spruce.repeat.x = 9;
  maps.spruce.offset.x = .08;
  const distantFirs = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 11, 88, 1, true),
    new THREE.MeshBasicMaterial({ map: maps.spruce, side: THREE.BackSide, alphaTest: .44, fog: false }));
  distantFirs.position.y = 3.9;
  distantFirs.renderOrder = 97;
  group.add(dome, stars(ctx, direction), ridge, distantFirs, moon, fill);
  return reflection;
}
