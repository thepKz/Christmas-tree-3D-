import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { randomSequence, type Landscape } from './assets';

export type PineSite = { position: THREE.Vector3; height: number; angle: number; width: number };

function drift(east: number, south: number, cabin: THREE.Vector3) {
  const distance = Math.hypot(east, south);
  const lodgeDistance = Math.hypot(east - cabin.x, south - cabin.z);
  const clearing = THREE.MathUtils.smoothstep(distance, 1.7, 6) * THREE.MathUtils.smoothstep(lodgeDistance, 4, 7);
  const ridge = THREE.MathUtils.smoothstep(distance, 6, 31);
  const waves = Math.sin(east * .42 + south * .34) + Math.cos(south * .62 - east * .33);
  const snow = .075 * Math.sin(east * 1.6) * Math.cos(south * 1.85) + .064 * waves;
  return clearing * (snow + ridge * (.73 + .23 * waves + .32 * Math.sin(east * .64 + south * .11)));
}

export function pineSites(tier: Tier, cabin: THREE.Vector3) {
  const random = randomSequence(513);
  const sites: PineSite[] = [];
  const clusters = [[-11.9,-16,8.4], [14.3,-16,8.6], [-10,-21,5.3], [13.7,-21,6.6], [-14.3,-14,6.2]];
  for (const [east, south, height] of clusters) {
    const position = new THREE.Vector3(east, drift(east, south, cabin) - .29, south);
    sites.push({ position, height, angle: random() * Math.PI * 2, width: .88 + random() * .25 });
  }
  const rings = [[5, 5, 5], [9, 9, 11], [13, 15, 19]][tier];
  rings.forEach((count, ring) => {
    const halfGap = [.9, .73, .045][ring];
    for (let index = 0; index < count; index++) {
      const angle = halfGap + (index + .18 + random() * .64) / count * (Math.PI * 2 - halfGap * 2);
      const radius = 15.7 + ring * 8.9 + random() * 6.3;
      const east = Math.sin(angle) * radius;
      const south = -Math.cos(angle) * radius;
      const position = new THREE.Vector3(east, drift(east, south, cabin) - .29, south);
      const height = 4.5 + random() * 4.7 + ring * .4;
      sites.push({ position, height, angle: random() * 2 * Math.PI, width: .8 + random() * .44 });
    }
  });
  return sites;
}

function terrain(tier: Tier, sites: PineSite[], cabin: THREE.Vector3) {
  const segments = [60, 96, 148][tier];
  const rings = [27, 52, 82][tier];
  const positions = [0, 0, 0];
  const exposure = [1];
  const indices = [];
  for (let ring = 1; ring <= rings; ring++) {
    const fraction = ring / rings;
    const radius = 4 * fraction + 65 * fraction ** 2.62;
    for (let segment = 0; segment < segments; segment++) {
      const angle = segment * 2 * Math.PI / segments;
      const east = radius * Math.sin(angle);
      const south = radius * Math.cos(angle);
      const vertex = positions.length / 3;
      const next = segment === segments - 1 ? vertex + 1 - segments : vertex + 1;
      positions.push(east, drift(east, south, cabin), south);
      if (ring === 1) indices.push(0, vertex, next);
      else indices.push(vertex - segments, vertex, next, vertex - segments, next, next - segments);
      let shade = 0;
      if (radius > 9) {
        for (const site of sites) {
          const lateral = (east - site.position.x) / site.height;
          const depth = (south - site.position.z) / site.height;
          const shadow = 4 * (depth - .13) ** 2 + 14 * (lateral - depth * .22) ** 2;
          shade = Math.max(shade, .82 * Math.max(0, 1 - shadow) ** 2);
        }
      }
      exposure.push(1 - shade);
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setIndex(indices);
  surface.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surface.setAttribute('sunlight', new THREE.Float32BufferAttribute(exposure, 1));
  surface.computeVertexNormals();
  return surface;
}

export function parcelShadow(presents: THREE.Group) {
  const size = 96;
  const pixels = new Uint8Array(size * size);
  const vertex = new THREE.Vector3();
  presents.updateMatrixWorld();
  presents.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const positions = child.geometry.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      vertex.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld);
      if (vertex.y > .09) continue;
      const column = Math.round((.5 + vertex.x / 4) * size);
      const row = Math.round((.5 + vertex.z / 4) * size);
      for (let down = -6; down <= 6; down++) {
        for (let across = -6; across <= 6; across++) {
          const offset = (row + down) * size + column + across;
          pixels[offset] = Math.max(pixels[offset], 255 - 8 * (across * across + down * down));
        }
      }
    }
  });
  const shade = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  shade.minFilter = shade.magFilter = THREE.LinearFilter;
  shade.needsUpdate = true;
  return shade;
}

export function snowfield(ctx: Ctx, maps: Landscape, sites: PineSite[], cabin: THREE.Vector3, shadow: THREE.Texture) {
  const surface = terrain(ctx.quality.tier, sites, cabin);
  const snow = new THREE.ShaderMaterial({
    name: 'Windblown powder',
    uniforms: {
      ...ctx.uniforms, grains: { value: maps.snow }, boots: { value: maps.treads },
      noiseMap: { value: maps.wind }, lodge: { value: new THREE.Vector2(cabin.x, cabin.z) },
      parcels: { value: shadow },
    },
    vertexShader: `
      attribute float sunlight;
      varying vec3 point, slope;
      varying float direct;
      void main() {
        point = position;
        slope = normal;
        direct = sunlight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 point, slope;
      varying float direct;
      uniform vec2 lodge;
      uniform float uTime, uReveal;
      uniform sampler2D grains, boots, noiseMap, parcels;
      void main() {
        vec2 ground = point.xz;
        vec3 eye = cameraPosition - point;
        float distanceToEye = length(eye);
        float radiusSq = dot(ground,ground);
        vec3 powder = texture2D(grains, ground * vec2(.37,-.37)).rgb;
        vec2 trail = vec2(point.x - .32 + .50 * sin(.68*point.z - .45), point.z - 1.4);
        vec3 tread = texture2D(boots, vec2(.5 + trail.x * 1.64, -trail.y * .41)).rgb;
        float mask = smoothstep(.0,.16,trail.y) * (1. - smoothstep(7.,9.,trail.y));
        vec2 normalXZ = (powder.rg - .5) * .42 + (tread.rg - .502) * mask * 1.3;
        vec3 crystal = normalize(slope + vec3(normalXZ.x, 0., normalXZ.y));
        float compression = 1. + mask * (tread.b - .722) * 1.03;
        vec3 light = normalize(vec3(-.32,.77,-1.));
        float lambert = max(dot(crystal, light),0.) * direct;
        vec3 frost = vec3(.038,.077,.151) + vec3(.137,.192,.288) * lambert;
        float contact = (1. - .87 * exp(-radiusSq * .83)) * (.34 + .66 * direct);
        vec2 treeShade = ground - vec2(.41,1.2);
        contact *= 1. - .42 * exp(-dot(treeShade * vec2(.63,.21), treeShade));
        vec2 porch = ground - lodge;
        contact *= 1. - .87 * exp(-.15 * dot(porch, porch));
        vec2 spill = porch - vec2(-1.,3.46);
        float lamps = exp(-.256 * dot(spill, spill));
        float pools = exp(-.24 * radiusSq) * smoothstep(.17,2.2,radiusSq);
        vec3 color = frost * contact + vec3(.59,.231,.047) * (pools * uReveal + .85 * lamps);
        float occlusion = texture2D(parcels, ground * .25 + .5).r;
        color *= (.38 + .85 * powder.b) * compression * (1. - .66 * occlusion);
        vec2 flecks = texture2D(noiseMap, ground * .205, -1.).gb;
        float specular = max(dot(crystal, normalize(light + normalize(eye))), 0.);
        float glint = smoothstep(.889,.996,flecks.y) * pow(specular, 32.);
        glint *= .6 + .4 * sin(flecks.x * 126. + uTime * 2.7);
        color += vec3(3.8,4.4,5.3) * glint * contact * (1. - smoothstep(5.,15.,distanceToEye));
        float depth = smoothstep(9.,53.,distanceToEye);
        vec3 haze = mix(vec3(.047,.085,.146), vec3(.018,.037,.071), smoothstep(28.,59.,distanceToEye));
        gl_FragColor = vec4(mix(color, haze, depth), 1.);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(surface, snow);
}

export function mist(ctx: Ctx, maps: Landscape) {
  const material = new THREE.ShaderMaterial({
    name: 'Moon shafts and ground mist', transparent: true, depthWrite: false, side: THREE.BackSide,
    uniforms: { ...ctx.uniforms, noiseMap: { value: maps.wind } },
    vertexShader: `
      varying vec3 point;
      void main() {
        point = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      uniform sampler2D noiseMap;
      uniform float uTime, uWind;
      void main() {
        float flow = uTime * (.004 + uWind * .008);
        vec2 curls = texture2D(noiseMap, point.xz * .022 + vec2(-flow, point.y*.081)).rg;
        float height = max(0., point.y);
        float bank = smoothstep(.0,.65,height) * exp(-height * .97) * (.2 + curls.x + .45*curls.y);
        float offset = point.x + .38*height + .15*curls.y;
        float streaks = exp(-.69 * pow(abs(offset + 4.9),2.)) + .62 * exp(-1.3 * pow(abs(offset + 7.7),2.));
        float shafts = streaks * smoothstep(6.,14.,-point.z) * (.15 + curls.x) * smoothstep(.4,3.,height);
        float alpha = .26 * bank + .093 * shafts * (1. - smoothstep(3.,6.8,height));
        gl_FragColor = vec4(vec3(.275,.423,.639), alpha);
      }`,
  });
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 8, 56, 1, true), material);
  veil.position.y = 3;
  veil.renderOrder = -1;
  return veil;
}

export function smoke(ctx: Ctx, maps: Landscape, chimney: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    name: 'Woodsmoke', transparent: true, depthWrite: false,
    uniforms: { ...ctx.uniforms, noiseMap: { value: maps.wind } },
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords = uv;
        vec4 anchor = modelViewMatrix * vec4(0.,0.,0.,1.);
        anchor.xy += position.xy;
        gl_Position = projectionMatrix * anchor;
      }`,
    fragmentShader: `
      varying vec2 coords;
      uniform float uTime, uWind;
      uniform sampler2D noiseMap;
      void main() {
        float height = coords.y;
        vec2 roll = texture2D(noiseMap, coords * vec2(.41,.32) - vec2(.01,.039) * uTime).rg;
        float plume = coords.x - .5 - height * (.11 + .125*uWind + .16 * (roll.x - .5));
        float density = 1. - smoothstep(.0,.048 + height*.21,abs(plume));
        density *= smoothstep(.0,.045,height) * (1. - smoothstep(.04,1.,height));
        gl_FragColor = vec4(vec3(.36,.422,.56), density * (.16 + .42 * roll.y));
      }`,
  });
  const plume = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4).translate(0, 1.98, 0), material);
  plume.position.copy(chimney);
  return plume;
}
