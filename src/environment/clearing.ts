import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { randomSequence, type Landscape } from './assets';

export type PineSite = { position: THREE.Vector3; height: number; angle: number; width: number };

function drift(east: number, south: number, cabin: THREE.Vector3) {
  const distance = Math.hypot(east, south);
  const lodgeDistance = Math.hypot(east - cabin.x, south - cabin.z);
  const clearing = THREE.MathUtils.smoothstep(distance, 3.6, 7.3) * THREE.MathUtils.smoothstep(lodgeDistance, 4, 7);
  const ridge = THREE.MathUtils.smoothstep(distance, 6, 31);
  const waves = Math.sin(east * .42 + south * .34) + Math.cos(south * .62 - east * .33);
  const snow = .119 * Math.sin(east * 1.19) * Math.cos(south * 1.58) + .17 * waves;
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
      const skyline = 1 - .35 * THREE.MathUtils.smoothstep(-south, 28, 33);
      const height = (4.5 + random() * 4.7 + ring * .4) * skyline;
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
      const height = drift(east, south, cabin);
      positions.push(east, height, south);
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
      const banks = drift(east - 1.1, south, cabin) + drift(east + 1.1, south, cabin)
        + drift(east, south - 1.1, cabin) + drift(east, south + 1.1, cabin);
      const basin = THREE.MathUtils.smoothstep(banks * .25 - height, .005, .135);
      exposure.push((1 - shade) * (1 - .56 * basin));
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
        if (row + down < 0 || row + down >= size) continue;
        for (let across = -6; across <= 6; across++) {
          if (column + across < 0 || column + across >= size) continue;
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

export function snowfield(ctx: Ctx, maps: Landscape, sites: PineSite[], house: THREE.Group, shadow: THREE.Texture) {
  const cabin = house.position;
  const steps = house.localToWorld(new THREE.Vector3(0, 0, 3.83));
  const surface = terrain(ctx.quality.tier, sites, cabin);
  const snow = new THREE.ShaderMaterial({
    name: 'Windblown powder',
    uniforms: {
      ...ctx.uniforms, grains: { value: maps.snow }, boots: { value: maps.treads },
      noiseMap: { value: maps.wind }, lodge: { value: new THREE.Vector2(cabin.x, cabin.z) },
      threshold: { value: new THREE.Vector2(steps.x, steps.z) }, parcels: { value: shadow },
      ice: { value: maps.ice }, garland: { value: maps.afterglow },
    },
    vertexShader: `
      attribute float sunlight;
      uniform vec2 threshold;
      varying vec3 point, slope;
      varying vec2 track;
      varying float direct;
      float lane(float south) {
        float bend = 2.26 + .21 * sin(.77 * south + 2.5) - 1.23 * smoothstep(-.48,4.,south);
        return mix(bend, threshold.x, smoothstep(0.,-threshold.y,-south));
      }
      void main() {
        point = position;
        track = vec2(lane(point.z), (lane(point.z + .1) - lane(point.z - .1)) * 5.);
        slope = normal;
        direct = sunlight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 point, slope;
      varying vec2 track;
      varying float direct;
      uniform vec2 lodge, threshold;
      uniform float uTime, uReveal, uDawn;
      uniform sampler2D grains, boots, noiseMap, parcels, ice, garland;

      vec3 mirroredTree(vec2 ground, vec2 ripples) {
        float distanceXZ = max(length(cameraPosition.xz), .01);
        vec2 forward = cameraPosition.xz / distanceXZ;
        float depth = dot(ground, forward);
        float across = dot(ground, vec2(forward.y,-forward.x));
        float scale = distanceXZ / max(distanceXZ - depth, .1);
        vec2 image = vec2(across, depth * cameraPosition.y / distanceXZ - point.y) * scale;
        image += ripples * vec2(.19,.34);
        vec2 coords = (image + vec2(2.3,.28)) / vec2(4.6,5.2);
        float reveal = smoothstep(0.,.23,uReveal - .72 * max(0.,coords.y));
        vec3 reflection = texture2D(garland, coords, .5).rgb;
        float envelope = 1. - smoothstep(.42,.5,max(abs(coords.x-.5),abs(coords.y-.5)));
        return reflection * reveal * envelope * (1. - smoothstep(.7,5.,image.y));
      }

      void main() {
        vec2 ground = point.xz;
        vec3 eye = cameraPosition - point;
        float distanceToEye = length(eye);
        float radiusSq = dot(ground,ground);
        vec3 powder = texture2D(grains, ground * vec2(.37,-.37)).rgb;
        vec2 swirl = texture2D(noiseMap, ground * .083).rg - .5;
        float across = (point.x - track.x) * inversesqrt(1. + track.y * track.y);
        vec2 trail = vec2(across, 5. - point.z - track.y * across);
        float mask = smoothstep(0.,.45,trail.y) * smoothstep(-.15,.35,point.z - threshold.y);
        vec3 tread = texture2D(boots, vec2(.5 + trail.x * 1.39, trail.y * .39)).rgb;
        vec2 normalXZ = (powder.rg - .5) * .54 + (tread.rg - .502) * mask * 1.42;
        vec3 crystal = normalize(slope + vec3(normalXZ.x, 0., normalXZ.y));
        float compression = clamp(1. + mask * (tread.b - .722) * 1.51,.16,1.33);
        vec3 light = normalize(mix(vec3(-.18,.59,-1.),vec3(.8,.32,-.6),uDawn));
        float lambert = max(dot(crystal, light),0.) * direct;
        vec3 frost = vec3(.009,.024,.076) + vec3(.18,.268,.393) * lambert * lambert;
        frost *= (.24 + powder.b) * (.42 + .58 * direct);
        float contact = 1. - .96 * exp(-radiusSq * .78);
        vec2 treeShade = ground - vec2(.28,1.18);
        contact *= 1. - .56 * exp(-dot(treeShade * vec2(.53,.18), treeShade));
        vec2 porch = ground - lodge;
        contact *= 1. - .87 * exp(-.15 * dot(porch, porch));
        vec2 spill = ground - threshold;
        float lamps = exp(-.245 * dot(spill, spill)) * (.93 + .07 * sin(uTime * 2.4));
        frost += uDawn * (vec3(.1,.15,.27) + lambert * vec3(.62,.39,.26)) * powder.b;
        vec3 color = frost * contact + vec3(.72,.228,.033) * lamps * (1.-.6*uDawn);
        float path = mask * (1. - smoothstep(.09,.54,abs(trail.x) + .18 * swirl.x));
        float glaze = (1. - smoothstep(11.,30.,radiusSq + 16. * swirl.x)) * (1. - .57 * path);
        float veins = texture2D(ice, .5 + ground * vec2(.099,-.099)).r;
        vec3 glass = vec3(.005,.013,.041) + vec3(.021,.095,.16) * veins * veins;
        float grazing = 1. - clamp(eye.y / max(distanceToEye,.01),0.,1.);
        glass += vec3(.011,.04,.113) * grazing * grazing * (.9 + swirl.y);
        glass += uDawn * (vec3(.03,.052,.1) + grazing*vec3(.22,.152,.16)) * (.83+.23*swirl.y);
        glass *= contact;
        vec2 ripples = swirl * .47 + powder.rg - .5;
        glass += mirroredTree(ground, ripples) * (1.52 - .48 * veins) * smoothstep(.02,.8,radiusSq);
        color = mix(color, glass, glaze);
        float occlusion = texture2D(parcels, ground * .25 + .5).r;
        color *= compression * (1. - .93 * occlusion);
        float depth = smoothstep(10.,48.,distanceToEye);
        vec3 haze = mix(vec3(.039,.086,.174), vec3(.016,.039,.094), smoothstep(28.,59.,distanceToEye));
        gl_FragColor = vec4(mix(color, haze + uDawn * vec3(.146,.18,.269), depth), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const field = new THREE.Mesh(surface, snow);
  field.add(glints(ctx, surface));
  return field;
}

function glints(ctx: Ctx, surface: THREE.BufferGeometry) {
  const random = randomSequence(2912);
  const triangles = surface.index!;
  const vertices = surface.attributes.position;
  const point = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const positions = [];
  for (let index = 0; index < triangles.count; index += 3) {
    if (random() > .34) continue;
    point.fromBufferAttribute(vertices, triangles.getX(index));
    point.lerp(corner.fromBufferAttribute(vertices, triangles.getX(index + 1)), random());
    point.lerp(corner.fromBufferAttribute(vertices, triangles.getX(index + 2)), random());
    if (point.lengthSq() > 144 || point.lengthSq() < 1.6) continue;
    positions.push(point.x, point.y + .012, point.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    name: 'Diamond dust', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...ctx.uniforms, flareSize: { value: [7, 10, 13][ctx.quality.tier] } },
    vertexShader: `
      uniform float uTime, uReveal, flareSize, uDawn;
      varying vec3 radiance;
      void main() {
        vec3 eye = cameraPosition - position;
        float phase = dot(position,vec3(63.4,97.3,31.7));
        float alignment = dot(normalize(eye), vec3(1.9,4.2,3.8));
        float pulse = sin(phase + alignment + uTime * (1.2 + fract(phase) * 1.75));
        float spark = pow(max(0.,pulse),12.);
        float warm = (1. - smoothstep(1.2,3.8,length(position))) * uReveal;
        vec3 tint = mix(vec3(.47,.81,1.),vec3(1.,.58,.23),warm);
        float fade = 1. - smoothstep(8.,18.,length(eye));
        radiance = tint * fade * (.13 + (5.7 + 4.6*uDawn) * spark);
        gl_PointSize = 2. + flareSize * spark * fade * (.32 + .68 * fract(phase * 13.));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 radiance;
      void main() {
        vec2 offset = abs(gl_PointCoord * 2. - 1.);
        float core = exp(-15. * dot(offset, offset));
        float crossLight = exp(-15. * min(offset.x,offset.y) - 3. * max(offset.x,offset.y));
        gl_FragColor = vec4(radiance, core + crossLight * .65);
      }`,
  });
  return new THREE.Points(geometry, material);
}

export function mist(ctx: Ctx, maps: Landscape, direction: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    name: 'Moon shafts and ground mist', transparent: true, depthWrite: false, side: THREE.BackSide,
    uniforms: { ...ctx.uniforms, noiseMap: { value: maps.wind }, moonDirection: { value: direction } },
    vertexShader: `
      varying vec3 point;
      void main() {
        point = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      uniform sampler2D noiseMap;
      uniform vec3 moonDirection;
      uniform float uTime, uWind, uDawn;
      void main() {
        float flow = uTime * .0068 + .018 * (uWind - .35);
        vec2 curls = texture2D(noiseMap, point.xz * .041 + vec2(-flow, point.y*.086)).rg;
        float height = max(0., point.y);
        float wisps = height - 1.03 - 1.6 * (curls.x - .5);
        float bank = exp(-1.38 * wisps * wisps) * (.11 + curls.y * .31);
        vec3 ray = normalize(point - cameraPosition);
        float fan = (ray.x - moonDirection.x) / max(.035, moonDirection.y - ray.y);
        float shafts = exp(-28. * (fan+.32)*(fan+.32)) + .62 * exp(-72. * (fan-.18)*(fan-.18));
        shafts *= smoothstep(.48,.91,-ray.z) * (.12 + .12 * curls.x) * smoothstep(.1,2.5,height);
        float fade = smoothstep(2.,9.,distance(point,cameraPosition)) * (1. - smoothstep(4.,6.85,height));
        float alpha = (bank + shafts * (1. - uDawn)) * smoothstep(-.73,.36,point.y) * fade;
        vec3 vapor = mix(vec3(.104,.237,.464),vec3(.37,.36,.52),curls.x * .44);
        gl_FragColor = vec4(vapor + uDawn*vec3(.35,.184,.098), alpha);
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
        anchor.xy += position.xy * length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * anchor;
      }`,
    fragmentShader: `
      varying vec2 coords;
      uniform float uTime, uWind;
      uniform sampler2D noiseMap;
      void main() {
        float height = coords.y;
        vec2 roll = texture2D(noiseMap, coords * vec2(.41,.32) - vec2(.01,.039) * uTime).rg;
        float plume = coords.x - .5 - height * (.13 + .145*uWind + .39 * (roll.x - .5));
        plume += .029 * sin(height * 11. - uTime * .87) * smoothstep(0.,.45,height);
        float density = 1. - smoothstep(.0,.048 + height*.21,abs(plume));
        density *= smoothstep(.0,.045,height) * (1. - smoothstep(.04,1.,height));
        gl_FragColor = vec4(vec3(.43,.451,.625), density * (.19 + .5 * roll.y));
      }`,
  });
  const plume = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4).translate(0, 1.98, 0), material);
  plume.position.copy(chimney);
  return plume;
}
