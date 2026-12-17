import * as THREE from 'three';
import { instances, type Layers } from './layers';
import type { moonFlight } from './flight';

function paperLamp(sides: number) {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [], coords: number[] = [], faces: number[] = [];
  function lathe(profile: number[][], part: number, count = sides) {
    profile.forEach(([height, radius, bend = 0], row) => {
      for (let edge = 0; edge <= count; edge++) {
        const turn = edge / count;
        const angle = turn * Math.PI * 2;
        const folded = radius * (part === 0 && edge % 2 ? .962 : 1);
        const index = positions.length / 3;
        positions.push(Math.sin(angle) * folded + bend, height, Math.cos(angle) * folded);
        coords.push(turn, part);
        if (!row || !edge) continue;
        const below = index - count - 1;
        faces.push(below - 1, below, index, below - 1, index, index - 1);
      }
    });
  }
  lathe([[0, .206], [.21, .293], [.56, .32], [.79, .292], [.867, .006]], 0);
  lathe([[-.016, .211], [.02, .202]], 1);
  lathe([[-.068, 0], [.025, .063], [.161, 0, -.018]], 2, 4);
  for (let arm = 0; arm < 4; arm++) {
    const angle = arm * Math.PI / 2;
    const index = positions.length / 3;
    for (const side of [-.006, .006]) {
      for (const distance of [0, .214]) {
        positions.push(distance * Math.sin(angle) + side * Math.cos(angle), distance * .26 - .054,
          distance * Math.cos(angle) - side * Math.sin(angle));
        coords.push(0, 1);
      }
    }
    faces.push(index, index + 1, index + 2, index + 2, index + 1, index + 3);
  }
  const halo = positions.length / 3;
  positions.push(-.5,-.5,0, .5,-.5,0, -.5,.5,0, .5,.5,0);
  coords.push(0,3, 1,3, 0,3, 1,3);
  faces.push(halo,halo+1,halo+2, halo+2,halo+1,halo+3);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  return geometry.setIndex(faces);
}

export function lanterns(layers: Layers, passage: ReturnType<typeof moonFlight>['passage']) {
  const streams = [18, 32, 48][layers.tier];
  const cluster = layers.tier ? 3 : 2;
  const wishes = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -100));
  const count = streams + cluster * wishes.length;
  const finaleAt = { value: -100 };
  const uniforms = { wishes: { value: wishes }, finaleAt, ...passage };
  const drift = `
    uniform vec4 wishes[4];
    uniform float finaleAt;
    uniform vec3 moonDirection;
    uniform float moonRadius, departure;
    varying vec3 tint;
    varying float opacity;
    void main() {
      int index = gl_InstanceID;
      float seed = float(index) * 2.39996;
      float noise = fract(seed * .731);
      float clockTime = still ? 0. : uTime;
      float wave = seed + clockTime * (.45 + noise * .22);
      vec3 center;
      float size = .67 + .51 * noise;
      if (index < ${streams}) {
        const vec2 sites[8] = vec2[8](vec2(-12.,-10.), vec2(10.,-12.), vec2(2.,-26.),
          vec2(25.,-3.), vec2(5.,15.), vec2(-16.,9.), vec2(-24.,-3.), vec2(13.,10.));
        const int streetCount = ${layers.tier ? 8 : 6};
        int street = index % streetCount;
        float batch = float(index / streetCount);
        float current = float(street) * 1.374;
        float age = fract(clockTime * (.016 + .0028 * sin(current)) + .263 + current * .47
          + floor(batch * .5) * .361 - mod(batch,2.) * (.077 + .054 * noise));
        vec2 source = sites[street] + vec2(cos(seed * 1.59),sin(seed)) * (1.06 + 1.57 * noise);
        center = vec3(source.x, 1.7 + 24. * age + age * age * 5., source.y);
        center.x += age * (1.4 + 7. * uWind) + sin(7. * age + current) * (.56 + age);
        center.z += age * (3. * cos(current) + 1.7 * sin(wave * .32));
        opacity = fade(age, 1., .114) * uReveal * smoothstep(4.,10.,distance(center,cameraPosition));
        float crossing = uTime - departure;
        if (!still && crossing > 0. && crossing < 7.6) {
          float gap = distance(normalize(center - cameraPosition),moonDirection) / moonRadius;
          opacity *= 1. - fade(crossing,7.6,1.7) * (1. - smoothstep(1.42,2.2,gap));
        }
      } else {
        int wish = index - ${streams};
        vec4 start = wishes[wish / ${cluster}];
        float side = float(wish % ${cluster}) - ${(cluster / 2 - .5).toFixed(1)};
        float age = (uTime - start.w) / 16.;
        if (age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
        float lift = still ? 0. : max(0., age);
        center = start.xyz + vec3(lift * 4. * uWind, lift * (12. + noise * 4.), 0.);
        center += vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]) * side * (.74 + lift * 2.);
        center.y += side * (.38 + noise * .32);
        opacity = smoothstep(0., .018, age) * (1. - smoothstep(.77, 1., age));
        size *= .78 + .12 * opacity;
      }
      center += vec3(.28 * sin(wave), .085 * sin(wave * 1.4), .33 * cos(wave)) * uWind;
      opacity *= smoothstep(1., 3.5, distance(center, cameraPosition));
      float finaleAge = uTime - finaleAt;
      opacity *= 1. - .93 * fade(finaleAge-29.,15.,2.);
      if (finaleAge >= 0. && finaleAge < 17.) {
        vec4 sight = projectionMatrix * viewMatrix * vec4(center,1.);
        opacity *= 1. - fade(finaleAge,17.,1.53) * smoothstep(.32,.6,sight.y/max(1.,sight.w));
      }
      float pulse = .13 * sin(7.7 * clockTime + seed) + .078 * sin(13.6 * wave + seed);
      float ember = .98 + .12 * sin(wave * 3.) + pulse;
      tint = mix(vec3(1.,.143,.052), vec3(1.,.51,.104), noise) * ember;
      tint.g *= 1. + pulse * .48;
  `;

  layers.add('Đèn trời', instances(count, paperLamp([6, 8, 12][layers.tier])), -.75, {
    uniforms: { ...uniforms, ...layers.texture('mulberry') },
    blending: THREE.NormalBlending, premultipliedAlpha: true,
    vertexShader: `
      varying vec3 paper;
      ${drift}
      if (uv.y > 2.5) {
        vec4 eye = viewMatrix * vec4(center,1.);
        eye.xy += (position.xy * 3.85 + vec2(0.,.14)) * size;
        gl_Position = projectionMatrix * eye;
        paper = vec3(2. * position.xy, 3.);
        return;
      }
      float spin = .28 * sin(.63 * wave) + seed;
      if (index >= ${streams}) spin = 1.05 + .25 * sin(wave);
      vec3 local = position;
      local.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * local.xz;
      local.x += local.y * .116 * sin(wave);
      if (uv.y > 1.5) local.z += .025 * sin(wave * 14.) * smoothstep(.02,.16,local.y);
      paper = vec3(uv.x, position.y / .867, uv.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(center + local * size, 1.);
    }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform bool ready;
      varying vec3 paper, tint;
      varying float opacity;
      void main() {
        if (paper.z > 2.5) {
          vec2 offset = paper.xy;
          float radius = dot(offset,offset);
          float core = exp(-215. * dot(offset + vec2(0.,.067),offset + vec2(0.,.067)));
          float haze = .3 * exp(-27. * radius) + .115 * exp(-4.85 * radius);
          vec3 fire = vec3(2.65,1.34,.24) * core * tint.r + tint * haze;
          gl_FragColor = vec4(fire * opacity, 0.);
          return;
        }
        vec2 sheet = vec2(fract(paper.x * 3.), paper.y);
        vec3 fiber = ready ? texture2D(atlas, sheet).rgb : vec3(.92,.74,.48);
        float seam = abs(fract(paper.x * 6. + .5) - .5);
        float rib = smoothstep(0.,.03,seam);
        float cuff = abs(abs(paper.y - .467) - .38);
        float gilt = 1. - smoothstep(.003,.013,cuff);
        float heat = exp(-3.65 * max(0.,paper.y));
        vec3 color = tint * vec3(1., .51 + .82 * heat, .8) * (.65 + 4.2 * heat);
        float panel = abs(fract(paper.x * 12.) - .5);
        float foil = 1. - smoothstep(.24,.56,fiber.g);
        color *= (.055 + fiber * 1.06) * mix(.52,1.,rib) * (.88 + .29 * panel);
        color = mix(color, vec3(.32,.064,.012) * tint.r, .83 * foil);
        color = mix(color, vec3(.9,.31,.047), gilt * .81);
        if (paper.z > .5) color = vec3(.21,.063,.014);
        if (paper.z > 1.5) color = vec3(5.7,2.8,.63) * tint.r;
        gl_FragColor = vec4(color * opacity, opacity);
      }`,
  });
  let next = 0;
  return {
    finaleAt,
    release(point: THREE.Vector3, now: number) {
      wishes[next++ % wishes.length].set(point.x, point.y, point.z, now);
    },
    clear() { wishes.forEach(wish => { wish.w = -100; }); },
  };
}
