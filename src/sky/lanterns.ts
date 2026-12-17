import * as THREE from 'three';
import { instances, type Layers } from './layers';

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
  lathe([[0, .206], [.052, .245], [.21, .293], [.56, .32], [.72, .312], [.79, .292],
    [.835, .24], [.86, .146], [.867, .006]], 0);
  lathe([[.018, .191], [-.009, .192], [-.016, .211], [.014, .217], [.02, .202]], 1);
  lathe([[-.068, 0], [-.043, .057], [.025, .063], [.044, .036, .013], [.161, 0, -.018]], 2, 8);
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
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  return geometry.setIndex(faces);
}

export function lanterns(layers: Layers) {
  const streams = [18, 34, 56][layers.tier];
  const cluster = layers.tier ? 3 : 2;
  const wishes = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -100));
  const count = streams + cluster * wishes.length;
  const uniforms = { wishes: { value: wishes } };
  const drift = `
    uniform vec4 wishes[4];
    varying vec3 tint;
    varying float opacity;
    void main() {
      int index = gl_InstanceID;
      float seed = float(index) * 2.39996;
      float noise = fract(seed * .731);
      float clockTime = still ? 0. : uTime;
      float wave = seed + clockTime * (.45 + noise * .22);
      vec3 center;
      float size = .76 + .47 * noise;
      if (index < ${streams}) {
        int street = index % 6;
        float angle = street < 2 ? (street == 0 ? -.31 : .31) : .93 + float(street - 2) * 1.45;
        float age = fract(clockTime * (.015 + noise * .008) + fract(seed * .257 + .21));
        vec2 streetPos = vec2(sin(angle), -cos(angle)) * (15.5 + 10. * fract(seed * .193));
        streetPos += vec2(2.5 * sin(seed * 3.), 1.8 * cos(seed));
        center = vec3(streetPos.x, 1.65 + 26. * age, streetPos.y);
        center.x += age * (1.8 + 7. * uWind);
        opacity = fade(age, 1., .105) * uReveal;
      } else {
        int wish = index - ${streams};
        vec4 start = wishes[wish / ${cluster}];
        float side = float(wish % ${cluster}) - ${(cluster / 2 - .5).toFixed(1)};
        float age = (uTime - start.w) / 16.;
        if (age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
        float lift = still ? 0. : max(0., age);
        center = start.xyz + vec3(lift * 4. * uWind, lift * (12. + noise * 4.), 0.);
        center += vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]) * side * (.74 + lift * 2.);
        center.y += abs(side) * (-.42 + noise * .46);
        opacity = smoothstep(0., .018, age) * (1. - smoothstep(.77, 1., age));
        size *= .78 + .12 * opacity;
      }
      center += vec3(.28 * sin(wave), .085 * sin(wave * 1.4), .33 * cos(wave)) * uWind;
      opacity *= smoothstep(1., 3.5, distance(center, cameraPosition));
      tint = mix(vec3(1.,.22,.044), vec3(1.,.57,.147), noise);
      tint *= 1. + .085 * sin(clockTime * 7.7 + seed) + .043 * sin(13.6 * wave + seed);
  `;

  layers.add('Đèn trời', instances(count, paperLamp([10, 14, 20][layers.tier])), -.75, {
    uniforms: { ...uniforms, ...layers.texture('mulberry') },
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec3 paper;
      ${drift}
      float spin = .28 * sin(.63 * wave) + seed;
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
        vec2 sheet = vec2(fract(paper.x * 2.), paper.y);
        vec3 fiber = ready ? texture2D(atlas, sheet).rgb : vec3(.92,.74,.48);
        float seam = abs(fract(paper.x * 8. + .5) - .5);
        float rib = smoothstep(0.,.047,seam);
        float cuff = abs(abs(paper.y - .467) - .38);
        float gilt = 1. - smoothstep(.003,.013,cuff);
        float heat = exp(-4.3 * paper.y);
        vec3 color = tint * vec3(1., .52 + .7 * heat, .75) * (.81 + 3.9 * heat);
        color *= (.26 + fiber * .93) * mix(.53,1.,rib);
        color = mix(color, vec3(.73,.282,.041), gilt * .81);
        if (paper.z > .5) color = vec3(.21,.063,.014);
        if (paper.z > 1.5) color = vec3(8.8,4.8,1.7);
        gl_FragColor = vec4(color, opacity);
      }`,
  });
  layers.add('Quầng lửa', instances(count), -.7, {
    uniforms,
    vertexShader: `
      varying vec2 offset;
      ${drift}
      vec4 eye = viewMatrix * vec4(center,1.);
      eye.xy += (position.xy * 2.9 + vec2(0.,.15)) * size;
      gl_Position = projectionMatrix * eye;
      offset = 2. * position.xy;
    }`,
    fragmentShader: `
      varying vec2 offset;
      varying vec3 tint;
      varying float opacity;
      void main() {
        float radius = dot(offset,offset);
        gl_FragColor = vec4(tint, opacity * (.24 * exp(-35.*radius) + .09 * exp(-5.8*radius)));
      }`,
  });
  let next = 0;
  return {
    release(point: THREE.Vector3, now: number) {
      wishes[next++ % wishes.length].set(point.x, point.y, point.z, now);
    },
    clear() { wishes.forEach(wish => { wish.w = -100; }); },
  };
}
