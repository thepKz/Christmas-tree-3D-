import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ctx } from '../types';
import { randomSequence, type Landscape } from './assets';

function firmament(ctx: Ctx, maps: Landscape, moonDirection: THREE.Vector3, radius: number) {
  const material = new THREE.ShaderMaterial({
    name: 'Polar night', side: THREE.BackSide, depthWrite: false,
    uniforms: {
      ...ctx.uniforms, lunar: { value: maps.moon }, galaxy: { value: maps.dust }, noiseMap: { value: maps.wind },
      moonDirection: { value: moonDirection }, moonRadius: { value: radius }, capture: { value: 0 },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }`,
    fragmentShader: `
      uniform float uTime, uWind, uReveal, capture, moonRadius;
      uniform vec3 moonDirection;
      uniform sampler2D lunar, galaxy, noiseMap;
      varying vec3 direction;

      vec3 aurora(vec3 ray) {
        float azimuth = atan(ray.x, -ray.z);
        float drift = uTime * (.083 + .038 * uWind);
        float curl = sin(7. * azimuth + drift + 1.56 * sin(4. * azimuth - drift * .51));
        float longitude = azimuth * .15915494;
        vec2 folds = texture2D(noiseMap, vec2(2. * longitude + drift * .046, .43 + .12 * ray.y)).rg - .5;
        float curve = longitude * 8. + .056 * curl + folds.x * .037 + .15 * ray.y - drift * .073;
        vec2 ribs = texture2D(noiseMap, vec2(curve, .63 + .17 * ray.y + drift * .018)).rg;
        float base = .166 + .045 * curl + .068 * folds.x + .022 * ribs.x;
        float height = ray.y - base;
        float trailing = height - .044 + folds.y * .093 - .032 * curl;
        float front = smoothstep(-.014, .009, height) * exp(-15. * max(height, 0.));
        float back = smoothstep(-.031, .009, trailing) * exp(-10. * max(trailing, 0.));
        vec3 silk = mix(vec3(.004,.32,.206),vec3(.022,.074,.28),smoothstep(.0,.067,height));
        vec3 veil = mix(vec3(.182,.028,.25),vec3(.079,.022,.24),ribs.x);
        float stripes = .27 + 1.37 * ribs.y * ribs.y;
        return (silk * front + veil * back) * stripes * (.64 + .36 * uReveal);
      }

      void main() {
        vec3 ray = normalize(direction);
        vec3 sky = mix(vec3(.049,.095,.235), vec3(.0013,.0024,.011), smoothstep(-.04,.22,ray.y));
        vec2 band = vec2(.5 + .83 * (ray.x + .29), .5 + 1.74 * (ray.y - .158));
        vec3 dust = texture2D(galaxy, band).rgb;
        vec2 bounds = smoothstep(vec2(.0),vec2(.087),min(band,1.-band));
        sky += (dust * .64 + sqrt(dust) * .035) * bounds.x * bounds.y * smoothstep(.2,.68,-ray.z);
        sky += aurora(ray) * smoothstep(.04,.123,ray.y) * (1. - smoothstep(.39,.61,ray.y));
        vec3 offset = ray - moonDirection;
        float radius = length(offset) / moonRadius;
        vec3 axis = normalize(cross(moonDirection,vec3(0.,1.,0.)));
        vec2 disk = vec2(dot(offset,axis),dot(offset,cross(axis,moonDirection))) / moonRadius;
        float maria = texture2D(lunar, .5 + .482 * disk).r;
        float disc = 1. - smoothstep(.983,1.008,radius);
        float halo = .174 * exp(-.34 * radius * radius) + .35 * exp(-7. * abs(1. - radius));
        float rings = .12 * exp(-40. * abs(radius - 1.18)) + .051 * exp(-32. * abs(radius - 1.58));
        vec3 glow = vec3(.34,.55,1.) * halo + vec3(.98,.52,.7) * rings;
        vec3 moon = vec3(.91,.968,1.1) * (.21 + 2.83 * maria * maria) * (1. + capture * 2.4);
        sky = mix(sky + glow, moon, disc);
        vec2 cloud = texture2D(noiseMap, ray.xy * vec2(.72,3.4) - vec2(.005,.0007)*uTime).rg;
        float wisps = smoothstep(.586,.845,cloud.x + .36 * (cloud.y - .5));
        float rim = exp(-.38 * abs(radius - 1.)) * (1. - smoothstep(.16,.34,ray.y));
        sky = mix(sky, vec3(.038,.072,.168) + rim * vec3(.31,.36,.5), .38 * wisps * rim);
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

function stars(ctx: Ctx, moonDirection: THREE.Vector3, moonRadius: number) {
  const random = randomSequence(24012);
  const positions = [];
  const count = [6800, 12100, 19500][ctx.quality.tier];
  for (let index = 0; index < count; index++) {
    const angle = random() * Math.PI * 2;
    const height = .04 + .96 * Math.pow(random(), 1.32);
    const radius = Math.sqrt(1 - height * height);
    const point = new THREE.Vector3(radius * Math.cos(angle), height, radius * Math.sin(angle));
    if (point.distanceToSquared(moonDirection) > moonRadius * moonRadius * 1.11) positions.push(...point.toArray());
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
        vec3 tint = mix(vec3(.23,.48,1.),vec3(1.,.67,.35),fract(phase*17.));
        tint = mix(tint,vec3(1.,.3,.61),smoothstep(.71,.96,fract(phase*9.)));
        light = tint * (.46 + 2.38 * power) * twinkle * smoothstep(.036,.19,position.y);
        gl_PointSize = 1.54 + power * 2.48;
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
  const portrait = ctx.camera.aspect < .8;
  const direction = new THREE.Vector3(portrait ? -.244 : -.114, .193, -1).normalize();
  const radius = portrait ? .061 : .073;
  const dome = firmament(ctx, maps, direction, radius);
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
  const horizon = new THREE.Mesh(mergeGeometries([
    new THREE.CylinderGeometry(46, 46, 11, 88, 1, true).translate(0, 2.65, 0),
    new THREE.CylinderGeometry(76, 76, 22, 96, 1, true).translate(0, 3.3, 0),
  ]), new THREE.ShaderMaterial({
    name: 'Alpine skyline', side: THREE.BackSide,
    uniforms: { ridge: { value: maps.ridge }, spruce: { value: maps.spruce } },
    vertexShader: `varying vec3 sheet;
      void main() {
        bool farBank = length(position.xz) > 60.;
        sheet = vec3(farBank ? 5. * uv.x - .17 : 9. * uv.x + .08, uv.y, farBank ? .42 : .44);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D ridge, spruce;
      varying vec3 sheet;
      void main() {
        vec4 color = sheet.z < .43 ? texture2D(ridge, sheet.xy) : texture2D(spruce, sheet.xy);
        if (color.a < sheet.z) discard;
        gl_FragColor = vec4(color.rgb, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  horizon.renderOrder = 97;
  group.add(dome, stars(ctx, direction, radius), horizon, moon, fill);
  return { reflection, direction };
}
