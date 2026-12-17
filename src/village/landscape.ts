import * as THREE from 'three';
import type { Tier } from '../types';
import { groundHeight, pond, type Site } from './layout';
import { haze, type Paints } from './materials';

function relief(tier: Tier, sites: Site[]) {
  const steps = [82,110,160][tier];
  const geometry = new THREE.PlaneGeometry(160,160,steps,steps).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  const pools = new Float32Array(position.count * 2);
  const approaches = new Float32Array(position.count);
  for (let index = 0; index < position.count; index++) {
    const east = position.getX(index), south = position.getZ(index);
    position.setY(index,groundHeight(east,south));
  }
  for (const { kind, width, depth, center, yaw } of sites) {
    const sine = Math.sin(yaw), cosine = Math.cos(yaw);
    const lamp = kind === 'lamp_post';
    const entrance = ['house_01','house_04','house_07'].includes(kind) && center.lengthSq()<24**2;
    const lit = kind.startsWith('house') || kind.startsWith('stall') || kind === 'church' || kind === 'cabin';
    for (let index = 0; index < position.count; index++) {
      const east = position.getX(index) - center.x, south = position.getZ(index) - center.z;
      if (east * east + south * south > 169) continue;
      const side = east * cosine - south * sine, front = east * sine + south * cosine;
      if (entrance) {
        const apron = Math.hypot(side,front-depth*.5-1.95);
        approaches[index] = Math.max(approaches[index],1-THREE.MathUtils.smoothstep(apron,3.7,6.5));
      }
      const edge = Math.max(Math.abs(side) - width * .5, Math.abs(front) - depth * .5, 0);
      const shadow = Math.exp(-1.7 * edge * edge) * (lamp ? .3 : .74);
      pools[2 * index] = Math.max(pools[2 * index],shadow);
      if (lit || lamp) {
        const falloff = lamp ? (east*east + south*south) * .18 : (side / (width*.6)) ** 2 + ((front - depth*.5) / 2.4) ** 2;
        pools[2 * index + 1] += Math.exp(-falloff) * (lamp ? 1 : .54);
      }
    }
  }
  geometry.setAttribute('pools',new THREE.BufferAttribute(pools,2));
  geometry.setAttribute('approaches',new THREE.BufferAttribute(approaches,1));
  geometry.computeVertexNormals();
  return geometry;
}

export function landscape(tier: Tier, sites: Site[], maps: Paints) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...maps, pond: { value: pond } },
    vertexShader: `
      attribute vec2 pools;
      attribute float approaches;
      varying float porch;
      varying vec2 lighting;
      varying vec3 point, slope;
      void main() {
        point = position;
        slope = normal;
        lighting = pools;
        porch = approaches;
        gl_Position = projectionMatrix * viewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 lighting;
      varying float porch;
      varying vec3 point, slope;
      uniform vec4 pond;
      uniform sampler2D snow, cobbles, ice;
      uniform float uReveal, uTime;
      ${haze}
      float echo(vec3 ray, vec3 source, float blur) {
        vec3 target = normalize(source-point);
        vec3 offset = (ray-target)*vec3(1.,.28,1.);
        return exp(-dot(offset,offset)*blur);
      }
      void main() {
        vec2 ground = point.xz;
        float radius = length(ground);
        vec3 eye = cameraPosition - point;
        vec3 view = normalize(eye);
        vec3 powder = texture2D(snow,ground*.39).rgb;
        vec3 stone = texture2D(cobbles,ground*.23).rgb;
        float drifts = texture2D(snow,ground*.073).r;
        float edge = min(abs(radius-15.5),min(abs(ground.x),abs(ground.y)));
        float arcade = abs(ground.x+ground.y)*.7071;
        if (ground.x < -8. && ground.y > 8. && radius < 35.) edge = min(edge,arcade);
        float lane = 1.-smoothstep(1.32,2.12,edge+(drifts-.75)*2.4);
        float court = 1.-smoothstep(13.46,14.,radius);
        float thaw = smoothstep(.45,.85,1.-drifts + .49*lane + .31*court + .22*lighting.y);
        float worn = max(.16*court,thaw)*smoothstep(1.3,3.9,radius);
        vec3 glazed = stone * vec3(.3,.45,.67) + vec3(.013,.027,.064);
        vec3 colour = mix(powder * vec3(.203,.29,.447), glazed, worn);
        colour *= .88+.31*dot(slope,vec3(.73,.16,-.52));
        colour *= (1.-lighting.x) * (.21+.79*smoothstep(.62,3.45,radius));
        vec3 frost = powder * vec3(.022,.051,.132) * (.75+.33*slope.y) + .28*worn*glazed;
        colour = mix(colour,frost*(1.-.78*lighting.x),porch);
        vec3 gold = vec3(1.,.455,.136);
        float lamps = (.28+.72*uReveal)*lighting.y;
        if (ground.x < -10. && ground.y > 10.) lamps += uReveal*.57*exp(-.31*arcade*arcade)*
          (exp(-.31*(radius-22.)*(radius-22.)) + exp(-.31*(radius-28.)*(radius-28.)));
        colour += gold * lamps * (.14+.23*powder.r);
        vec3 glint = normalize(slope + vec3(powder.r-drifts,0.,powder.b-.88)*.38);
        vec3 ray = reflect(-view,glint);
        float streak = echo(ray,vec3(0.,4.5,0.),76.) + .36*echo(ray,vec3(0.,7.2,0.),28.);
        colour += gold * uReveal * (streak*(.085+.39*worn)+.22*exp(-.058*radius*radius));
        float shore = length((ground-pond.xy)/pond.zw) + .18*(drifts-.74);
        if (shore < 1.13) {
          vec3 frozen = texture2D(ice,ground*.123).rgb;
          vec3 reflection = reflect(-view,normalize(vec3(.09*(frozen.b-.12),1.,.028*(drifts-.7))));
          vec3 sky = vec3(.018,.062,.137) + vec3(.064,.17,.206)*pow(1.-max(0.,view.y),3.);
          float shimmer = .5+.5*sin(10.*reflection.x+3.*sin(reflection.z*5.+uTime*.064));
          vec3 sheet = sky + frozen * vec3(.63,.76,.82) + shimmer*vec3(.038,.054,.12);
          float mirrored = echo(reflection,vec3(pond.x-5.6,3.3,pond.y-5.9),1030.)
            + echo(reflection,vec3(pond.x+5.6,3.3,pond.y-5.9),1030.);
          sheet += gold*(mirrored*.78+.12*streak)*(.36+.64*uReveal);
          sheet += vec3(.24,.37,.46)*smoothstep(.69,1.05,shore)*powder;
          colour = mix(sheet,colour,smoothstep(.94,1.075,shore));
        }
        gl_FragColor = vec4(atmosphere(colour,length(eye)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ground = new THREE.Mesh(relief(tier,sites),material);
  ground.name = 'snow/streets';
  return ground;
}

export function footprints(tier: Tier) {
  const steps = 16 + tier * 2;
  const tracks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.189,.347).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 tread;
      void main() {
        tread = uv*2.-1.;
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 tread;
      void main() {
        vec2 toe = (tread-vec2(0.,.29))*vec2(1.23,1.58);
        vec2 heel = (tread+vec2(0.,.584))*vec2(1.49,3.12);
        float edge = min(length(toe),length(heel));
        float light = smoothstep(.64,.94,edge)*smoothstep(-.54,.56,tread.x);
        float stripe = smoothstep(.13,.55,sin(45.*tread.y+3.*abs(tread.x)));
        gl_FragColor = vec4(mix(vec3(.018,.034,.061),vec3(.47,.61,.81),light),
          (.63+.21*stripe)*(1.-smoothstep(.87,1.075,edge)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), steps*2);
  tracks.name = 'snow/two-trails';
  for (const side of [-1,1]) {
    for (let index = 0; index < steps; index++) {
      const fraction = index / (steps-1);
      const spread = THREE.MathUtils.smoothstep(fraction,.33,1);
      const east = (.46 + 2.4*spread)*side + .24*Math.sin(5*fraction) + (index%2 ? .086 : -.086);
      const south = 4.58 + fraction*7.96 + .096*side;
      const pose = new THREE.Matrix4().makeRotationY(.09*side + .51*side*spread + (index%2 ? .087 : -.087));
      pose.scale(new THREE.Vector3(1,1,side > 0 ? 1 : .85)).setPosition(east,.009,south);
      tracks.setMatrixAt(index + (side > 0 ? steps : 0),pose);
    }
  }
  return tracks;
}
