import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { ember, instances, type Layers } from './layers';

const slots = 3;
const climb = 1.2;
const show = [0, 1, 3, 2];
const hearts = [0, 2, 2, 2];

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
      uniform vec3 kinds, tower, spread;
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
        float life = (willow ? 2.55 : kind >= 2 ? 1.79 : 1.42) + .7 * jitter;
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
          vec3 launch = tower + vec3(sign(burst.x) * 3.8, 0., 0.);
          world = mix(launch, burst.xyz, travel) + .46 * tail * position;
          world.y += 7. * travel * (1. - travel) - tail * tail * jitter;
          world.x += .107 * sin(24. * travel);
          float sparkle = pow(max(0.,sin(seed * 51. + age * 18.)), 4.);
          radiance = vec4(4.3,1.97,.49, (1.-tail) * smoothstep(0.,.12,travel));
          size = index == 0. ? .88 : .19 + .087 * jitter + .23 * sparkle;
        } else {
          if (willow && gl_VertexID % ${layers.tier ? 3 : 2} != 0) return;
          ${layers.tier === 2 ? 'if (kind >= 2 && gl_VertexID % 2 != 0) return;' : ''}
          float elapsed = age - trail * min(age, willow ? .89 : .39);
          float distanceOut = (1. - exp(-3.04 * elapsed)) * spread[slot];
          vec3 path = position * (.85 + .2 * jitter);
          vec3 tint = mix(vec3(1.,.33,.14), vec3(1.,.79,.45), seed);
          if (kind == 0) {
            if (seed < .27) { path *= .54; tint = vec3(.09,.9,1.); }
          } else if (willow) {
            path.y = .23 + abs(path.y) * (.77 + .12 * seed);
            path.xz *= 1.37;
            tint = mix(vec3(1.,.22,.022),vec3(1.,.68,.23),jitter);
          } else {
            vec2 outline = kind == 2 ? outlines.xy : outlines.zw;
            path = vec3(outline,0.) * mat3(viewMatrix) + position * (.023 + .13 * trail * trail);
            tint = kind == 2 ? vec3(1.,.035 + seed * .09,.216) : vec3(.19 + seed * .23,.51,1.);
          }
          world = burst.xyz + path * distanceOut;
          world.y -= elapsed * elapsed * (willow ? 1.18 + .86 * seed : kind >= 2 ? .31 : .55);
          world.x += uWind * elapsed * (.72 + .44 * seed);
          float glitter = sin(seed * 95. + trail * 62. + uTime * (13. + 18. * jitter));
          float hot = smoothstep(.69,1.,glitter);
          float loss = 1. - smoothstep(life * .42, life, age);
          float head = trail == 0. ? 1. : 0.;
          float spark = ((.16 + hot * .68) * (1. - .94 * trail) + head) * (.62 + seed * .38);
          float ignition = exp(-age * 10.);
          size = .098 + .069 * jitter + .18 * head + .085 * hot;
          if (head > 0. && seed > .85) size += hot * .43;
          vec3 gold = vec3(1.,.76,.31);
          float intensity = kind >= 2 ? 3.5 : 3.;
          radiance = vec4(mix(tint, gold, hot * .45 + .29 * ignition) * intensity,
            loss * spark * smoothstep(0.,.32,age + .012));
          if (index == 0. && head > 0.) {
            size += 5. * ignition;
            radiance += vec4(gold * 3.,1.) * ignition;
          }
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        float diameter = size * pixels * .5 * projectionMatrix[1][1] / max(gl_Position.w, 1.);
        gl_PointSize = clamp(diameter, 1.35, 90.);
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
          eye.xy += axis * 1.63 * (1.-exp(-age * 2.)) + vec2(age * 1.31 * uWind,age * .28);
          eye.xy += mat2(axis, vec2(-axis.y,axis.x)) * position.xy * vec2(1.,.59) * (4. + 3.2 * age);
          gl_Position = projectionMatrix * eye;
          vec3 flash = kinds[slot] == 2. ? vec3(1.,.13,.36) : kinds[slot] == 3. ? vec3(.24,.59,1.) : vec3(1.,.46,.19);
          light = (vec3(.18,.188,.29) + flash * (.59 * exp(-age * 1.85) + .83 * exp(-age * 12.)))
            * (1. - smoothstep(.83,4.6,age));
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
  const tower = new THREE.Vector3(0, 10.5, -38);
  const kinds = new THREE.Vector3();
  const spread = { value: new THREE.Vector3() };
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
    const kind = finale ? hearts[index] : show[index % show.length];
    const narrow = ctx.camera.aspect < .8;
    const edge = finale ? 22.5 : 18.6;
    const side = (index % 2 ? 1 : -1) * Math.min(edge, ctx.camera.aspect * (finale ? 15.8 : 13.7));
    const radius = finale ? 5.15 : 4.85;
    spread.value.setComponent(slot, narrow ? Math.min(2.84, Math.abs(side) * .5) : radius);
    target.set(tower.x + side, (finale ? 21.7 : 18.87) + .33 * Math.sin(index * 2.4),
      tower.z - (finale ? 13 : 2) - 1.4 * Math.cos(index * 2.));
    bursts[slot].set(target.x, target.y, target.z, now + climb);
    kinds.setComponent(slot, kind);
    echoes[slot] = now + climb + target.distanceTo(ctx.camera.position) / 343;
    index++;
    next = now + (finale ? (index < hearts.length ? 1.25 : Infinity) : 20 + 3 * Math.sin(index * 1.7));
  }
  function update(now: number, enabled: boolean, wait: boolean) {
    if (!enabled) {
      if (shells.visible) reset();
      return;
    }
    if (wait && !finale) next = Math.max(next, now + 1.7);
    if (finale) {
      while (now >= next) launch(next);
    } else if (now >= next) launch(now);
    flashesOff();
    for (let slot = 0; slot < slots; slot++) {
      const age = now - bursts[slot].w;
      if (age < 3.25) shells.visible = true;
      if (age >= 0 && age < .65) flash.intensity = Math.max(flash.intensity, 1.1 * Math.exp(-age * 8.6));
      if (now >= echoes[slot]) {
        if (now - echoes[slot] < .4) ctx.emit('sound:sfx', { name: 'firework' });
        echoes[slot] = Infinity;
      }
    }
  }
  return { start, update, get active() { return shells.visible; } };
}
