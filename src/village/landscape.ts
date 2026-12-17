import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { groundHeight, hearth, marketFir, pond, type Site } from './layout';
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
    uniforms: { ...maps, pond: { value: pond }, hearth: {value:hearth}, marketFir: {value:marketFir},
      parcels:{value:0} },
    defines: tier>0 ? { RINK:1 } : {},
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
      uniform vec3 hearth, marketFir;
      uniform float parcels;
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
        if (ground.x < -10. && ground.y > 10.) {
          vec2 feet = ground-marketFir.xz;
          float shadow = .18+.82*smoothstep(.03,.76,dot(feet,feet));
          if (parcels>0.) {
            vec2 offset = vec2(-feet.x-feet.y,feet.x-feet.y)*.7071;
            if (parcels>1.) offset.x = -abs(offset.x);
            offset += vec2(.352,-.442);
            shadow *= .14+.86*smoothstep(.009,.119,dot(offset,offset));
            colour += gold*.175*exp(-.93*dot(feet,feet));
          }
          colour *= shadow;
        }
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
          #ifdef RINK
            float ribbon = clamp(.5+(ground.x-pond.x)/11.2,0.,1.);
            vec3 source = vec3(pond.x-5.6+11.2*ribbon,2.94-2.83*ribbon*(1.-ribbon),pond.y-5.9);
            float ripple = .5+.5*cos(37.7*ribbon+3.*drifts-.9);
            vec3 hue = mix(vec3(.062,.54,.59),vec3(1.,.43,.092),ripple*ripple);
            vec2 offset = ground-source.xz;
            sheet += hue*(.27*exp(-.32*dot(offset,offset))+.42*echo(reflection,source,156.))*uReveal;
          #endif
          sheet += vec3(.24,.37,.46)*smoothstep(.69,1.05,shore)*powder;
          colour = mix(sheet,colour,smoothstep(.94,1.075,shore));
        }
        #ifdef RINK
          vec2 gap = ground-hearth.xz;
          colour += vec3(1.,.33,.068)*exp(-.97*dot(gap,gap))*(.93+.11*sin(uTime*9.))*uReveal;
        #endif
        gl_FragColor = vec4(atmosphere(colour,length(eye)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ground = new THREE.Mesh(relief(tier,sites),material);
  ground.name = 'snow/streets';
  return ground;
}

export function footprints(ctx: Ctx, terrain: THREE.BufferGeometry) {
  const {tier} = ctx.quality;
  const steps = 16+tier*2, fixed = steps*2, capacity = tier===0 ? fixed : fixed+64;
  const arrival = { value: -1 };
  const clock = ctx.uniforms.uTime;
  const tracks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.189,.347).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {uTime:clock, arrival},
    vertexShader: `
      uniform float uTime, arrival;
      varying float visibility;
      varying vec2 tread;
      void main() {
        tread = uv*2.-1.;
        float birth = instanceMatrix[0].w;
        float age = birth<0. ? (arrival<0. ? 0. : uTime-arrival+3.) : uTime-birth;
        visibility = 1.-smoothstep(3.,10.,age);
        vec3 world = (instanceMatrix*vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec2 tread;
      varying float visibility;
      void main() {
        vec2 toe = (tread-vec2(0.,.29))*vec2(1.23,1.58);
        vec2 heel = (tread+vec2(0.,.584))*vec2(1.49,3.12);
        float edge = min(length(toe),length(heel));
        float light = smoothstep(.64,.94,edge)*smoothstep(-.54,.56,tread.x);
        float stripe = smoothstep(.13,.55,sin(45.*tread.y+3.*abs(tread.x)));
        gl_FragColor = vec4(mix(vec3(.018,.034,.061),vec3(.47,.61,.81),light),
          visibility*(.63+.21*stripe)*(1.-smoothstep(.87,1.075,edge)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), capacity);
  tracks.count = fixed;
  tracks.frustumCulled = false;
  tracks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tracks.name = 'snow/two-trails';
  for (const side of [-1,1]) {
    for (let index = 0; index < steps; index++) {
      const fraction = index / (steps-1);
      const spread = THREE.MathUtils.smoothstep(fraction,.33,1);
      const east = (.46 + 2.4*spread)*side + .24*Math.sin(5*fraction) + (index%2 ? .086 : -.086);
      const south = 4.58 + fraction*7.96 + .096*side;
      const pose = new THREE.Matrix4().makeRotationY(.09*side + .51*side*spread + (index%2 ? .087 : -.087));
      pose.scale(new THREE.Vector3(1,1,side > 0 ? 1 : .85)).setPosition(east,.009,south);
      pose.elements[3] = -1;
      tracks.setMatrixAt(index + (side > 0 ? steps : 0),pose);
    }
  }
  const start = new THREE.Vector3(), pose = new THREE.Matrix4();
  let next = fixed, walking = false, vfx = false;
  const vertices = terrain.attributes.position;
  const segments = Math.sqrt(vertices.count)-1;
  function surface(east: number, south: number) {
    const column = (east+80)*segments/160, row = (south+80)*segments/160;
    const across = Math.floor(column), along = Math.floor(row);
    const left = along*(segments+1)+across, right = left+segments+2;
    const dx = column-across, dz = row-along;
    const first = vertices.getY(left+1), second = vertices.getY(right-1);
    return dx+dz<=1 ? (1-dx-dz)*vertices.getY(left)+dx*first+dz*second
      : (dx+dz-1)*vertices.getY(right)+(1-dz)*first+(1-dx)*second;
  }
  function trail() {
    let previousEast = Infinity, previousSouth = Infinity, side = 1;
    return (feet?: {x:number; y:number; z:number}) => {
      if (!feet || Math.abs(feet.y-groundHeight(feet.x,feet.z))>.075 ||
          Math.hypot((feet.x-pond.x)/pond.z,(feet.z-pond.y)/pond.w)<1.06 || Math.hypot(feet.x,feet.z)>71) {
        previousEast = Infinity;
        return;
      }
      const dx = feet.x-previousEast, dz = feet.z-previousSouth, step = Math.hypot(dx,dz);
      if (step<.46) return;
      previousEast = feet.x;
      previousSouth = feet.z;
      if (step>1.4) return;
      const east = feet.x+side*.095*dz/step, south = feet.z-side*.095*dx/step;
      side *= -1;
      pose.makeRotationY(Math.atan2(-dx,-dz)+.086*side);
      const values = pose.elements;
      const gradientX = (surface(east+.08,south)-surface(east-.08,south))/.16;
      const gradientZ = (surface(east,south+.08)-surface(east,south-.08))/.16;
      values[1] = values[0]*gradientX+values[2]*gradientZ;
      values[9] = values[8]*gradientX+values[10]*gradientZ;
      values[3] = clock.value;
      pose.setPosition(start.set(east,surface(east,south)+.013,south));
      tracks.setMatrixAt(next++,pose);
      tracks.count = Math.max(tracks.count,next);
      if (next===capacity) next=fixed;
      tracks.instanceMatrix.needsUpdate = true;
    };
  }
  const local = trail(), remote = trail();
  function partner(event: Event) {
    const peer = (event as CustomEvent).detail;
    remote(walking ? peer?.position : undefined);
  }
  if (tier>0) ctx.bus.addEventListener('net:partner',partner);
  function update(inside: boolean) {
    if (!tier) return;
    const active = !!ctx.player?.active && !inside;
    if (active && !walking) vfx = !!ctx.scene.getObjectByName('vfx');
    walking = active;
    if (!ctx.player?.active) arrival.value = -1;
    else if (arrival.value<0) arrival.value = clock.value;
    if (!walking) remote();
    local(active && !vfx ? ctx.player?.position : undefined);
  }
  return {tracks,update,dispose() {ctx.bus.removeEventListener('net:partner',partner);} };
}
