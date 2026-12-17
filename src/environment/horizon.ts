import * as THREE from 'three';
import type { Ctx } from '../types';
import { randomSequence, type Landscape } from './assets';

const { smoothstep } = THREE.MathUtils;
const river = (east: number) => -134 + 9 * Math.sin(east * .039 + .6) + 4 * Math.sin(east * .072);
const halfWidth = (east: number) => 13 + 2.7 * Math.sin(east * .067 + .3);

function elevation(east: number, south: number) {
  const radius = Math.hypot(east, south);
  const bank = Math.abs(south - river(east)) - halfWidth(east);
  const rise = .6 + .24 * Math.sin(east * .051 + south * .08) + .16 * Math.cos(east * .14 - south * .05);
  return -1 + smoothstep(radius, 65, 80) * (1.2 + smoothstep(bank, -1, 13) *
    (1.35 + rise * (1.8 + 11 * smoothstep(radius, 120, 208))));
}

function paintedSkybox(map: THREE.Texture) {
  const bowl = new THREE.CylinderGeometry(1, 1, 1, 96, 3, true).toNonIndexed();
  const { position, uv } = bowl.attributes;
  const panelWidth = 1008, panelHeight = 320, bleed = 8;
  const profile = [
    { radius: 64, altitude: -1, latitude: 0 },
    { radius: 79, altitude: 1.2, latitude: .014 },
    { radius: 208, altitude: 1.4, latitude: .405 },
    { radius: 208, altitude: 96, latitude: 1 },
  ];
  for (let first = 0; first < position.count; first += 3) {
    const panel = Math.floor(uv.getX(first) + uv.getX(first + 1) + uv.getX(first + 2));
    for (let index = first; index < first + 3; index++) {
      const { radius, altitude, latitude } = profile[Math.round(uv.getY(index) * 3)];
      const turn = uv.getX(index);
      const angle = turn * Math.PI * 2;
      position.setXYZ(index, radius * Math.sin(angle), altitude, -radius * Math.cos(angle));
      const across = (bleed + panelWidth * (turn * 3 - panel)) / (panelWidth + bleed * 2);
      const height = (bleed + panelHeight * latitude) / (panelHeight + bleed * 2);
      uv.setXY(index, across, (2 - panel + height) / 3);
    }
  }
  const mesh = new THREE.Mesh(bowl, new THREE.MeshBasicMaterial({ map, alphaTest: .4, fog: false }));
  mesh.name = 'Winter panorama';
  mesh.renderOrder = 98;
  return mesh;
}

const projected = `
  varying vec3 point;
  varying vec2 coords;
  void main() {
    point = position;
    coords = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

function range(ctx: Ctx, maps: Landscape, moon: THREE.Vector3, far: boolean) {
  const ridge = new THREE.PlaneGeometry(1, 1, 192, 1);
  const { position, uv } = ridge.attributes;
  for (let index = 0; index < position.count; index++) {
    const turn = uv.getX(index);
    const angle = turn * Math.PI * 2;
    const radius = (far ? 282 : 211) + 8 * Math.cos(5 * angle);
    const window = smoothstep(Math.abs(Math.sin(angle) - moon.x) + Math.max(0, -Math.cos(angle)), .07, .44);
    const slope = far ? .398 + .057 * Math.cos(angle * 4 + 2) : .289 + .047 * Math.cos(angle * 7 + 3);
    const height = radius * slope * (.39 + .61 * window);
    position.setXYZ(index, radius * Math.sin(angle), uv.getY(index) ? height : -7, -radius * Math.cos(angle));
    uv.setX(index, far ? turn * 3 + .945 : 1.02 - turn * 4);
  }
  const mesh = new THREE.Mesh(ridge, new THREE.ShaderMaterial({
    name: far ? 'Glacial divide' : 'Moonlit foothills',
    uniforms: { ...ctx.uniforms, peaks: { value: maps.ridge }, wind: { value: maps.wind },
      moon: { value: moon }, depth: { value: Number(far) } },
    vertexShader: projected,
    fragmentShader: `
      varying vec3 point;
      varying vec2 coords;
      uniform sampler2D peaks, wind;
      uniform vec3 moon;
      uniform float depth, uTime, uWind;
      void main() {
        vec4 face = texture2D(peaks, coords);
        if (face.a < .42) discard;
        vec3 ray = normalize(point - cameraPosition);
        float silver = pow(max(dot(ray, moon), 0.), 12.);
        vec2 cloud = texture2D(wind, point.xz * .006 + vec2(.0015 * uTime * (.7 + uWind), point.y * .021)).rg;
        float bank = 1. - smoothstep(6., 26., point.y + 18. * (cloud.r - .5));
        vec3 fog = vec3(.052,.108,.22) + silver * vec3(.135,.16,.19);
        vec3 snow = face.rgb * (.39 + .14 * silver - .115 * depth);
        float veil = .08 + .29 * depth + .12 * smoothstep(170.,340.,distance(point,cameraPosition));
        vec3 light = mix(snow, fog, min(.92, veil + bank * (.26 + .42 * cloud.g)));
        gl_FragColor = vec4(light,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = far ? 98 : 97;
  return mesh;
}

function stampShadow(shadows: Uint8Array, east: number, south: number, width: number) {
  const reach = Math.ceil(width * 1.7);
  const origin = (256 + Math.floor(south)) * 512 + 256 + Math.floor(east);
  for (let row = -reach; row <= 2 * reach; row++) {
    for (let col = -reach; col <= reach; col++) {
      const index = origin + row * 512 + col;
      const falloff = (col * col + row * row * (row > 0 ? .26 : 1)) / (reach * reach);
      shadows[index] = Math.max(shadows[index], 255 * Math.max(0, 1 - falloff) ** 3);
    }
  }
}

function firs(ctx: Ctx, atlas: THREE.Texture) {
  const random = randomSequence(241205);
  const positions = [], uvs = [], blades = [], indices = [];
  const shadows = new Uint8Array(512 * 512);
  const total = ctx.quality.tier === 2 ? 5600 : 3450;
  for (let tree = 0; tree < total; tree++) {
    const angle = random() * Math.PI * 2;
    const radius = 80 + 123 * random() ** 1.18;
    const east = Math.sin(angle) * radius, south = -Math.cos(angle) * radius;
    const bank = south - river(east);
    if (Math.abs(bank) < halfWidth(east) + 3 || (bank < 0 && Math.abs(east) < 88 && bank > -25)) continue;
    const clearing = bank > 0 ? (1 - smoothstep(Math.abs(east), 8, 70)) * (1 - smoothstep(south, -93, -68)) : 0;
    if (random() < .69 * clearing) continue;
    const height = (6.5 + random() * 11) * (1 - .52 * clearing);
    const base = elevation(east, south) - .56;
    const width = height * (.18 + random() * .1);
    const variant = Math.floor(4 * random());
    stampShadow(shadows, east, south, width);
    const crossed = radius < 110;
    for (const swivel of crossed ? [-.66, .66] : [0]) {
      const start = positions.length / 3;
      for (const corner of [0, 1, 2, 3]) {
        const side = corner % 2, top = Math.floor(corner / 2);
        positions.push(east, base + height * top, south);
        uvs.push((variant + .013 + .974 * side) * .25, top);
        blades.push((2 * side - 1) * width, Math.cos(swivel), Math.sin(swivel));
      }
      indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  }
  const geometry = new THREE.BufferGeometry().setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('blade', new THREE.Float32BufferAttribute(blades, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    name: 'Silver firs', uniforms: { atlas: { value: atlas }, ...ctx.uniforms },
    vertexShader: `
      attribute vec3 blade;
      varying vec2 coords;
      varying vec3 shade;
      void main() {
        vec2 eye = cameraPosition.xz - position.xz;
        vec2 right = vec2(eye.y, -eye.x) / max(.01,length(eye));
        vec3 point = position;
        point.xz += blade.x * (blade.y * right + blade.z * vec2(-right.y, right.x));
        coords = uv;
        shade = vec3(smoothstep(22.,220.,length(eye)), .75 + .25 * sin(dot(position.xz,vec2(8.3,5.1))), position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec2 coords;
      varying vec3 shade;
      uniform sampler2D atlas;
      void main() {
        vec4 pine = texture2D(atlas, coords);
        if (pine.a < .4) discard;
        float fog = shade.x * (.82 - .35 * smoothstep(2.,18.,shade.z));
        vec3 light = pine.rgb * (.11 + .35 * coords.y) * shade.y + vec3(.002,.009,.018);
        gl_FragColor = vec4(mix(light, vec3(.041,.088,.165), fog),1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 94;
  const shade = new THREE.DataTexture(shadows, 512, 512, THREE.RedFormat);
  shade.minFilter = shade.magFilter = THREE.LinearFilter;
  shade.needsUpdate = true;
  return { mesh, shade };
}

function town(ctx: Ctx, quay: THREE.Texture) {
  const strip = new THREE.PlaneGeometry(166, 19, 96, 1);
  const { position } = strip.attributes;
  for (let index = 0; index < position.count; index++) {
    const east = position.getX(index);
    const edge = smoothstep(Math.abs(east), 76, 83);
    position.setXYZ(index, east, (position.getY(index) + 9.2) * (1 - edge), river(east) - halfWidth(east));
  }
  const mesh = new THREE.Mesh(strip, new THREE.ShaderMaterial({
    name: 'Advent wharf', uniforms: { ...ctx.uniforms, quay: { value: quay } },
    vertexShader: projected,
    fragmentShader: `
      varying vec2 coords;
      uniform sampler2D quay;
      uniform float uTime;
      void main() {
        vec4 house = texture2D(quay, coords);
        if (house.a < .46) discard;
        float lamp = max(0.,house.r - house.b * .78) * (3.8 + .36 * sin(uTime * .8 + coords.x * 160.));
        vec3 light = house.rgb * .46 + vec3(.012,.03,.057) + lamp * vec3(1.,.43,.095);
        gl_FragColor = vec4(light,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 95;
  return mesh;
}

function valley(ctx: Ctx, maps: Landscape, quay: THREE.Texture, moon: THREE.Vector3, shade: THREE.Texture) {
  const high = ctx.quality.tier === 2;
  const ground = new THREE.RingGeometry(64, 233, high ? 192 : 128, high ? 52 : 32).rotateX(-Math.PI / 2);
  const { position, uv } = ground.attributes;
  for (let index = 0; index < position.count; index++) {
    const east = position.getX(index), south = position.getZ(index);
    position.setY(index, elevation(east, south));
    uv.setXY(index, south - river(east), halfWidth(east));
  }
  ground.computeVertexNormals();
  const mesh = new THREE.Mesh(ground, new THREE.ShaderMaterial({
    name: 'Northern inlet',
    uniforms: { ...ctx.uniforms, wind: { value: maps.wind }, powder: { value: maps.snow },
      ice: { value: maps.ice }, moon: { value: moon }, quay: { value: quay }, shade: { value: shade } },
    vertexShader: `
      varying vec3 point, slope;
      varying vec2 channel;
      void main() {
        point = position;
        slope = normal;
        channel = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 point, slope;
      varying vec2 channel;
      uniform sampler2D wind, powder, ice, quay, shade;
      uniform vec3 moon;
      uniform float uTime, uWind, uReveal;
      void main() {
        vec2 ground = point.xz;
        vec3 view = normalize(cameraPosition - point);
        vec2 cloud = texture2D(wind, ground * .009 - vec2(uTime * (.0016 + uWind * .001), 0.)).rg;
        vec3 grain = texture2D(powder, ground * .076).rgb;
        float bank = abs(channel.x) - channel.y + 1.6 * (grain.g - .5);
        float shine = pow(max(dot(-view.xz,moon.xz),0.),12.);
        float arc = sin(ground.x * .065 + 2. * sin(ground.y * .045) + uTime * .089 + cloud.g);
        vec3 silk = mix(vec3(.09,.021,.17),vec3(.01,.22,.166),arc * .5 + .5);
        silk *= (.63 + .37 * uReveal) * cloud.g * cloud.g;
        float exposure = max(dot(normalize(slope),normalize(vec3(-.3,.53,-1.))),0.);
        vec3 light = vec3(.008,.019,.047) + grain.b * exposure * (vec3(.105,.17,.28) + silk * 1.4);
        light *= 1. - .87 * texture2D(shade,.5 + ground / 512.).r;
        if (bank < 2.) {
          float cracks = texture2D(ice,abs(mod(ground * .026,2.) - 1.)).r;
          vec2 offset = grain.rg - .5;
          float depth = channel.x + channel.y;
          vec2 mirror = vec2(.5 + (ground.x + offset.x * 2.9 - view.x * depth) / 166.,.075 + depth * .027 + offset.y * .087);
          vec3 houses = texture2D(quay,clamp(mirror,0.,1.)).rgb;
          float flame = max(houses.r - houses.b * .62,0.) * (1. - smoothstep(.45,.5,abs(mirror.x-.5)));
          vec3 frost = vec3(.002,.012,.044) + silk * 1.33 + cracks * vec3(.16,.34,.44);
          frost += vec3(.105,.18,.26) * shine * (.5 + offset.y) + vec3(2.,.73,.16) * flame;
          light = mix(frost,light,smoothstep(-.65,.62,bank)) + vec3(.069,.105,.15) * exp(-abs(bank));
        }
        float mist = smoothstep(.41,.79,cloud.r) * (.24 + .18 * shine) + .38 * smoothstep(136.,210.,length(ground));
        light = mix(light,vec3(.078,.147,.236),mist);
        gl_FragColor = vec4(mix(vec3(.023,.046,.103),light,smoothstep(73.,81.,length(ground))),1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 96;
  mesh.material.addEventListener('dispose', () => shade.dispose());
  return mesh;
}

function valleyMist(ctx: Ctx, wind: THREE.Texture, moon: THREE.Vector3) {
  const veil = new THREE.RingGeometry(33, 203, 96, 12).rotateX(-Math.PI / 2);
  const { position } = veil.attributes;
  for (let index = 0; index < position.count; index++) {
    const east = position.getX(index), south = position.getZ(index);
    const wave = 2.6 * Math.sin(.081 * east + .046 * south) + 1.9 * Math.cos(south * .16);
    position.setY(index, elevation(east, south) + 5.1 + wave);
  }
  const mesh = new THREE.Mesh(veil, new THREE.ShaderMaterial({
    name: 'Valley mist', transparent: true, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true,
    uniforms: { ...ctx.uniforms, wind: { value: wind }, moon: { value: moon } },
    vertexShader: projected,
    fragmentShader: `
      varying vec3 point;
      uniform vec3 moon;
      uniform sampler2D wind;
      uniform float uTime, uWind;
      void main() {
        vec3 ray = point - cameraPosition;
        float radius = length(point.xz);
        float edge = smoothstep(34.,72.,radius) * (1. - smoothstep(164.,201.,radius));
        float drift = uTime * (.002 + .002 * uWind);
        vec2 wisps = texture2D(wind,point.xz * vec2(.007,.024) - vec2(drift,.001 * uTime)).rg;
        float bank = smoothstep(.43,.85,wisps.r + .24 * (wisps.g - .5));
        float silver = pow(max(0.,dot(normalize(ray),moon)),6.);
        vec3 tint = mix(vec3(.09,.173,.314),vec3(.32,.42,.58),silver);
        float altitude = smoothstep(12.,56.,cameraPosition.y);
        float fade = smoothstep(19.,62.,length(ray)) * mix(smoothstep(66.,104.,radius),1.,altitude);
        gl_FragColor = vec4(tint, (.015 + .29 * bank) * fade * edge);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -1;
  return mesh;
}

export function horizon(ctx: Ctx, group: THREE.Group, maps: Landscape, moon: THREE.Vector3) {
  if (!maps.spruce || !maps.quay) {
    group.add(paintedSkybox(maps.ridge));
    return;
  }
  const forest = firs(ctx, maps.spruce);
  group.add(forest.mesh, town(ctx, maps.quay), valley(ctx, maps, maps.quay, moon, forest.shade),
    range(ctx, maps, moon, false), range(ctx, maps, moon, true), valleyMist(ctx, maps.wind, moon));
}
