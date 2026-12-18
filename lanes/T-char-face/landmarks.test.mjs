import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import sharp from 'sharp';

const reader = new NodeIO().registerExtensions([EXTTextureWebP]);
const span = values => Math.max(...values)-Math.min(...values);

function points(primitive) {
  const positions = primitive.getAttribute('POSITION');
  const coords = primitive.getAttribute('TEXCOORD_0');
  return Array.from({length:positions.getCount()}, (_,slot)=>{
    const [across,height,depth] = positions.getElement(slot,[]);
    const [column,row] = coords.getElement(slot,[]).map(value=>value*1024);
    return {across,height,depth,column,row};
  });
}

function section(primitive, skin, height) {
  const indices = primitive.getIndices().getArray(), cut = [];
  for (let index=0;index<indices.length;index++) {
    const start = skin[indices[index]], end = skin[indices[index%3===2 ? index-2 : index+1]];
    if (start.row>=648 || end.row>=648 || start.depth<0 || end.depth<0 || (start.height>height)===(end.height>height)) continue;
    cut.push(start.across+(end.across-start.across)*(height-start.height)/(end.height-start.height));
  }
  return span(cut);
}

for (const who of ['her','him']) for (const suffix of ['','_lod1']) {
  test(who+suffix+': T10 exported front landmarks, closed smile and iris', async ()=>{
    const folder = 'public/characters/'+who+'/';
    const {faceGuide} = JSON.parse(readFileSync(folder+'skeleton.json','utf8'));
    const doc = await reader.read(folder+'face'+suffix+'.glb');
    const part = name => doc.getRoot().listNodes().find(node=>node.getName()===name).getMesh().listPrimitives()[0];
    const face = part('Face'), skin = points(face), overlay = points(part('eye_over'));
    const her = who==='her';
    const chin = Math.min(...skin.filter(point=>point.depth>.07).map(point=>point.height));
    const nose = skin.reduce((tip,point)=>point.depth>tip.depth ? point : tip);
    const cavity = skin.filter(point=>point.column===564 && point.row===784 && point.depth>.102);
    const seam = cavity.filter(point=>Math.abs(point.across)<.0001);
    const mouth = seam.reduce((sum,point)=>sum+point.height,0)/seam.length;
    const lips = span(cavity.map(point=>point.across));
    const width = section(face,skin,faceGuide.eyeLine-.012);
    const jaw = section(face,skin,mouth)/width;
    const image = await sharp(doc.getRoot().listTextures()[0].getImage()).greyscale().raw().toBuffer();
    const lit = Array.from({length:284},(_,index)=>image[(692+index)*1024+201]);
    const glow = Math.max(...lit.slice(166,231));
    const rim = lit.findIndex((value,index)=>index>lit.indexOf(glow,166) && value<.82*glow);
    const origin = 284*(her ? .56-.12 : .44-.018);
    const iris = 2*(rim-origin)/284;
    assert(glow>85 && lit[125]<25 && lit[278]>200, 'pupil, lower arc, sclera');
    assert(iris>.63 && iris<.78, 'lit iris diameter inside limbal ring: '+iris);
    assert.equal(seam.length,2);
    assert(span(seam.map(point=>point.height))<.00003);
    assert(jaw <= (her ? .72 : .78));
    for (const side of [1,-1]) {
      const lid = overlay.filter(point=>point.column<416 && point.across*side>0);
      const corners = lid.filter(point=>Math.abs(point.column-208)>189);
      const eye = corners.reduce((sum,point)=>sum+point.height,0)/corners.length;
      const height = span(lid.filter(point=>point.column===208).map(point=>point.height));
      const line = (faceGuide.crown-eye)/(faceGuide.crown-chin);
      const aperture = height/width;
      const tip = (nose.height-chin)/(eye-chin);
      const smile = (mouth-chin)/(eye-chin);
      const mouthWidth = lips/span(lid.map(point=>point.across));
      if (side===1) console.log(who+suffix, 'line, aperture, iris, tip, mouth, width, jaw',
        [line,aperture,iris,tip,smile,mouthWidth,jaw].map(value=>value.toFixed(4)).join(' '));
      assert(line>=.50 && line<=.521);
      assert(her ? aperture>=.11 && aperture<=.13 : aperture>=.09 && aperture<=.11);
      assert(Math.abs(tip-.35)<.03);
      assert(Math.abs(smile-.22)<.018);
      assert(mouthWidth>=.90 && mouthWidth<=1);
    }
  });
}
