import * as THREE from 'three';
import { Batch } from './batch';
import { rinkLight } from './festival';
import { hearth } from './layout';

const oval = new THREE.SphereGeometry(1,8,6), bead = new THREE.SphereGeometry(1,6,3);
const brass = 0xf7bc59, milk = 0xfff0cd, ink = 0x17152a, cherry = 0xb62b3f;
export const joint = { lamp:1, head:2, tail:3, eyes:4, sled:5, robin:6 };
export const perches = [[2.35,10.95],[3.1,10.98],[3.75,10.945],[4.35,10.996],[5.15,11.028]];

function rod(batch: Batch, start: THREE.Vector3, end: THREE.Vector3, radius: number, colour: number, part=0) {
  const axis = end.clone().sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize());
  const pose = new THREE.Matrix4().compose(start.clone().lerp(end,.5),turn,new THREE.Vector3(radius,axis.length(),radius));
  batch.append(pin,pose.premultiply(batch.frame),colour,part);
}
const pin = new THREE.CylinderGeometry(1,1,1,7);

export function tabby(batch: Batch, sill: THREE.Matrix4) {
  const cream = 0xffe2b1, ginger = 0xe97a38, stripe = 0x9a3f24;
  batch.frame.copy(sill);
  batch.piece(oval,.045,.123,-.017,.121,.129,.075,ginger);
  batch.piece(oval,-.027,.153,.01,.082,.142,.063,cream);
  batch.piece(oval,-.026,.221,.006,.087,.024,.069,cherry);
  batch.piece(bead,-.025,.205,.077,.017,.019,.014,brass,joint.lamp);
  for (const side of [-1,1]) {
    batch.piece(oval,.064*side-.019,.088,.038,.032,.082,.038,ginger);
    batch.piece(oval,.064*side-.019,.024,.063,.038,.025,.041,milk);
    batch.piece(oval,.12*side+.028,.072,-.01,.057,.068,.058,ginger);
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(.113,.048,.018),new THREE.Vector3(.314,.06,.048),new THREE.Vector3(.371,.196,.065),
    new THREE.Vector3(.326,.31,.064),new THREE.Vector3(.309,.389,.05),new THREE.Vector3(.356,.423,.037),
  ]);
  const tail = new THREE.TubeGeometry(curve,24,.033,9);
  const colour = new THREE.Color(), shades = [];
  for (let index=0;index<tail.attributes.position.count;index++) {
    const ring = Math.floor(index/10);
    colour.setHex(ring>20 ? cream : ring%6>3 ? stripe : ginger);
    shades.push(colour.r,colour.g,colour.b);
  }
  tail.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  batch.append(tail,sill,0xffffff,joint.tail);
  const tip = curve.getPoint(1);
  batch.piece(oval,tip.x,tip.y,tip.z,.033,.033,.033,cream,joint.tail);
  for (let index=0;index<3;index++) {
    batch.piece(bead,.136-index*.009,.104+.039*index,.036,.038,.007,.01,stripe,0,.25);
  }
  const ear = new THREE.ConeGeometry(1,1,7);
  batch.piece(new THREE.SphereGeometry(1,18,12),-.029,.301,.014,.124,.103,.099,ginger,joint.head);
  for (const side of [-1,1]) {
    batch.piece(ear,-.029+side*.084,.39,.008,.052,.12,.045,ginger,joint.head,-.32*side);
    batch.piece(ear,-.029+side*.084,.39,.034,.035,.083,.026,0xf38b7b,joint.head,-.32*side);
    batch.piece(oval,-.029+side*.029,.268,.096,.047,.03,.022,cream,joint.head);
    const eye = -.029+side*.055;
    batch.piece(oval,eye,.311,.104,.022,.024,.01,ink,joint.eyes);
    batch.piece(oval,eye,.31,.108,.017,.019,.009,0x6ac7a1,joint.eyes);
    batch.piece(oval,eye,.313,.114,.008,.017,.006,ink,joint.eyes);
    batch.piece(bead,eye-.006,.322,.121,.005,.005,.004,0xffffff,joint.eyes);
    for (let whisker=-1;whisker<=1;whisker++) {
      rod(batch,new THREE.Vector3(-.029+.045*side,.27+whisker*.006,.114),
        new THREE.Vector3(-.029+.163*side,.27+whisker*.029,.121),.0014,milk,joint.head);
    }
  }
  for (let index=-1;index<=1;index++) {
    batch.piece(oval,-.029+index*.029,.368,.082,.009,.026,.008,stripe,joint.head,-.22*index);
  }
  batch.piece(bead,-.029,.279,.121,.014,.01,.009,0x70313b,joint.head);
  batch.frame.identity();
}

export function flock(batch: Batch) {
  for (let index=0;index<perches.length;index++) {
    const body = joint.robin+index*2;
    batch.piece(oval,0,.121,0,.079,.079,.113,0x534766,body);
    batch.piece(oval,0,.114,.049,.072,.065,.076,milk,body);
    batch.piece(oval,0,.184,.065,.071,.07,.071,0x413453,body);
    batch.piece(oval,0,.15,.092,.064,.068,.046,0xe65b2d,body);
    batch.piece(bead,0,.19,.147,.016,.011,.033,brass,body);
    for (const side of [-1,1]) {
      batch.piece(bead,side*.044,.201,.117,.013,.014,.012,ink,body);
      batch.piece(bead,side*.045,.206,.128,.004,.004,.004,milk,body);
      batch.box(side*.023,.036,0,.012,.072,.013,0x6b4536,body);
      batch.box(side*.023,.01,.014,.016,.013,.058,0x6b4536,body);
      batch.piece(bead,side*.024,.134,-.114,.026,.016,.094,ink,body,0,-side*.15);
      batch.piece(oval,side*.116,.153,-.024,.09,.027,.071,0x685b75,body+1);
      for (let feather=0;feather<4;feather++) {
        batch.piece(bead,side*(.158-.012*feather),.152,-.019-.031*feather,
          .093-feather*.006,.015,.021,feather===1 ? milk : 0x332d48,body+1,0,side*(.34+feather*.14));
      }
    }
  }
}

export function toboggan(batch: Batch) {
  const part = joint.sled;
  for (let slat=-2;slat<=2;slat++) {
    batch.box(slat*.114,.282,0,.107,.049,1.84,slat%2 ? 0xd5803b : 0x9c4228,part);
    for (const end of [-1,1]) batch.piece(bead,slat*.114,.307,end*.833,.013,.006,.013,brass,part);
  }
  for (const side of [-1,1]) {
    const rail = .247*side;
    batch.box(rail,.048,0,.046,.07,1.98,cherry,part);
    batch.box(rail,.009,0,.05,.013,1.99,brass,part);
    for (const support of [-.74,0,.74]) batch.box(rail,.161,support,.043,.201,.063,0x77332a,part);
    let last = new THREE.Vector3(rail,.043,.973);
    for (let step=1;step<=9;step++) {
      const angle = step*.38;
      const tip = new THREE.Vector3(rail,.205-.162*Math.cos(angle),.973+.162*Math.sin(angle));
      rod(batch,last,tip,.029,step===9 ? brass : cherry,part);
      batch.piece(bead,tip.x,tip.y,tip.z,.03,.03,.03,step===9 ? brass : cherry,part);
      last = tip;
    }
    rod(batch,last,new THREE.Vector3(.211*side,.58,.58),.013,brass,part);
  }
  batch.box(0,.58,.58,.52,.045,.047,cherry,part);
}

export function fireside(batch: Batch) {
  batch.frame.makeTranslation(hearth.x,hearth.y,hearth.z);
  batch.piece(new THREE.CylinderGeometry(1,1,1,24),0,.015,0,.516,.045,.516,0x321e22);
  for (let index=0;index<15;index++) {
    const angle = index*2*Math.PI/15;
    batch.piece(oval,.502*Math.sin(angle),.055,.502*Math.cos(angle),.138,.103+.034*Math.sin(index*11),.117,
      index%2 ? 0x9e8091 : 0x625775,0,.33*Math.sin(angle*7),angle);
    batch.piece(bead,.304*Math.sin(angle),.087,.304*Math.cos(angle),.07,.039,.085,0xeb4819,joint.lamp);
  }
  for (let index=0;index<7;index++) {
    const angle = index*2*Math.PI/7;
    const end = new THREE.Vector3(.39*Math.sin(angle),.116,.39*Math.cos(angle));
    const top = new THREE.Vector3(.065*Math.sin(angle),.364,.065*Math.cos(angle));
    rod(batch,end,top,.061,index%2 ? 0x783824 : 0x54251b);
    rod(batch,end.clone().lerp(top,.68),top,.062,0x341f21);
    rod(batch,end,end.clone().lerp(top,.031),.059,0xe29654);
  }
  batch.frame.identity();
  let previous = rinkLight(0);
  for (let index=0;index<=18;index++) {
    const point = rinkLight(index), pendant = index%3===0;
    const wire = point.clone();
    if (pendant) wire.y += .11;
    if (index) rod(batch,previous,wire,.012,0x493428);
    previous = wire;
    if (pendant) {
      rod(batch,point,wire,.018,brass);
      for (const side of [-1,1]) batch.piece(pin,point.x,point.y+side*.086,point.z,.067,.023,.067,brass);
    }
    const radius = pendant ? .081 : .042;
    batch.piece(bead,point.x,point.y,point.z,radius,radius*1.21,radius,pendant ? 0xffba57 : 0x83ffed,joint.lamp);
  }
}
