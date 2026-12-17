import * as THREE from 'three';
import type { Tier } from '../types';
import { Batch } from './batch';
import { groundHeight, pond } from './layout';
import { haze, type Paints } from './materials';

function coat() {
  const batch = new Batch();
  const wool = new THREE.IcosahedronGeometry(.5,1);
  const knit = new THREE.CylinderGeometry(.5,.5,1,9);
  const boots = 0x211c2a;
  for (const side of [-1,1]) {
    batch.piece(knit,side*.108,.313,0,.132,.52,.141,0x273341);
    batch.piece(wool,side*.108,.074,.039,.179,.138,.313,boots);
    batch.box(side*.108,.016,.037,.04,.03,.24,0x93a9c7);
    batch.piece(knit,side*.241,1.036,0,.127,.53,.139,0xf7f1dc,1,side*.32);
    batch.piece(wool,side*.317,.792,.031,.129,.182,.159,boots);
  }
  batch.piece(new THREE.CylinderGeometry(.181,.283,.74,10),0,.926,0,1,1,.84,0xe2d5c0,1);
  batch.piece(knit,0,.606,0,.56,.076,.487,0xefe5ce);
  batch.piece(wool,0,1.419,.025,.329,.411,.326,0x97594a);
  batch.piece(wool,0,1.456,-.046,.389,.418,.335,0x382933);
  batch.piece(wool,0,1.629,0,.395,.323,.384,0xe1b784,1);
  batch.piece(knit,0,1.574,0,.412,.084,.403,0xffeccc);
  batch.piece(wool,0,1.806,0,.136,.131,.131,0xffeccc);
  batch.piece(knit,0,1.279,.017,.469,.147,.414,0xf3bc75);
  batch.box(.113,1.113,.179,.13,.417,.052,0xd4844b,0,.105);
  for (let button = 0; button < 3; button++) batch.piece(wool,0,.74+.139*button,.223-.013*button,.039,.039,.039,0xffdbac);
  return batch.build();
}

function costume(maps: Paints, mirrored: boolean) {
  return new THREE.ShaderMaterial({
    uniforms: { ...maps, pond: {value: pond} },
    defines: mirrored ? { MIRROR: 1 } : {},
    side: mirrored ? THREE.BackSide : THREE.FrontSide,
    transparent: mirrored, depthWrite: !mirrored,
    vertexShader: `
      uniform float uTime;
      attribute vec4 paint;
      varying vec3 point, tint;
      void main() {
        vec3 local = position;
        bool skate = gl_InstanceID < 2;
        float phase = float(gl_InstanceID)*.81;
        float stride = sin(uTime*(skate ? 2.12 : 5.37) + phase);
        float side = sign(position.x);
        if (position.y < .56) {
          local.z += side*stride*(.56-position.y)*.37;
          local.y += max(0.,side*stride)*.056;
          if (skate) local.x += side*stride*.075;
        } else if (abs(position.x) > .204 && position.y > .68) {
          local.z -= side*stride*.145;
          if (skate) local.x += side*.14;
        }
        local.x += local.y*stride*(skate ? .094 : .014);
        point = (instanceMatrix * vec4(local,1.)).xyz;
        vec3 facing = normalize(mat3(instanceMatrix)*normal);
        float rim = pow(1.-abs(dot(facing,normalize(cameraPosition-point))),2.);
        vec3 albedo = paint.rgb * (paint.w>.5 ? instanceColor : vec3(1.));
        tint = albedo*(.26+.33*max(dot(facing,vec3(.54,.8,.27)),0.)) + rim*vec3(.114,.151,.187);
        #ifdef MIRROR
          point.y = -point.y;
          float fraction = (cameraPosition.y-.022) / max(.05,cameraPosition.y-point.y);
          point = mix(cameraPosition,point,fraction);
        #endif
        gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
        if (!skate && distance(cameraPosition.xz,instanceMatrix[3].xz)<1.85) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec3 point, tint;
      uniform vec4 pond;
      ${haze}
      void main() {
        #ifdef MIRROR
          float edge = length((point.xz-pond.xy)/pond.zw);
          gl_FragColor = vec4(tint*.38,.52*(1.-smoothstep(.78,.99,edge)));
        #else
          gl_FragColor = vec4(atmosphere(tint,length(cameraPosition-point)),1.);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function people(tier: Tier, maps: Paints) {
  const shape = coat(), pairs = tier+1;
  const figures = new THREE.InstancedMesh(shape,costume(maps,false),2 + 2*pairs);
  const reflections = new THREE.InstancedMesh(shape,costume(maps,true),2);
  figures.name = 'couples/skaters';
  reflections.name = 'ice/reflections';
  reflections.frustumCulled = false;
  figures.boundingSphere = new THREE.Sphere(new THREE.Vector3(7,1,0),37);
  const palette = [0x90213f,0x185450,0x223954,0xcf5453,0x814065,0x28615b,0x932e31,0x285576];
  for (let index = 0; index < figures.count; index++) {
    const tint = new THREE.Color(palette[index]);
    figures.setColorAt(index,tint);
    if (index < 2) reflections.setColorAt(index,tint);
  }
  const pose = new THREE.Matrix4(), scale = new THREE.Vector3();
  function update() {
    const time = maps.uTime.value;
    for (let index = 0; index < figures.count; index++) {
      const partner = index % 2, skating = index < 2;
      const angle = skating ? time*.32 + partner*.24 : time*.047 + Math.floor(index/2) * 2*Math.PI / pairs + 1.8;
      const radial = 15.12 + partner*.74;
      const width = skating ? 4.43 + partner*.84 : radial;
      const depth = skating ? 2.48 + partner*.65 : radial;
      const east = width*Math.sin(angle) + (skating ? pond.x : 0);
      const south = depth*Math.cos(angle) + (skating ? pond.y : 0);
      pose.makeRotationY(Math.atan2(width*Math.cos(angle),-depth*Math.sin(angle)));
      pose.scale(scale.setScalar(partner ? .99 : .915));
      pose.setPosition(east,skating ? .009 : groundHeight(east,south),south);
      figures.setMatrixAt(index,pose);
      if (skating) reflections.setMatrixAt(index,pose);
    }
    figures.instanceMatrix.needsUpdate = reflections.instanceMatrix.needsUpdate = true;
  }
  update();
  return { figures, reflections, update };
}
