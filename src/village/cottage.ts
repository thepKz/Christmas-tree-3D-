import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Ctx } from '../types';
import { Batch } from './batch';
import type { Door } from './doors';
import type { Paints } from './materials';

const gold = 0xe8b967, wine = 0x982c3c, spruce = 0x165448, walnut = 0x512521, ivory = 0xffe4b6;
const ball = new THREE.SphereGeometry(.5,10,7);
const bevel = new RoundedBoxGeometry(1,1,1,1,.085);
const cylinder = new THREE.CylinderGeometry(.5,.5,1,16);
const hoop = new THREE.TorusGeometry(.42,.08,6,20);
const leaf = new THREE.OctahedronGeometry(.5);
const slab = new THREE.BoxGeometry();

function solid(batch: Batch, material: THREE.Material) {
  const shape = batch.build();
  const colour = new THREE.InterleavedBuffer(shape.getAttribute('paint').array,4);
  shape.deleteAttribute('paint');
  shape.setAttribute('color',new THREE.InterleavedBufferAttribute(colour,3,0));
  material.vertexColors = true;
  return new THREE.Mesh(shape,material);
}

export function cottage(ctx: Ctx, door: Door, maps: Paints) {
  const model = new THREE.Group();
  model.name = 'handmade';
  const { tier } = ctx.quality;
  const bakery = door.house === 'house_04', couple = door.house === 'house_07';
  const accent = bakery ? 0x245578 : couple ? spruce : wine;
  const half = door.site.width/2, back = door.site.depth/2;
  const wood = new Batch(), decor = new Batch(), metal = new Batch(), glow = new Batch();
  const wall = new Batch(), carpet = new Batch();
  function anchor(name: string, east: number, up: number, south: number) {
    const point = new THREE.Object3D();
    point.name = name;
    point.position.set(east,up,south);
    model.add(point);
    return point;
  }
  function block(name: string, east: number, south: number, width: number, depth: number, height = 3.5) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth));
    mesh.name = 'col_'+name;
    mesh.visible = false;
    mesh.position.set(east,height/2,south);
    model.add(mesh);
  }
  anchor('spawn_in',0,0,back-1.65);
  anchor('exit_door',0,0,back);
  block('front',0,back+.08,half*2,.16);
  block('rear',0,-back-.08,half*2,.16);
  for (const side of [-1,1]) block('wall'+side,side*(half+.08),0,.16,2*back);

  for (let row=0; row<22; row++) {
    const south = (row-10.5)*back/11;
    const joint = half*Math.sin(row*2.2)*.7;
    for (const side of [-1,1]) {
      const width = half-side*joint;
      wood.append(slab,new THREE.Matrix4().makeScale(width-.005,.08,back/11-.004)
        .setPosition(joint+side*width/2,-.04,south),row%3 ? 0xe9b794 : 0xc99e78,0,width/2,.16);
      if (tier) metal.piece(cylinder,joint+side*.04,.001,south,.014,.002,.014,walnut);
    }
  }
  wood.box(0,-.11,0,half*2,.06,back*2,walnut);
  wood.box(0,3.22,0,half*2,.1,back*2,0xad805d);
  for (let beam=-2; beam<=2; beam++) {
    wood.box(beam*half*.43,3.08,0,.16,.24,2*back,0x986244);
    wood.box(beam*half*.43,2.96,0,.19,.04,2*back,0xb88a64);
  }
  wood.box(0,1.6,-back-.08,2*half,3.2,.16,0xffdfb4);
  wood.box(0,1.6,back+.08,2.26,3.2,.16,0xf7ce9a);
  for (const side of [-1,1]) {
    wood.box(side*(half+.08),1.6,0,.16,3.2,back*2,0xffdab5);
    for (let step=-2; step<=2; step++) {
      wood.box(side*(half-.04),1.5,step*back/2,.14,3,.13,0x945644);
      metal.box(side*(half-.112),.84,step*back/2,.012,.13,.138,gold);
    }
    wood.box(side*(half-.05),.48,0,.11,.96,back*2,0x80492e);
    wood.box(side*(half-.09),1,0,.16,.08,back*2,0xe1a76b);
    const pane = side*(half+1.13)/2;
    const sideWidth = (half-2.25)/2;
    for (const sign of [-1,1]) {
      wood.box(pane+sign*(.56+sideWidth/2),1.6,back+.08,sideWidth,3.2,.16,0xf8c58b);
      wood.box(pane+sign*.56,1.52,back,.095,1.77,.23,walnut);
      wood.box(pane,1.52+sign*.83,back,1.37,.1,.36,0xefa779);
      wood.box(pane,1.52+sign*.27,back,1.12,.035,.052,walnut);
    }
    wood.box(pane,.35,back+.08,1.12,.7,.16,0xf8c58b);
    wood.box(pane,2.77,back+.08,1.12,.86,.16,0xf8c58b);
    wood.box(pane,1.52,back,.043,1.7,.09,walnut);
    wood.box(side*.72,1.14,back-.12,.13,2.28,.2,0x803f33);
    for (const up of [.69,1.65]) {
      decor.piece(bevel,side*.293,up,back-.21,.515,.77,.046,accent);
      metal.box(side*.293,up+.36,back-.236,.45,.016,.012,gold);
    }
  }
  wood.box(0,1.15,back-.085,1.29,2.3,.19,0x824437);
  wood.box(0,2.33,back-.145,1.59,.14,.22,0xac6935);
  metal.piece(ball,.47,1.1,back-.3,.105,.105,.105,gold);
  glow.box(0,.023,back-.22,1.28,.026,.021,ivory);
  glow.box(0,2.26,back-.26,1.25,.022,.021,ivory);
  const wreath = new THREE.Mesh(new THREE.PlaneGeometry(.74,.74),new THREE.MeshBasicMaterial({
    map:maps.wreath.value,alphaTest:.32,
  }));
  wreath.position.set(0,1.65,back-.27);
  wreath.rotation.y = Math.PI;
  model.add(wreath);

  const hearth = -back+.5;
  block('hearth',0,-back+.42,1.84,.87);
  wall.box(0,1.82,hearth-.12,1.52,2.74,.31,0xfedebe);
  decor.box(0,.55,hearth+.06,1.28,.96,.12,0x211221);
  wall.box(0,.085,hearth,1.76,.17,.81,0xecceb7);
  wall.box(0,1.04,hearth,1.65,.24,.48,0xffdbc4);
  wood.piece(bevel,0,1.23,hearth,1.84,.14,.75,0xc48158);
  metal.box(0,1.175,hearth+.375,1.78,.027,.021,gold);
  anchor('fire_hearth',0,.32,hearth+.31);
  for (const side of [-1,1]) {
    wall.box(side*.692,.58,hearth,.29,.91,.54,0xffdccd);
    metal.box(side*.548,.56,hearth+.28,.034,.78,.032,gold);
    wood.piece(cylinder,0,.208-side*.06,hearth+.22,.132,.9,.132,walnut,0,Math.PI/2,side*.23);
    decor.piece(bevel,side*.695,1.008,hearth+.43,.154,.38,.086,wine,0,-side*.09);
    decor.piece(bevel,side*.72,1.184,hearth+.43,.178,.095,.12,ivory);
    decor.piece(ball,side*.636,.852,hearth+.43,.233,.128,.11,wine);
    for (let index=0; index<3; index++) {
      const height = .136+index*.069, east = side*(.54+index*.103);
      decor.piece(cylinder,east,1.3+height/2,hearth+.15,.074,height,.074,ivory);
      glow.piece(ball,east,1.34+height,hearth+.15,.033,.09,.033,ivory);
    }
  }
  for (let index=0; index<33; index++) {
    const east = (index-16)*.051, height = 1.3-.116*Math.cos(3.1*east);
    decor.piece(leaf,east,height,hearth+.412,.09,.235,.09,index%2 ? spruce : 0x44864d,0,index%2 ? .9 : -.9);
    if (index%3===1) glow.piece(ball,east,height,hearth+.466,.055,.053,.055,0xffbe61);
  }
  for (const slot of [-1,0,1]) {
    const east = slot*1.214, up = slot ? 1.87 : 2.023, south = slot ? -back+.1 : hearth+.11;
    wood.piece(bevel,east,up,south,.96,.72,.091,0x73362c);
    metal.box(east,up,south+.052,.862,.617,.027,gold);
    decor.box(east,up,south+.067,.813,.569,.018,ivory);
    decor.box(east,up,south+.084,.71,.47,.022,accent);
    metal.piece(hoop,east,up,south+.097,.239,.239,.08,gold);
    anchor('photo_'+(slot+2),east,up,south+.12);
  }

  const treeEast = -half+.8, treeSouth = -back+.88;
  block('fir',treeEast,treeSouth,1.31,1.31);
  wood.piece(cylinder,treeEast,.27,treeSouth,.198,.54,.198,0x884d31);
  const rows = [8,10,13][tier];
  for (let row=0; row<rows; row++) {
    const ratio = row/rows, radius = .582-.482*ratio;
    const count = Math.ceil(18-10*ratio);
    for (let index=0; index<count; index++) {
      const angle = 2*Math.PI*index/count+row*.58;
      const up = .406+ratio*1.79+.05*Math.cos(angle*3);
      const east = Math.sin(angle)*radius, south = Math.cos(angle)*radius;
      decor.piece(leaf,treeEast+east*.63,up+.1,treeSouth+south*.63,.41-.23*ratio,.38,radius*1.54,
        index%2 ? spruce : 0x347054,0,.19,angle);
      if (index%2 === 0) glow.piece(ball,treeEast+east*1.14,up+.09,treeSouth+south*1.14,.047,.047,.047,ivory);
      else if ((index+row)%3) metal.piece(ball,treeEast+east*1.16,up,treeSouth+south*1.16,.11,.124,.11,row%3 ? gold : wine);
    }
  }
  for (let point=0; point<5; point++) glow.piece(leaf,treeEast,2.29,treeSouth,.1,.392,.069,gold,0,point*Math.PI/5);
  for (let index=0; index<3; index++) {
    const east = treeEast+.33*(index-1), height = .205+.074*index;
    decor.piece(bevel,east,height/2,treeSouth+.485,.308,height,.282,[accent,wine,ivory][index]);
    metal.box(east,height/2,treeSouth+.485,.044,height+.008,.29,gold);
    metal.box(east,height+.005,treeSouth+.485,.314,.015,.041,gold);
    for (const side of [-1,1]) metal.piece(hoop,east+side*.045,height+.049,treeSouth+.485,.112,.065,.06,gold,0,side*.61);
  }

  const couch = -half+.59;
  block('sofa',couch,.26,1,2.16,1.08);
  wood.piece(bevel,couch,.205,.26,.918,.359,2.18,0x724032);
  decor.piece(bevel,couch-.335,.7,.26,.241,.81,2.16,accent);
  for (const side of [-1,1]) {
    decor.piece(bevel,couch,.474,.26+.465*side,.845,.24,.882,accent);
    decor.piece(bevel,couch,.57,.26+side,.919,.47,.188,accent);
    decor.piece(bevel,couch-.106,.778,.26+.62*side,.205,.412,.441,side===1 ? ivory : wine,0,.164,side*.36);
    metal.piece(ball,couch+.053,.785,.26+.61*side,.049,.049,.049,gold);
  }
  carpet.frame.makeRotationX(-Math.PI/2);
  carpet.panel(0,.05,.009,Math.min(3.6,half*1.17),2.99,0xffffff,0);
  const table = bakery ? half-.85 : -half+1.68;
  const length = bakery ? 2.64 : 1.22;
  const surface = bakery ? .93 : .522;
  block('table',table,0,.79,length,surface+.2);
  for (const east of [-.3,.3]) for (const side of [-1,1]) {
    const south = (length/2-.092)*side;
    wood.piece(cylinder,table+east,surface/2,south,.077,surface,.079,0x874934);
    for (const up of [.1,surface-.12]) metal.piece(cylinder,table+east,up,south,.092,.032,.092,gold);
  }
  wood.piece(bevel,table,surface-.054,0,.823,.11,length,0xf2b77a);
  if (bakery) {
    decor.piece(bevel,table,.47,0,.773,.824,length-.05,accent);
    for (const up of [.15,.793]) metal.box(table-.39,up,0,.019,.021,length-.17,gold);
    for (const south of [-.81,0,.81]) {
      decor.piece(cylinder,table,1.006,south,.114,.139,.114,ivory);
      metal.piece(cylinder,table,1.09,south,.534,.023,.534,gold);
      for (let layer=0; layer<5; layer++) decor.piece(cylinder,table,1.12+.042*layer,south,.431,.043,.431,
        layer%2 ? ivory : south===0 ? wine : 0x874434);
      for (let berry=0; berry<12; berry++) {
        const angle = berry*Math.PI/6;
        decor.piece(ball,table+.164*Math.sin(angle),1.35,south+.164*Math.cos(angle),.076,.079,.076,berry%2 ? wine : ivory);
      }
    }
  } else {
    for (const side of [-1,1]) {
      const south = .285*side;
      decor.piece(cylinder,table,surface+.019,south,.285,.024,.285,ivory);
      decor.piece(cylinder,table,surface+.101,south,.148,.153,.148,side===1 ? wine : spruce);
      decor.piece(cylinder,table,surface+.181,south,.121,.009,.121,walnut);
      metal.piece(cylinder,table,surface+.163,south,.153,.013,.153,gold);
      decor.piece(hoop,table+.083,surface+.105,south,.104,.112,.11,ivory);
      for (const across of [-.034,.021]) decor.piece(bevel,table+across,surface+.193,south,.046,.033,.042,ivory);
      for (const across of [-.21,.245]) {
        decor.piece(cylinder,table+across,surface+.016,.141*side,.124,.029,.124,0xdb8b4f);
        for (const offset of [-.03,0,.026]) decor.piece(ball,table+across+offset,surface+.029,.141*side+offset*.56,.021,.011,.023,walnut);
      }
    }
  }
  const shelf = half-.56;
  block('books',shelf,-back+.55,.85,.82);
  for (const side of [-1,1]) wood.box(shelf+side*.415,1.22,-back+.377,.088,2.44,.63,0xbd824b);
  for (let row=0; row<6; row++) {
    wood.box(shelf,.14+.45*row,-back+.377,.958,.071,.67,0xa1663d);
    if (row===5) break;
    for (let index=0; index<7; index++) {
      const east = shelf+(index-3)*.099;
      const height = .27+.046*((index+row)%3);
      decor.piece(bevel,east,.176+.45*row+height/2,-back+.48,.098,height,.34,
        [spruce,wine,0x462a32,accent,0x382947][(index+row)%5]);
      for (const band of [.041,height-.065]) metal.box(east,.176+.45*row+band,-back+.653,.082,.01,.013,gold);
    }
  }
  const loader = new THREE.TextureLoader();
  function fabric(kind: 'rug' | 'brick') {
    const material = new THREE.MeshStandardMaterial({color:kind==='rug' ? accent : 0x984734,roughness:.89});
    let released = false;
    material.addEventListener('dispose',() => { released = true; });
    void loader.loadAsync(ctx.base+'textures/village/hearth-'+kind+'.webp').then(map => {
      if (released) { map.dispose(); return; }
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = [1,2,4][tier];
      material.color.set(0xffffff);
      material.map = map;
      material.needsUpdate = true;
    }).catch(() => {});
    return material;
  }
  model.add(solid(wood,new THREE.MeshStandardMaterial({map:maps.timber.value,roughness:.71})),
    solid(wall,fabric('brick')),solid(carpet,fabric('rug')),
    solid(decor,new THREE.MeshStandardMaterial({roughness:.84})),
    solid(metal,new THREE.MeshStandardMaterial({metalness:.51,roughness:.31})),
    solid(glow,new THREE.MeshBasicMaterial({color:new THREE.Color(5.1,3.5,2.1)})));
  return model;
}
