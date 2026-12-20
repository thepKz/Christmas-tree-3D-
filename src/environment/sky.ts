import * as THREE from 'three';
import type { Ctx } from '../types';
import { randomSequence, type Landscape } from './assets';
import { horizon } from './horizon';
import type { WeatherLight } from './weather';

type SkyLight = WeatherLight & { uDawn: THREE.IUniform<number>; sunriseAt: THREE.IUniform<number> };

function firmament(ctx: Ctx, maps: Landscape, moonDirection: THREE.Vector3, radius: number, light: SkyLight) {
  const material = new THREE.ShaderMaterial({
    name: 'Polar night', side: THREE.BackSide, depthWrite: false,
    defines: ctx.quality.tier ? { HIGH_CIRRUS: 1 } : {},
    uniforms: {
      ...ctx.uniforms, ...light, lunar: { value: maps.moon }, galaxy: { value: maps.dust }, noiseMap: { value: maps.wind },
      moonDirection: { value: moonDirection }, moonRadius: { value: radius }, capture: { value: 0 },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }`,
    fragmentShader: `
      uniform float uTime, uFlurry, uClear, uReveal, capture, moonRadius, uDawn;
      uniform vec3 moonDirection;
      uniform sampler2D lunar, galaxy, noiseMap;
      varying vec3 direction;

      vec3 aurora(vec3 ray) {
        float azimuth = atan(ray.x, -ray.z);
        float drift = uTime * .0963;
        float curl = sin(7. * azimuth + drift + 1.56 * sin(4. * azimuth - drift * .51));
        float longitude = azimuth * .15915494;
        vec2 folds = texture2D(noiseMap, vec2(2. * longitude + drift * .046, .43 + .12 * ray.y)).rg - .5;
        float curve = longitude * 8. + .056 * curl + folds.x * .037 + .15 * ray.y - drift * .073;
        vec2 ribs = texture2D(noiseMap, vec2(curve, .63 + .17 * ray.y + drift * .018)).rg;
        float base = .177 + .13 * smoothstep(.14,.55,abs(ray.x + .13)) + .05 * curl + .068 * folds.x + .022 * ribs.x;
        float height = ray.y - base;
        float trailing = height - .044 + folds.y * .093 - .032 * curl;
        float front = smoothstep(-.014, .009, height) * exp(-15. * max(height, 0.));
        float back = smoothstep(-.031, .009, trailing) * exp(-10. * max(trailing, 0.));
        vec3 silk = mix(vec3(.004,.32,.206),vec3(.022,.074,.28),smoothstep(.0,.067,height));
        vec3 veil = mix(vec3(.182,.028,.25),vec3(.079,.022,.24),ribs.x);
        float stripes = .27 + 1.37 * ribs.y * ribs.y;
        silk += uClear * vec3(.035,.56,.42);
        veil += uClear * vec3(.24,.043,.31) * (.54 + ribs.x);
        return (silk * front + veil * back) * stripes * (.64 + .36 * uReveal) * (1. - .72 * uFlurry);
      }

      vec3 firstLight(vec3 ray) {
        vec3 sun = normalize(vec3(.8,.32,-.6));
        float east = max(0.,dot(ray,sun));
        float elevation = max(0.,ray.y);
        vec3 afterglow = mix(vec3(.47,.31,.46),vec3(.95,.49,.31),east*east);
        vec3 blue = mix(vec3(.143,.255,.48),vec3(.016,.058,.183),smoothstep(.25,.93,elevation));
        vec3 sky = mix(afterglow,blue,smoothstep(.045,.48,elevation));
        vec2 current = ray.xz / (.18 + max(-.08,ray.y)) + vec2(-.0021,.0006)*uTime;
        vec2 cloud = texture2D(noiseMap,current*vec2(.25,.68)).rg;
        float lace = cloud.x + .37*(cloud.y-.5);
        #ifdef HIGH_CIRRUS
          lace += .32*(texture2D(noiseMap,current*vec2(.91,3.4) + cloud*.12).g-.5);
        #endif
        float wisp = smoothstep(.52,.79,lace) * smoothstep(-.067,.06,ray.y) * (1.-smoothstep(.38,.89,elevation));
        float silver = pow(east,22.);
        vec3 pearl = mix(vec3(.47,.49,.69),vec3(1.,.59,.36),east);
        sky = mix(sky,pearl,wisp*(.64-.34*uClear));
        sky += vec3(1.,.54,.24) * (.26*silver + .56*pow(east,280.) + .61*smoothstep(.9993,.9996,east));
        vec3 offset = (ray-moonDirection)/moonRadius;
        vec3 axis = normalize(cross(moonDirection,vec3(0.,1.,0.)));
        vec2 disk = vec2(dot(offset,axis),dot(offset,cross(axis,moonDirection)));
        float maria = texture2D(lunar,.5+.482*disk).r;
        float phase = .46+.37*smoothstep(-.64,.45,disk.x+.29*disk.y);
        float rim = 1.-smoothstep(.978,1.014,length(offset));
        sky = mix(sky,vec3(.48,.62,.83)+.46*maria,phase*rim*(1.-.66*wisp));
        sky = mix(sky,vec3(.22,.31,.49),uFlurry*(.34+.43*cloud.y));
        return mix(vec3(.23,.29,.44),sky,smoothstep(-.11,.04,ray.y));
      }

      void main() {
        vec3 ray = normalize(direction);
        if (uDawn > .5) {
          gl_FragColor = vec4(firstLight(ray),1.);
          #include <colorspace_fragment>
          return;
        }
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
        float halo = .06 * exp(-.5 * radius * radius) + .11 * exp(-9. * abs(1. - radius));
        float rings = 0.;
        vec3 glow = vec3(.34,.55,1.) * halo + vec3(.98,.52,.7) * rings;
        vec3 moon = vec3(.84,.88,.96) * (.4 + .36 * maria) * (1. + capture * .6);
        sky = mix(sky + glow, moon, disc);
        vec2 cloud = texture2D(noiseMap, ray.xy * vec2(.72,3.4) - vec2(.005,.0007)*uTime).rg;
        float wisps = smoothstep(.586,.845,cloud.x + .36 * (cloud.y - .5));
        float rim = exp(-.38 * abs(radius - 1.)) * (1. - smoothstep(.16,.34,ray.y));
        sky = mix(sky, vec3(.038,.072,.168) + rim * vec3(.31,.36,.5), .38 * wisps * rim * (1. - uClear));
        vec3 silver = vec3(.027,.054,.125) + rim * vec3(.13,.2,.28);
        sky = mix(sky, silver, uFlurry * (.32 + .42 * cloud.y + .18 * wisps));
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

function stars(ctx: Ctx, moonDirection: THREE.Vector3, moonRadius: number, weather: SkyLight) {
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
    name: 'Scintillation', uniforms: { ...ctx.uniforms, ...weather },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uFlurry, uClear, uDawn, sunriseAt;
      varying vec3 light;
      void main() {
        float phase = dot(position,vec3(361.1,317.7,571.3));
        float power = pow(fract(phase), 7.);
        float twinkle = .78 + .22 * sin(phase + uTime * (1.15 + fract(phase * 21.) * 2.));
        vec3 tint = mix(vec3(.23,.48,1.),vec3(1.,.67,.35),fract(phase*17.));
        tint = mix(tint,vec3(1.,.3,.61),smoothstep(.71,.96,fract(phase*9.)));
        light = tint * (.46 + 2.38 * power) * twinkle * smoothstep(.036,.19,position.y);
        light *= 1. - .89 * uFlurry + .21 * uClear;
        if (uDawn > .5) {
          float fade = 1. - smoothstep(0.,32.,uTime - sunriseAt);
          light *= (.038 + .21 * fade) * power * smoothstep(.13,.6,position.y);
        }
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

export function sky(ctx: Ctx, group: THREE.Group, maps: Landscape, unlocked: boolean) {
  const portrait = ctx.camera.aspect < .8;
  const direction = new THREE.Vector3(portrait ? -.244 : -.114, .193, -1).normalize();
  const radius = portrait ? .05 : .058;
  const light = { uFlurry: { value: 0 }, uClear: { value: 0 }, uDawn: { value: 0 }, sunriseAt: { value: 0 } };
  const dome = firmament(ctx, maps, direction, radius, light);
  const captureScene = new THREE.Scene();
  captureScene.add(dome);
  const generator = new THREE.PMREMGenerator(ctx.renderer);
  dome.material.uniforms.capture.value = 1;
  const reflection = generator.fromScene(captureScene, 0, .05, 400);
  light.uDawn.value = 1;
  const morning = unlocked ? generator.fromScene(captureScene, 0, .05, 400) : null;
  light.uDawn.value = 0;
  generator.dispose();
  dome.material.uniforms.capture.value = 0;
  const moon = new THREE.DirectionalLight('#bdd6ff', 1.28);
  moon.position.copy(direction).setY(.87);
  const fill = new THREE.HemisphereLight('#b3cbff', '#809bc1', 1.04);
  group.add(dome, stars(ctx, direction, radius, light), moon, fill);
  const exterior = { ...ctx, uniforms: { ...ctx.uniforms, uDawn: light.uDawn } };
  const panorama = horizon(exterior, group, maps, direction);
  function illuminate(dawn: boolean) {
    light.uDawn.value = Number(dawn);
    light.sunriseAt.value = ctx.uniforms.uTime.value;
    moon.color.set(dawn ? '#ffceac' : '#bdd6ff');
    moon.intensity = dawn ? 1.74 : 1.28;
    if (dawn) moon.position.set(.8,.32,-.6);
    else moon.position.copy(direction).setY(.87);
    fill.color.set(dawn ? '#cadaff' : '#b3cbff');
    fill.groundColor.set(dawn ? '#b2acd1' : '#809bc1');
    fill.intensity = dawn ? 1.32 : 1.04;
    if (panorama) panorama.color.setRGB(dawn ? 2.25 : 1, dawn ? 1.73 : 1, dawn ? 1.55 : 1);
  }
  return { reflection, morning, direction, light, illuminate, exterior };
}
