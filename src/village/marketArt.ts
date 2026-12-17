import * as THREE from 'three';
import type { Tier } from '../types';
import { Batch } from './batch';
import { plaza } from './baubles';

const gold = 0xffcc76;
const enamel = [0xce0935,0x00a18b,0xf8620a,0x5f39ea,0xd41c73];
const {sin,cos,PI} = Math;
export const finish = {brass:1,oak:2,needles:3,paper:4,star:5,bulb:10,glass:20,cap:30,glint:40};

function finial() {
  const vertices: number[] = [];
  function corner(index: number) {
    const radius = index%2 ? .082 : .195;
    return [sin(index*PI/5)*radius,cos(index*PI/5)*radius,0];
  }
  for (let index=0;index<10;index++) {
    vertices.push(0,0,.074,...corner(index+1),...corner(index),0,0,-.074,...corner(index),...corner(index+1));
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  star.computeVertexNormals();
  return star;
}

export function marketArt(tier: Tier) {
  const work = new Batch(), sides = [10,16,24][tier];
  const drop = new THREE.OctahedronGeometry(1);
  const sphere = new THREE.SphereGeometry(1,sides,[7,10,16][tier]);
  const collar = new THREE.CylinderGeometry(.78,1,1,sides);
  const loop = new THREE.TorusGeometry(.034,.006,4,sides);
  const sockets: THREE.Vector3[] = [];
  for (const [index,colour] of enamel.entries()) {
    work.piece(sphere,0,0,0,.122,.122,.122,colour,finish.glass+index);
    work.piece(collar,0,.126,0,.042,.038,.042,gold,finish.cap+index);
    work.piece(loop,0,.17,0,1,1,1,gold,finish.cap+index);
    if (tier>0) {
      for (let tooth=0;tooth<8;tooth++) {
        const angle = tooth*PI/4;
        work.piece(drop,.041*sin(angle),.114,.041*cos(angle),.008,.016,.008,gold,finish.cap+index);
      }
    }
    for (let spark=0;spark<2+tier;spark++) {
      const angle = spark*2.4+.38;
      work.panel(.151*sin(angle),.167*cos(angle),.124,.039,.06,0xffedac,finish.glint+index);
    }
  }
  const loose = work.indexCount;
  const facing = new THREE.Matrix4().makeRotationY(PI*.75);
  work.frame.copy(facing);
  const tub = new THREE.CylinderGeometry(.32,.257,.36,sides*2);
  const band = new THREE.CylinderGeometry(1,1,1,sides*2,1,true);
  work.piece(tub,0,.153,0,1,1,1,0x8c4030,finish.oak);
  const frost = new THREE.IcosahedronGeometry(1,tier===2 ? 1 : 0);
  for (let index=0;index<13;index++) {
    const angle = index*2*PI/13;
    work.piece(frost,.186*sin(angle),.335,.186*cos(angle),.156,.046+.021*sin(index*3.6),.159,0xabc6de);
  }
  for (const [height,radius] of [[.057,.28],[.259,.314],[.32,.326]]) {
    work.piece(band,0,height,0,radius,.026,radius,gold,finish.brass);
  }
  for (let index=0;index<sides;index++) {
    const angle = index*2*PI/sides;
    work.piece(drop,.299*sin(angle),.16,.299*cos(angle),.017,.044,.016,gold,finish.brass);
  }
  work.piece(collar,0,.41,0,.105,.34,.105,0x5b342b,finish.oak);
  work.piece(new THREE.ConeGeometry(1,1,sides),0,1.34,0,.336,1.63,.336,0x0b2c22);
  const spray = new THREE.PlaneGeometry(1,1,1,2).translate(0,.5,0);
  const rows = [8,10,13][tier];
  for (let row=0;row<rows;row++) {
    const fraction = row/(rows-1);
    const count = Math.round((14+3*tier)*(1-.57*fraction));
    for (let index=0;index<count;index++) {
      const angle = index*2*PI/count+row*2.4;
      const length = (.868-.666*fraction)*(1+.079*sin(angle*5+row));
      const base = .948+fraction*1.021+.055*sin(index*4+row*1.3);
      const pitch = 2.45-.33*fraction-1.82*fraction**7+.19*cos(angle*3+row);
      const stem = length*(.41-.27*fraction**7);
      const branch = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch,angle,.39*sin(index+row),'YXZ'));
      branch.scale(new THREE.Vector3(length*.86,length*.77,1)).setPosition(stem*sin(angle),base,stem*cos(angle));
      work.append(spray,branch,index%2 ? 0xaad7d2 : 0xbee0ea,finish.needles);
      if (row%2===0 && index%3===1) {
        const berry = new THREE.Vector3(.06,.68,-.062).applyMatrix4(branch);
        work.append(drop,new THREE.Matrix4().makeScale(.035,.043,.035).setPosition(berry),0xe62140);
      }
    }
  }
  work.piece(finial(),0,2.255,0,1,1,1,gold,finish.star);
  work.piece(collar,0,2.07,0,.04,.17,.04,gold,finish.brass);
  for (let row=0;row<plaza.length;row++) {
    const radius = .705-.121*row, height = .856+.275*row;
    const loops = 6-Math.floor(row/2), count = loops*(3+tier);
    const phase = [-.66,.69,-.81,.54,-.33][row];
    function point(angle: number) {
      return new THREE.Vector3(radius*sin(angle),height-.08*sin(loops*angle*.5)**2,radius*cos(angle));
    }
    const line = Array.from({length:count},(_,index)=>point(2*PI*index/count));
    const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line,true),count*2,.007,3,true);
    work.piece(wire,0,0,0,1,1,1,0xc09651,finish.brass);
    for (const [index,bulb] of line.entries()) {
      work.piece(drop,bulb.x,bulb.y,bulb.z,.023,.037,.023,index%3===1 ? 0xff9144 : 0xffdc8a,finish.bulb+row);
    }
    const anchor = point(phase);
    const seat = anchor.clone().multiplyScalar(1+.113/radius).setY(anchor.y-.19);
    work.beam(anchor,seat.clone().setY(anchor.y),.012,gold);
    seat.applyMatrix4(facing);
    sockets.push(seat);
  }
  const evergreen = work.indexCount;
  const bow = new THREE.TorusGeometry(.058,.014,4,sides);
  const parcels: number[] = [];
  for (const side of [-1,1]) {
    const scale = side===1 ? .82 : 1;
    work.frame.makeRotationY(-side*.31).scale(new THREE.Vector3(scale,scale,scale))
      .setPosition(side*.352,.006,.442).premultiply(facing);
    const paper = side===1 ? 0x07847a : 0xbe1b43;
    work.box(0,.132,0,.309,.265,.307,paper,finish.paper);
    work.box(0,.263,0,.329,.066,.328,paper,finish.paper);
    work.box(0,.238,0,.331,.009,.33,gold,finish.brass);
    for (const turn of [0,PI/2]) {
      work.box(0,.145,0,.041,.305,.332,gold,finish.brass,0,turn);
    }
    for (const direction of [-1,1]) {
      work.piece(bow,direction*.072,.345,0,1.19,.57,1.65,gold,finish.brass,direction*.4);
      work.box(direction*.056,.306,.085,.028,.01,.144,gold,finish.brass,0,direction*.5);
    }
    work.piece(drop,0,.331,0,.042,.033,.035,gold,finish.brass);
    parcels.push(work.indexCount);
  }
  return {geometry:work.build(),sockets,loose,evergreen,parcels};
}
