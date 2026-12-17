import * as THREE from 'three';
import type { Tier } from '../types';
import type { Anchors } from './architecture';
import { Batch } from './batch';
import { cottageShape } from './craft';
import { hearth, pond, type Site } from './layout';
import { haze, type Paints } from './materials';

interface Flare { point: THREE.Vector3; size: number; tint: number }

function billboards(points: Flare[], maps: Paints, vapour: boolean) {
  const billow = vapour && !!maps.flame;
  const material = new THREE.ShaderMaterial({
    uniforms: maps, defines: billow ? { BILLOW: 1 } : vapour ? { VAPOUR: 1 } : {},
    transparent: true, depthWrite: false, blending: vapour ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uWind;
      varying vec2 local;
      varying vec3 tint;
      varying float fade, phase;
      void main() {
        vec3 point = instanceMatrix[3].xyz;
        float size = instanceMatrix[0].x;
        float range = length(cameraPosition - point);
        phase = dot(point,vec3(1.4,2.3,3.1));
        local = uv;
        tint = instanceColor;
        vec4 center = viewMatrix * vec4(point,1.);
        #ifdef BILLOW
          float layer = instanceMatrix[1].y;
          fade = 1.-smoothstep(30.,52.,range);
          if (layer < 0.) {
            phase = -1.;
            center.xy += vec2(position.x*.86,position.y*(1.+.057*sin(9.*uTime)))*size;
          } else {
            float age = fract(layer + uTime*(size<2. ? .59 : .255) + phase*.13);
            age *= .66+.34*age;
            float gust = (.17+.51*uWind)*age*age;
            float curl = .049*age*sin(phase+10.*age-1.6*uTime);
            vec3 drift = vec3(gust+curl,age,.36*gust-curl);
            center = viewMatrix*vec4(point+size*drift,1.);
            center.xy += position.xy*size*(.125+.45*age);
            fade *= smoothstep(0.,.035,age)*(1.-smoothstep(.09,.98,age));
            phase = age;
          }
          if (fade<=0.) { gl_Position = vec4(2.,2.,2.,1.); return; }
        #elif defined(VAPOUR)
          fade = 1.-smoothstep(27.,46.,range);
          center.xy += vec2(position.x*.81,uv.y)*size;
        #else
          fade = 1.-smoothstep(29.,55.,range);
          center.xy += position.xy*size;
        #endif
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      uniform sampler2D snow, flame;
      uniform float uTime, uReveal, uWind;
      varying vec2 local;
      varying vec3 tint;
      varying float fade, phase;
      void main() {
        #ifdef BILLOW
          if (phase<0.) {
            vec2 flameUV = local;
            flameUV.x += local.y*.046*sin(12.*local.y-6.*uTime);
            vec3 fire = texture2D(flame,flameUV).rgb;
            float glow = smoothstep(.002,.35,fire.r);
            gl_FragColor = vec4((fire*vec3(4.6,2.8,1.6)+vec3(.18,.013,0.))*(.35+.65*uReveal),glow*fade);
          } else {
            vec2 drift = local*.31+vec2(phase,-uTime*.15);
            float noise = texture2D(snow,drift).r;
            float edge = length(local-.5)+.125*(noise-.68);
            float soft = 1.-smoothstep(.01,.5,edge);
            vec3 smoke = mix(tint*.49,tint,noise*.65+phase*.26);
            gl_FragColor = vec4(smoke,.41*fade*soft*(.42+.8*noise));
          }
        #elif defined(VAPOUR)
          float height = local.y;
          vec2 flow = vec2(local.x*.55+phase,height-uTime*.246);
          float roll = texture2D(snow,flow).r-.73;
          float cloud = texture2D(snow,flow*1.67+roll*.16).r;
          float curve = height*(.12+uWind*.27)*height+.054*sin(flow.y*9.+phase);
          float core = local.x-.375-curve-height*roll*.47;
          float width = .038+.293*height;
          float alpha = (1.-smoothstep(0.,width,abs(core))) * smoothstep(.0,.065,height)
            * (1.-smoothstep(.06,1.,height))*smoothstep(.35,.9,cloud)*.177*fade;
          gl_FragColor = vec4(tint,alpha);
        #else
          vec2 offset = local-.5;
          float radius = length(offset);
          float pulse = .95+.062*sin(uTime*(.89+.15*sin(phase))+phase);
          float core = 1.-smoothstep(.038,.078+fwidth(radius)*.35,radius);
          float halo = .45*exp(-12.*radius)*(1.-smoothstep(.35,.5,radius));
          vec3 radiance = tint*(core*4.35+halo)*pulse*fade*(.08+.92*uReveal);
          gl_FragColor = vec4(radiance,1.);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const layers = billow ? 10 : 1;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(),material,points.length*layers);
  mesh.name = vapour ? 'chimneys/steam' : 'lanterns/glints';
  mesh.count = 0;
  const frame = new THREE.Matrix4(), colour = new THREE.Color();
  for (const {point,size,tint} of points) {
    const fire = size<0;
    for (let index=0;index<(fire ? 1 : layers);index++) {
      frame.makeScale(Math.abs(size),fire ? -1 : index/layers,size).setPosition(point);
      mesh.setMatrixAt(mesh.count,frame);
      mesh.setColorAt(mesh.count++,colour.setHex(tint));
    }
  }
  return mesh;
}

const trim = { fir: 1, paper: 2 };

function decorations(maps: Paints) {
  const { uTime, uReveal } = maps;
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uReveal, fir: maps['fir-rope'], silk: maps['lantern-silk'] },
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 paint;
      varying vec4 finish;
      varying vec2 coords;
      varying vec3 place, facing;
      void main() {
        finish = paint;
        coords = uv;
        facing = normal;
        place = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D fir, silk;
      uniform float uTime, uReveal;
      varying vec4 finish;
      varying vec2 coords;
      varying vec3 place, facing;
      ${haze}
      void main() {
        vec3 normal = gl_FrontFacing ? facing : -facing;
        float moon = max(0.,dot(normal,vec3(.39,.82,-.41)));
        vec3 light = vec3(.21,.26,.4) + vec3(.32,.46,.63)*moon;
        vec3 colour = finish.rgb * (light + vec3(.49,.24,.08)*uReveal);
        int kind = int(finish.w+.5);
        if (kind == ${trim.fir}) {
          vec4 branch = texture2D(fir,coords);
          if (branch.a < .43) discard;
          float bounce = (1.-coords.y)*(.45+.55*uReveal);
          colour = branch.rgb*(light + vec3(1.21,.76,.41)*bounce);
        } else if (kind == ${trim.paper}) {
          vec3 fibre = texture2D(silk,coords).rgb;
          float core = 1.-smoothstep(.06,.46,length(coords-.5));
          float pulse = 1.+.056*sin(uTime*1.39+dot(place.xz,vec2(.42,.91)));
          vec3 glow = fibre*vec3(1.,1.5,1.8) + core*vec3(.24,.16,.057);
          colour = finish.rgb*glow*pulse*(1.31+1.14*core)*(.17+.83*uReveal);
        }
        gl_FragColor = vec4(atmosphere(colour,length(cameraPosition-place)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function garland(batch: Batch, sample: (fraction: number) => THREE.Vector3, length: number, street: boolean, tier: Tier) {
  const across = sample(1).sub(sample(0));
  const side = new THREE.Vector3(-across.z,0,across.x).normalize();
  const radius = street ? .175 : .118;
  const spans = Math.max(1,Math.round(length/(radius*14)));
  const segments = street ? 12 : 5 + tier;
  const layers = street || tier > 0 ? [-1,1] : [0];
  for (const tilt of layers) {
    const ribbon = new THREE.PlaneGeometry(1,1,segments,1);
    const {position,uv} = ribbon.attributes;
    for (let index = 0; index < position.count; index++) {
      const along = uv.getX(index), height = (2*uv.getY(index)-1)*radius;
      const point = sample(along).addScaledVector(side,height*tilt*.72);
      position.setXYZ(index,point.x,point.y+height,point.z);
      uv.setX(index,along*spans + (tilt > 0 ? .46 : 0));
    }
    ribbon.computeVertexNormals();
    batch.append(ribbon,batch.frame,0xffffff,trim.fir);
  }
}

function lantern(batch: Batch, center: THREE.Vector3, yaw: number) {
  batch.frame.makeRotationY(yaw).setPosition(center);
  const front = new THREE.Vector3(0,0,.139), back = new THREE.Vector3(0,0,-.139);
  for (let index = 0; index < 10; index++) {
    const angle = index * Math.PI / 5, size = index % 2 ? .18 : .41;
    const rim = new THREE.Vector3(size*Math.sin(angle),size*Math.cos(angle),0);
    const next = new THREE.Vector3(Math.sin(angle+Math.PI/5),Math.cos(angle+Math.PI/5),0).multiplyScalar(.59-size);
    const facet = new THREE.BufferGeometry();
    const points = [front,next,rim,back,rim,next];
    facet.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(point=>point.toArray()),3));
    facet.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(point=>[.5+point.x,.5+point.y]),2));
    facet.computeVertexNormals();
    batch.append(facet,batch.frame,index % 2 ? 0xfff9df : 0xffaf91,trim.paper);
    batch.beam(rim,next,.018,0xcf8b36);
    if (index % 2 === 0) {
      batch.beam(front,rim,.009,0xb57029);
      batch.beam(back,rim,.009,0xb57029);
    }
  }
  batch.box(0,.47,0,.021,.14,.021,0x925829);
  batch.box(0,-.244,0,.017,.14,.017,0xd0a051);
  batch.piece(new THREE.OctahedronGeometry(),0,-.31,0,.05,.068,.05,0xffca65);
  batch.piece(new THREE.CylinderGeometry(.021,.053,.18,7),0,-.441,0,1,1,1,0xb32238);
  batch.piece(new THREE.CylinderGeometry(.036,.04,.025,7,1,true),0,-.389,0,1,1,1,0xf9ca67);
  batch.frame.identity();
}

export function rinkLight(index: number) {
  const along = index/18;
  const up = 2.94-2.83*along*(1-along)-(index%3===0 ? .11 : 0);
  return new THREE.Vector3(pond.x+11.2*(along-.5),up,pond.y-5.9);
}

export function festival(tier: Tier, sites: Site[], anchors: Map<string, Anchors>, maps: Paints) {
  const sparks: Flare[] = [], plumes: Flare[] = [];
  let firstChimney: THREE.Vector3 | undefined, bonfire: THREE.Vector3 | undefined;
  const rig = new Batch();
  function strand(start: THREE.Vector3, end: THREE.Vector3, dip: number, street = false) {
    const length = start.distanceTo(end);
    const count = Math.ceil(length / (street ? [.61,.44,.315][tier] : [.85,.56,.39][tier]));
    function sample(fraction: number) {
      const point = start.clone().lerp(end,fraction);
      point.y -= dip * 4 * fraction * (1-fraction);
      return point;
    }
    garland(rig,sample,length,street,tier);
    for (let index = 0; index <= count; index++) {
      const point = sample(index/count);
      point.y -= street ? .156 : .112;
      const tint = index % 7 === 3 ? 0xff6c56 : index % 7 === 6 ? 0x6beddf : index % 2 ? 0xffcc78 : 0xffedc6;
      sparks.push({point,size:street ? .84 : .55,tint});
    }
    if (street) {
      const star = sample(.5);
      star.y -= .53;
      lantern(rig,star,Math.atan2(start.z-end.z,end.x-start.x));
      sparks.push({point:star,size:1.93,tint:0xffaf60});
    }
  }
  for (let street = 0; street < 4; street++) {
    const posts = sites.filter(site => site.kind === 'lamp_post' && site.yaw === street*Math.PI/2 &&
      Math.abs(Math.min(Math.abs(site.center.x),Math.abs(site.center.z))-3.25) < .01);
    const top = new THREE.Vector3(0,3.35,0);
    for (let index = 1; index < posts.length; index++) {
      strand(posts[index-1].center.clone().add(top),posts[index].center.clone().add(top),.39,true);
    }
  }
  const stalls = sites.filter(site => site.kind.startsWith('stall'));
  for (let row = 0; row < stalls.length; row+=2) {
    const mount = new THREE.Vector3(0,3.15,.92);
    for (const stall of [stalls[row],stalls[row+1]]) {
      rig.beam(new THREE.Vector3(0,2.1,.92).applyMatrix4(stall.matrix),mount.clone().applyMatrix4(stall.matrix),.056,0xb48e53);
    }
    strand(mount.clone().applyMatrix4(stalls[row].matrix),mount.clone().applyMatrix4(stalls[row+1].matrix),.28,true);
  }
  for (const site of sites) {
    const { kind, matrix, width, depth } = site;
    const transform = (point: THREE.Vector3) => point.clone().applyMatrix4(matrix);
    if (kind === 'lamp_post') {
      const bulb = transform(new THREE.Vector3(0,anchors.has(kind) ? 2.94 : 3.3,0));
      sparks.push({point:bulb,size:2.73,tint:0xffb559});
      continue;
    }
    if (!kind.startsWith('house') && !kind.startsWith('stall') && kind !== 'church' && kind !== 'cabin') continue;
    const { eaves, chimney } = cottageShape(site);
    const runs = new Map<string, THREE.Vector3[]>();
    const smoke: THREE.Vector3[] = [];
    for (const [name,point] of anchors.get(kind) ?? []) {
      if (name.startsWith('lights_')) {
        const key = name.slice(0,name.lastIndexOf('_'));
        if (!runs.has(key)) runs.set(key,[]);
        runs.get(key)!.push(point);
      }
      if (name.startsWith('smoke_') || name.startsWith('steam_')) smoke.push(point);
    }
    if (runs.size) {
      for (const run of runs.values()) {
        if (run.length < 2) continue;
        const lengthwise = Math.abs(run[0].z-run[1].z) > Math.abs(run[0].x-run[1].x);
        run.sort((left,right) => lengthwise ? left.z-right.z : left.x-right.x);
        strand(transform(run[0]),transform(run[run.length-1]),.24);
      }
    } else if (kind.startsWith('stall')) {
      strand(transform(new THREE.Vector3(-1.76,2.48,1.38)),transform(new THREE.Vector3(1.76,2.48,1.38)),.235);
    } else if (kind !== 'cabin' || !anchors.has(kind)) {
      for (const side of [-1,1]) {
        const start = new THREE.Vector3(side*(width/2+.32),eaves-.34,depth/2+.42);
        strand(transform(start),transform(new THREE.Vector3(start.x,start.y,-start.z)),.34);
      }
    }
    const stall = kind === 'stall_03';
    if (!smoke.length && kind.startsWith('house')) smoke.push(chimney);
    if (!smoke.length && stall) smoke.push(new THREE.Vector3(0,1.54,.73));
    if (kind === 'cabin') smoke.push(anchors.has(kind) ? new THREE.Vector3(1.573,6.179,-1.463) : chimney);
    for (const point of smoke) {
      const source = transform(point);
      if (kind === 'house_01') firstChimney ??= source;
      plumes.push({point:source,size:stall ? 1.08 : 3.74,tint:stall ? 0xffdbb1 : 0xbad0eb});
    }
  }
  if (tier>0) {
    const core = hearth.clone();
    core.y += .57;
    bonfire = core;
    sparks.push({point:core,size:3.8,tint:0xff7022});
    plumes.push({point:core,size:2.65,tint:0xc2a8a2},{point:core,size:-1.18,tint:0xffbb51});
    for (let index=0;index<=18;index++) {
      sparks.push({point:rinkLight(index),size:index%3===0 ? 1.52:.86,tint:index%3===0 ? 0xffab45:0x83ede7});
    }
  }
  const wires = new THREE.Mesh(rig.build(),decorations(maps));
  wires.name = 'garlands/stars';
  return { meshes:[wires,billboards(sparks,maps,false),billboards(plumes,maps,true)], firstChimney, bonfire };
}
