import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { ember, instances, type Layers } from './layers';

const slots = 3;
const climb = 1.2;
const show = [0, 1, 3, 2];

export function heart(turn: number) {
  const angle = 2 * Math.PI * turn;
  return [Math.sin(angle) ** 3, (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) -
    2 * Math.cos(3 * angle) - Math.cos(4 * angle) + 2) / 16];
}

function starCorner(index: number) {
  const angle = index * Math.PI / 5;
  return new THREE.Vector2(Math.sin(angle), Math.cos(angle)).multiplyScalar(index % 2 ? .45 : 1);
}

function shellGeometry(count: number, samples: number) {
  const sphere: number[] = [], outlines: number[] = [];
  for (let index = 0; index < count; index++) {
    const turn = (index + .5) / count;
    const latitude = 1 - 2 * turn;
    const radius = Math.sqrt(1 - latitude * latitude);
    const angle = index * 2.399963;
    sphere.push(radius * Math.cos(angle), latitude, radius * Math.sin(angle));
    const corner = Math.floor(turn * 10);
    const star = starCorner(corner).lerp(starCorner(corner + 1), turn * 10 - corner);
    outlines.push(...heart(turn), star.x, star.y);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(sphere, 3));
  geometry.setAttribute('outlines', new THREE.Float32BufferAttribute(outlines, 4));
  return instances(slots * samples, geometry);
}

function aerialShells(layers: Layers, uniforms: Record<string, THREE.IUniform>) {
  const samples = [6, 11, 16][layers.tier];
  const count = [100, 180, 320][layers.tier];
  return layers.add('Pháo hoa', shellGeometry(count, samples), -1.12, {
    uniforms,
    vertexShader: `
      uniform vec4 bursts[${slots}];
      uniform vec3 kinds, tower;
      uniform float spread;
      attribute vec4 outlines;
      varying vec4 radiance;
      void main() {
        int slot = gl_InstanceID / ${samples};
        float trail = float(gl_InstanceID % ${samples}) / ${samples - 1}.;
        vec4 burst = bursts[slot];
        int kind = int(kinds[slot]);
        float age = uTime - burst.w;
        float index = float(gl_VertexID);
        float seed = fract(index * .618034 + float(slot) * .4542);
        float jitter = fract(index * .37923 + burst.w);
        bool willow = kind == 1;
        float life = (willow ? 2.55 : 1.45) + .7 * jitter;
        gl_Position = vec4(2.,2.,2.,1.);
        gl_PointSize = 1.;
        radiance = vec4(0.);
        if (age < -${climb} || age > life) return;
        vec3 world;
        float size;
        if (age < 0.) {
          if (trail > 0. || index >= 88.) return;
          float tail = index / 88.;
          float travel = max(0., 1. + age / ${climb} - .36 * tail);
          world = mix(tower, burst.xyz, travel) + .25 * tail * position;
          world.y += 8. * travel * (1. - travel);
          world.x += .079 * sin(32. * travel);
          radiance = vec4(4.1,1.86,.53, (1.-tail) * smoothstep(0.,.12,travel));
          size = index == 0. ? .41 : .105 + .068 * jitter;
        } else {
          float elapsed = age - trail * min(age, willow ? .66 : .28);
          float distanceOut = (1. - exp(-2.82 * elapsed)) * spread;
          vec3 path = position * (.85 + .2 * jitter);
          vec3 tint = mix(vec3(1.,.33,.14), vec3(1.,.79,.45), seed);
          if (kind == 0) {
            if (seed < .27) { path *= .54; tint = vec3(.27,.95,1.); }
          } else if (willow) {
            path.y = abs(path.y) * .98 + .12;
            tint = mix(vec3(1.,.32,.035),vec3(1.,.83,.46),jitter);
          } else {
            vec2 outline = kind == 2 ? outlines.xy : outlines.zw;
            vec3 east = normalize(cross(vec3(0.,1.,0.), cameraPosition - burst.xyz));
            path = east * outline.x + vec3(0.,outline.y,0.) + position * .044;
            tint = kind == 2 ? vec3(1.,.11 + seed * .23,.29) : vec3(.36 + seed * .5,.57,1.);
          }
          world = burst.xyz + path * distanceOut;
          world.y -= elapsed * elapsed * (willow ? 1.12 : .55);
          world.x += uWind * elapsed * (.72 + .22 * seed);
          float glitter = sin(seed * 95. + trail * 62. + uTime * (13. + 18. * jitter));
          float hot = smoothstep(.69,1.,glitter);
          float loss = 1. - smoothstep(life * .42, life, age);
          float head = trail == 0. ? 1. : 0.;
          float spark = (.24 + hot * .75 + head) * (1. - .89 * trail);
          float ignition = exp(-age * 16.);
          size = .063 + .043 * jitter + .085 * head + .066 * hot;
          if (index == 0. && head > 0.) size += 3.8 * ignition;
          radiance = vec4(mix(tint, vec3(1.,.91,.7), hot * .67 + .3 * ignition) * 2.9,
            loss * spark * smoothstep(0.,.28,age + .045) * (.64 + seed * .36));
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        gl_PointSize = clamp(size * pixels * .5 * projectionMatrix[1][1] / max(gl_Position.w, 1.), 1.45, 90.);
      }`,
    fragmentShader: ember,
  }, true);
}

function vapour(layers: Layers, uniforms: Record<string, THREE.IUniform>) {
  const clouds = [7, 11, 16][layers.tier];
  const wisps = [2, 3, 4][layers.tier];
  layers.add('Mây và khói', instances(clouds + slots * wisps), -1.6, {
    uniforms: { ...uniforms, ...layers.texture('cirrus', false) },
    vertexShader: `
      uniform vec4 bursts[${slots}];
      uniform vec3 kinds;
      varying vec2 sheet;
      varying vec3 light;
      void main() {
        float seed = float(gl_InstanceID) * 2.39996;
        float time = still ? 0. : uTime;
        sheet = uv;
        if (gl_InstanceID % 2 == 1) sheet.x = 1.-sheet.x;
        if (gl_InstanceID < ${clouds}) {
          float azimuth = seed + .14 + time * (.0014 + .0026 * uWind) * (1. + .32 * cos(seed));
          float elevation = .22 + .092 * sin(seed * 1.51) + .014 * cos(seed + time * .069);
          vec3 direction = vec3(sin(azimuth), elevation, -cos(azimuth));
          vec3 tangent = vec3(cos(azimuth), 0., sin(azimuth));
          float width = .73 + .29 * cos(seed * 3.);
          direction += width * (position.x * tangent + vec3(0., position.y * .24, 0.));
          gl_Position = distant(direction);
          float warmth = (1. - uv.y) * (.49 + .51 * uReveal);
          light = mix(vec3(.027,.058,.135),vec3(.19,.068,.044),warmth) * (.55 + .29 * sin(seed));
          sheet.y += .025 * sin(time * .106 + uv.x * 9. + seed);
        } else {
          int slot = (gl_InstanceID - ${clouds}) / ${wisps};
          vec4 burst = bursts[slot];
          float age = time - burst.w;
          if (age < 0. || age > 4.6 || still) { gl_Position = vec4(2.,2.,2.,1.); return; }
          float angle = seed + age * .12;
          vec2 axis = vec2(cos(angle),sin(angle));
          vec4 eye = viewMatrix * vec4(burst.xyz,1.);
          eye.xy += axis * 1.47 * (1.-exp(-age * 2.)) + vec2(age * .82 * uWind,age * .21);
          eye.xy += mat2(axis, vec2(-axis.y,axis.x)) * position.xy * vec2(1.,.46) * (3. + 2.85 * age);
          gl_Position = projectionMatrix * eye;
          vec3 flash = kinds[slot] == 2. ? vec3(1.,.11,.3) : vec3(1.,.46,.19);
          light = (vec3(.042,.058,.079) + flash * (.46 * exp(-age * 2.6) + .55 * exp(-age * 12.)))
            * (1. - smoothstep(1.,4.6,age));
        }
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 sheet;
      varying vec3 light;
      void main() {
        vec3 cloud = texture2D(atlas,sheet).rgb;
        gl_FragColor = vec4(light * cloud * (.38 + .62 * cloud), 1.);
      }`,
  });
}

export function fireworks(ctx: Ctx, layers: Layers) {
  const bursts = Array.from({ length: slots }, () => new THREE.Vector4(0, 0, 0, -100));
  const tower = new THREE.Vector3(0, 7.5, -38);
  const kinds = new THREE.Vector3();
  const spread = { value: 3.8 };
  const uniforms = { bursts: { value: bursts }, tower: { value: tower }, kinds: { value: kinds }, spread };
  const shells = aerialShells(layers, uniforms);
  vapour(layers, uniforms);
  const flash = new THREE.AmbientLight('#ffcd9e', 0);
  layers.group.add(flash);
  const echoes = bursts.map(() => Infinity);
  const target = new THREE.Vector3();
  let finale = false;
  let next = Infinity;
  let index = 0;

  function reset() {
    flashesOff();
    bursts.forEach(burst => { burst.w = -100; });
    echoes.fill(Infinity);
  }
  function flashesOff() {
    flash.intensity = 0;
    shells.visible = false;
  }
  function start(phase: BusEvents['story:phase']['phase'], now: number) {
    reset();
    finale = phase === 'finale';
    index = 0;
    next = finale ? now : phase === 'explore' ? now + 10 : Infinity;
  }
  function launch(now: number) {
    const slot = index % slots;
    const kind = show[index % show.length];
    const narrow = ctx.camera.aspect < .8;
    spread.value = narrow ? 2.85 : 3.95;
    const side = (index % 2 ? -1 : 1) * (narrow ? 5.45 : 10.6);
    target.set(tower.x + side, 15.4 + Math.sin(index * 2.4), tower.z - 2.2 * Math.cos(index * 2.));
    bursts[slot].set(target.x, target.y, target.z, now + climb);
    kinds.setComponent(slot, kind);
    echoes[slot] = now + climb + target.distanceTo(ctx.camera.position) / 343;
    index++;
    next = now + (finale ? (index < show.length ? 1.67 : Infinity) : 18 + 4 * Math.sin(index * 1.7));
  }
  function update(now: number, enabled: boolean) {
    if (!enabled) {
      if (shells.visible) reset();
      return;
    }
    if (now >= next) launch(now);
    flashesOff();
    for (let slot = 0; slot < slots; slot++) {
      const age = now - bursts[slot].w;
      if (age < 3.25) shells.visible = true;
      if (age >= 0 && age < .65) flash.intensity = Math.max(flash.intensity, .57 * Math.exp(-age * 9.6));
      if (now >= echoes[slot]) {
        if (now - echoes[slot] < .4) ctx.emit('sound:sfx', { name: 'firework' });
        echoes[slot] = Infinity;
      }
    }
  }
  return { start, update };
}
