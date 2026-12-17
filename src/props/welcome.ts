import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { amber, baked, Batch, berry, brass, cedar, coal, snow, type Paint, type Point } from './craft';

const wool: Paint = { color: '#fff3e9', tile:'scarf', rough:.89, light:.31 };
const sway = (height: number) => THREE.MathUtils.smoothstep(.997-height,0,.39);

function holly(batch: Batch, east: number, level: number, depth: number) {
  for (const side of [-1,1]) {
    batch.add(new THREE.IcosahedronGeometry(1,1).scale(.069,.026,.012).rotateZ(side*.62),
      { color:'#26825b' },east+side*.057,level+.033,depth);
  }
  for (const offset of [-1,0,1]) {
    batch.oval([.023,.024,.023],[east+offset*.024,level+(offset ? -.012 : .021),depth+.015],berry,7);
  }
}

function scarf(batch: Batch) {
  const collar = new THREE.LatheGeometry([
    [.162,.894],[.24,.882],[.25,.909],[.243,.94],[.247,.982],[.226,1.014],[.169,1.012],
  ].map(([width,level]) => new THREE.Vector2(width,level)), batch.sides*2);
  const coords = collar.attributes.uv;
  for (let index = 0; index < coords.count; index++) coords.setY(index,.554+.227*coords.getY(index));
  batch.add(collar.rotateZ(-.072),wool,-.065);
  for (const side of [-1,1]) {
    const flap = new THREE.PlaneGeometry(.13,1,6,12);
    const { position, uv } = flap.attributes;
    const drop = side === 1 ? .39 : .294;
    const point = (across: number, along: number): Point => [
      .104+across+side*along*.078,.975-drop*along-.024*across,
      .259+.102*Math.sin(along*2.04)+side*.013+.011*Math.cos(across*98+along*4),
    ];
    for (let index = 0; index < position.count; index++) {
      position.setXYZ(index,...point(position.getX(index),1-uv.getY(index)));
      uv.setX(index,.19+uv.getX(index)*.239);
    }
    flap.computeVertexNormals();
    batch.add(flap,{ ...wool, sway });
    for (let fringe = -5; fringe <= 5; fringe++) {
      const end = point(fringe*.013,1.16+.038*Math.cos(fringe*5));
      batch.rod(point(fringe*.012,1),end,.005,{ color:fringe%2 ? '#a91336' : '#fff1c3',light:.13,sway },.003,4);
    }
  }
  batch.oval([.087,.067,.058],[.08,.96,.224],wool);
}

function handPacked(tier: Tier) {
  const batch = new Batch(tier);
  const segments = [14,23,34][tier];
  for (const [level,width,height] of [[.321,.403,.368],[.725,.312,.315],[1.126,.248,.239]]) {
    const form = new THREE.SphereGeometry(1,segments,segments-3);
    const vertices = form.attributes.position;
    for (let index = 0; index < vertices.count; index++) {
      const point = new THREE.Vector3().fromBufferAttribute(vertices,index);
      point.multiplyScalar(1+.021*Math.sin(point.x*9+level*7)*Math.sin(point.y*6+point.z*5));
      vertices.setXYZ(index,...point.toArray());
    }
    form.computeVertexNormals();
    batch.add(form.scale(width,height,width),snow,0,level);
  }
  for (const side of [-1,1]) {
    batch.oval([.027,.032,.021],[side*.083,1.161,.234],coal,9);
    batch.oval([.007,.007,.008],[side*.083-.006,1.17,.25],snow,6);
    batch.oval([.043,.021,.023],[side*.149,1.094,.193],{color:'#ffb49d'},8);
    const elbow: Point = [side*.43,.852+side*.077,.01];
    const palm: Point = [side*.594,.953+side*.137,.031];
    batch.rod([side*.246,.794,0],elbow,.03,cedar,.022);
    batch.rod(elbow,palm,.022,cedar,.017);
    for (const twig of [-1,0,1]) {
      batch.rod(palm,[side*(.682+.075*twig),palm[1]+.129-.07*twig,.043*twig],.016,cedar,.006);
    }
    batch.rod(elbow,[side*.524,.96+side*.107,-.054],.014,cedar,.008);
    batch.add(new THREE.SphereGeometry(1,7,5).scale(.081,.017,.025).rotateZ(side*.28+.34),snow,
      side*.347,.836+side*.042,.008);
  }
  for (let pebble = -3; pebble <= 3; pebble++) {
    batch.oval([.012,.012,.012],[pebble*.031,1.037+.005*pebble**2,.233-.0019*pebble**2],coal,7);
  }
  for (const level of [.39,.564,.71,.834]) {
    const depth = level < .59 ? Math.sqrt(1-((level-.321)/.368)**2)*.403 : Math.sqrt(1-((level-.725)/.315)**2)*.312;
    batch.oval([.029,.031,.021],[-.072,level,depth-.008],coal,9);
  }
  for (let ridge = 0; ridge < 6; ridge++) {
    const start = ridge/6, end = (ridge+1)/6;
    batch.rod([.062*start,1.117+.026*start,.228+.187*start],[.062*end,1.117+.026*end,.228+.187*end],
      .041*(1-start),{color:ridge%2 ? '#ef7221' : '#ff8f25'},.037*(1-end)+.003,9);
  }
  scarf(batch);
  const hat = (top: number, bottom: number, height: number, level: number, paint: Paint) => {
    batch.add(new THREE.CylinderGeometry(top,bottom,height,batch.sides*2).translate(0,level,0).rotateZ(.146),paint,0,1.305);
  };
  hat(.297,.304,.031,0,coal);
  hat(.194,.166,.237,.128,coal);
  hat(.176,.169,.068,.06,berry);
  hat(.177,.177,.008,.092,brass);
  hat(.201,.196,.012,.248,brass);
  batch.add(new THREE.SphereGeometry(1,segments,7).scale(.205,.045,.201).rotateZ(.146),snow,-.037,1.562);
  holly(batch,-.107,1.361,.142);
  return batch.finish();
}

export function snowman(ctx: Ctx, material: THREE.Material, asset?: THREE.Group) {
  const figure = asset ? baked(asset,ctx) : new THREE.Mesh(handPacked(ctx.quality.tier),material);
  if (asset) {
    figure.scale.setScalar(1.61/figure.geometry.boundingBox!.max.y);
  }
  figure.name = 'Người tuyết';
  figure.rotation.y = .61;
  return figure;
}

function lettering(ctx: Ctx) {
  const name = ctx.config.herName.replace(/[\u00b7\u2014\s]+/gu,' ').trim() || 'Em';
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const paint = canvas.getContext('2d')!;
  paint.font = 'italic bold 196px Georgia, "Times New Roman", serif';
  paint.textAlign = 'center';
  paint.lineJoin = 'round';
  paint.lineWidth = 12;
  paint.strokeStyle = '#4b1413';
  paint.strokeText(`Gửi ${name}`,512,221,966);
  paint.fillStyle = '#fff2c5';
  paint.fillText(`Gửi ${name}`,512,217,966);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(.78,.245),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  letters.position.set(-.066,.763,.074);
  return letters;
}

export function sign(ctx: Ctx, material: THREE.Material) {
  const batch = new Batch(ctx.quality.tier);
  batch.box([.109,.962,.092],[0,.448,0],cedar,.01);
  batch.box([1.068,.361,.068],[0,.759,.018],cedar,.029);
  batch.box([1.036,.317,.014],[0,.759,.052],brass,.007);
  batch.box([1.011,.294,.013],[0,.759,.061],{ ...cedar,color:'#cf9787' },.006);
  for (const side of [-1,1]) {
    batch.oval([.011,.011,.007],[side*.48,.756,.071],brass,6);
    batch.rod([0,.335,0],[.331*side,.63,.003],.026,cedar);
  }
  batch.oval([.526,.053,.081],[0,.936,.011],snow,14);
  batch.oval([.224,.051,.071],[-.24,.959,.014],snow,9);
  holly(batch,.28,.913,.079);
  const heart = new THREE.Shape();
  heart.moveTo(0,-.065);
  heart.bezierCurveTo(-.157,.04,-.043,.11,0,.037);
  heart.bezierCurveTo(.043,.11,.157,.04,0,-.065);
  batch.add(new THREE.ExtrudeGeometry(heart,{depth:.009,bevelSize:.005,bevelThickness:.005,bevelSegments:2,curveSegments:7}),
    { ...berry,light:.54 },.382,.757,.073);
  batch.oval([.009,.009,.006],[.349,.791,.087],amber,5);
  const plaque = new THREE.Mesh(batch.finish(),material);
  plaque.name = 'Biển thư';
  plaque.add(lettering(ctx));
  plaque.rotation.y = -.082;
  return plaque;
}
