import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Ctx } from '../types';
import { texture } from './assets';

class Batch {
  pieces: THREE.BufferGeometry[] = [];
  transform = new THREE.Matrix4();

  add(shape: THREE.BufferGeometry, tint: string | THREE.Color, east: number, height: number, south: number) {
    const piece = shape.index ? shape.toNonIndexed() : shape;
    piece.translate(east, height, south).applyMatrix4(this.transform);
    const color = new THREE.Color(tint);
    const values = new Float32Array(piece.attributes.position.count * 3);
    for (let index = 0; index < values.length; index += 3) color.toArray(values, index);
    piece.setAttribute('color', new THREE.BufferAttribute(values, 3));
    this.pieces.push(piece);
  }

  box(width: number, height: number, depth: number, tint: string, east: number, level: number, south: number) {
    this.add(new THREE.BoxGeometry(width, height, depth), tint, east, level, south);
  }

  mesh(material: THREE.Material) {
    material.vertexColors = true;
    return new THREE.Mesh(mergeGeometries(this.pieces), material);
  }
}

export function candlelight(ctx: Ctx, cabin: THREE.Group) {
  const trim = new Batch();
  const fallback = cabin.children.some(child => child instanceof THREE.Mesh && child.material.name === 'Hearth');
  const sides = [5, 7, 9][ctx.quality.tier];
  const flame = new THREE.Color(11, 5.3, 1.1);
  function taper(east: number, bottom: number, south: number, height: number) {
    trim.add(new THREE.CylinderGeometry(.081,.066,.048,sides), '#d9953e', east,bottom + .024,south);
    trim.add(new THREE.CylinderGeometry(.043,.049,height,sides), '#ffd890', east,bottom + .046 + height/2,south);
    const drop = new THREE.LatheGeometry([
      new THREE.Vector2(0,0), new THREE.Vector2(.037,.042),
      new THREE.Vector2(.026,.095), new THREE.Vector2(0,.159),
    ], sides);
    trim.add(drop,flame,east,bottom + height + .043,south);
  }

  const bowHeight = fallback ? 1.07 : 1.3;
  const bowDepth = fallback ? 2.33 : 1.805;
  for (const side of [-1,1]) {
    if (fallback) {
      taper(side * 1.57, .882, 2.17, .224);
      taper(side * 2.03, .882, 2.17, .154);
    } else {
      taper(side * 1.42, .88, 1.64, .214);
      taper(side * 1.97, .88, 1.64, .303);
      taper(side * .22, 3.12, 1.61, .183);
      for (const bay of [-.99,.99]) taper(side * 3.16,.93,bay - .46,.238);
    }
    trim.add(ribbonLoop(.154,side).rotateX(-.55), '#e83446', 0,bowHeight,bowDepth);
    trim.add(new THREE.BoxGeometry(.068,.164,.019).rotateZ(.45 * side), '#a40c29', .05 * side,bowHeight - .063,bowDepth);
  }
  trim.add(new THREE.SphereGeometry(.052,8,5), '#ffb741', 0,bowHeight,bowDepth + .022);

  const candles = trim.mesh(new THREE.ShaderMaterial({
    name: 'Advent tapers', uniforms: ctx.uniforms, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uDawn;
      varying vec3 radiance;
      void main() {
        float burning = step(1.5,color.r);
        float phase = uTime * 4.7 + position.x * 7.1 + position.z;
        float flutter = sin(phase) + .46 * sin(2.34 * phase);
        vec3 point = position;
        point.x += .014 * burning * uv.y * flutter;
        float diffuse = .18 + .38 * max(dot(normal,normalize(vec3(.4,.6,1.))),0.);
        radiance = color * mix(diffuse,(1. + .127 * flutter)*(1.-.48*uDawn),burning);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 radiance;
      void main() {
        gl_FragColor = vec4(radiance,1.);
        #include <colorspace_fragment>
      }`,
  }));
  cabin.add(candles);
}

export async function logHouse(ctx: Ctx) {
  const wood = new Batch();
  const snow = new Batch();
  const glass = new Batch();
  const cedar = '#ecd4ad';
  const shadow = '#836452';
  const frost = '#d4e4f8';
  const lamp = '#ffcd82';
  const siding = await texture(ctx, 'timber', true, true);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 16; row++) {
      const span = 5.8 - Math.max(0, row - 9) * .86;
      const level = row * .279 + .118;
      const log = new THREE.CylinderGeometry(.16, .16, span, 9).rotateZ(Math.PI / 2);
      const coords = log.attributes.uv;
      for (let index = 0; index < coords.count; index++) coords.setXY(index, coords.getY(index), coords.getX(index) * .25 + row * .052);
      wood.add(log, row % 2 ? cedar : '#cdb99f', 0, level, 1.87 * side);
      if (row < 10) wood.add(new THREE.CylinderGeometry(.16, .16, 4.26, 9).rotateX(Math.PI / 2), cedar, 2.6 * side, level, 0);
    }
    const pitch = -side * Math.atan(.64);
    wood.add(new THREE.BoxGeometry(3.82,.23,5.18).rotateZ(pitch), shadow, side * 1.55, 3.54, 0);
    snow.add(new RoundedBoxGeometry(3.88,.33,5.29,2,.145).rotateZ(pitch), frost, side * 1.55, 3.84, 0);
    wood.box(1.64, 1.48, .15, shadow, side * 1.57, 1.48, 2.01);
    wood.box(.15, 1.47, 1.63, shadow, side * 2.75, 1.48, .17);
    for (let column = -1; column <= 1; column++) {
      for (const pane of [-1, 1]) {
        const tint = column === 0 ? '#ffdb94' : '#ffbb67';
        glass.box(.396, .54, .04, tint, side * 1.57 + column * .46, 1.48 + pane * .305, 2.1);
        glass.box(.04, .54, .396, tint, side * 2.84, 1.48 + pane * .305, .17 + column * .46);
      }
    }
    wood.box(1.77,.12,.24,shadow,side * 1.57,.764,2.09);
    snow.add(new RoundedBoxGeometry(1.79,.09,.25,1,.043),frost,side * 1.57,.84,2.1);
    wood.box(.16, 2.6, .16, cedar, side * 2.47, 1.3, 2.94);
    wood.box(1.63,.09,.12,cedar,side * 1.68,.96,2.94);
    snow.box(1.68,.069,.137,frost,side * 1.68,1.038,2.94);
    for (let spindle = 0; spindle < 7; spindle++) wood.box(.06,.73,.06,cedar,side * (.91 + .24 * spindle),.59,2.94);
    glass.box(.19,.27,.15,lamp,side * .68,1.79,2.24);
    wood.add(new THREE.ConeGeometry(.2,.15,4),shadow,side * .68,2,2.24);
    wood.add(new THREE.BoxGeometry(3.65,.035,.031).rotateZ(pitch),shadow,side * 1.57,3.395,2.554);
    for (let index = 0; index < 15; index++) {
      const reach = .09 + index * .209;
      glass.add(new THREE.SphereGeometry(.043,5,3),index % 3 ? lamp : '#ffeaca',side * reach,4.36 - reach * .64,2.59);
    }
  }
  for (let index = -12; index <= 12; index++) {
    glass.add(new THREE.SphereGeometry(.037,5,3),lamp,index * .229,2.415,3.42);
  }
  snow.add(new THREE.TorusGeometry(.26,.085,6,24),'#19623e',0,1.33,2.225);
  for (let index = 0; index < 9; index++) {
    const angle = index * Math.PI * 2 / 9;
    snow.add(new THREE.IcosahedronGeometry(.042),'#d4112d',.26 * Math.cos(angle),1.33 + .26 * Math.sin(angle),2.313);
  }
  wood.box(1.02,2.13,.125,shadow,0,1.25,2.028);
  for (let pane = -1; pane <= 1; pane++) glass.box(.205,.57,.05,lamp,pane * .25,1.74,2.1);
  glass.add(new THREE.CircleGeometry(.322,16),lamp,0,3.47,2.05);
  wood.box(.065,.72,.06,shadow,0,3.47,2.106);
  wood.box(.72,.065,.06,shadow,0,3.47,2.106);
  wood.box(5.29,.32,1.29,cedar,0,.09,2.52);
  wood.box(1.76,.13,.43,cedar,0,.065,3.32);
  snow.box(1.74,.06,.41,frost,0,.154,3.32);
  wood.add(new THREE.BoxGeometry(5.72,.17,1.58).rotateX(.17),shadow,0,2.65,2.64);
  snow.add(new RoundedBoxGeometry(5.82,.195,1.64,1,.085).rotateX(.17),frost,0,2.82,2.64);
  for (let row = 0; row < 10; row++) wood.box(.59,.156,.59,row % 2 ? shadow : cedar,1.68,3.65 + row * .165,-.64);
  wood.box(.74,.16,.74,shadow,1.68,5.22,-.64);
  snow.add(new RoundedBoxGeometry(.76,.138,.76,1,.058),frost,1.68,5.35,-.64);
  const house = new THREE.Group();
  house.add(wood.mesh(new THREE.MeshStandardMaterial({ name: 'Cedar logs', map: siding, roughness: .91 })),
    snow.mesh(new THREE.MeshLambertMaterial({ name: 'Cornices' })),
    glass.mesh(new THREE.MeshBasicMaterial({ name: 'Hearth', color: new THREE.Color(4.6, 3.65, 2.1) })));
  return house;
}

function ribbonLoop(span: number, side: number) {
  const path = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, .012, 0), new THREE.Vector3(side * span, span * 1.2, -.042),
    new THREE.Vector3(side * span * 1.58, -.014, .04), new THREE.Vector3(0, .018, 0));
  const ribbon = new THREE.PlaneGeometry(1, 1, 18, 2);
  const vertices = ribbon.attributes.position;
  for (let index = 0; index < vertices.count; index++) {
    const reach = vertices.getX(index) + .5;
    const across = vertices.getY(index);
    const point = path.getPoint(reach);
    const curve = Math.sin(reach * Math.PI);
    vertices.setXYZ(index, point.x, point.y + curve * (.05 * across + (across ? 0 : .006)),
      point.z + (.021 + .047 * curve) * across);
  }
  ribbon.computeVertexNormals();
  return ribbon;
}

export async function parcels(ctx: Ctx) {
  const patterned = new Batch();
  const plain = new Batch();
  const bows = new Batch();
  const foil = await texture(ctx, 'foil');
  const arrangement: [number, number, number, number, number, string, string][] = [
    [-1.06,.56,.53,.35,.32,'#ffffff','#efbf70'], [-.59,1.08,.47,.27,-.39,'#164839','#ffe9b0'],
    [.83,.96,.56,.29,.19,'#ffffff','#f7c068'], [1.26,.26,.45,.38,-.37,'#e0bc88','#aa273c'],
    [.15,-1.14,.63,.34,-.28,'#ffffff','#ebbd65'], [-.91,-.68,.46,.32,.26,'#224a43','#f8db94'],
  ];
  for (const [east,south,width,height,angle,paper,satin] of arrangement) {
    const transform = new THREE.Matrix4().makeRotationY(angle).setPosition(east,0,south);
    const wrap = paper === '#ffffff' ? patterned : plain;
    wrap.transform = bows.transform = transform;
    const depth = width * .81;
    wrap.add(new RoundedBoxGeometry(width,height-.049,depth,1,.009),paper,0,(height-.049)/2,0);
    wrap.add(new RoundedBoxGeometry(width+.012,.053,depth+.012,1,.008),paper,0,height-.026,0);
    bows.box(.054,height+.002,depth+.017,satin,0,height*.5,0);
    bows.box(width+.017,height+.005,.055,satin,0,height*.5,0);
    for (const side of [-1,1]) {
      bows.add(ribbonLoop(width * .32, side).rotateY(-.46),satin,0,height,0);
      bows.add(new THREE.BoxGeometry(.05,.004,.155).translate(0,0,.077).rotateY(side*.56),satin,0,height+.007,0);
    }
    bows.add(new RoundedBoxGeometry(.058,.058,.065,2,.022),satin,0,height+.028,0);
  }
  const cluster = new THREE.Group();
  cluster.add(patterned.mesh(new THREE.MeshStandardMaterial({ name: 'Engraved wrap', map: foil, roughness: .44 })),
    plain.mesh(new THREE.MeshStandardMaterial({ name: 'Linen', roughness: .69 })),
    bows.mesh(new THREE.MeshStandardMaterial({ name: 'Satin', metalness: .41, roughness: .31, side: THREE.DoubleSide })));
  return cluster;
}
