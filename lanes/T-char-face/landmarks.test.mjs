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

const sample05 = {
  her: {cheeks:[180,394], left:[190,258], right:[316,384], eye:226, tip:284, mouth:317, chin:378, lips:51, aperture:27},
  him: {cheeks:[170,388], left:[182,252], right:[310,380], eye:218, tip:287, mouth:323, chin:400, lips:64, aperture:15},
};

for (const who of ['her','him']) for (const suffix of ['','_lod1']) {
  test(who+suffix+': T11 vs 05: exported front landmarks, closed smile and occluded iris', async ()=>{
    const folder = 'public/characters/'+who+'/';
    const {faceGuide} = JSON.parse(readFileSync(folder+'skeleton.json','utf8'));
    const doc = await reader.read(folder+'face'+suffix+'.glb');
    const part = name => doc.getRoot().listNodes().find(node=>node.getName()===name).getMesh().listPrimitives()[0];
    const face = part('Face'), skin = points(face), overlay = points(part('eye_over'));
    const reference = sample05[who];
    const breadth = span(reference.cheeks);
    const chin = Math.min(...skin.filter(point=>point.depth>.07).map(point=>point.height));
    const nose = skin.reduce((tip,point)=>point.depth>tip.depth ? point : tip);
    const cavity = skin.filter(point=>point.column===564 && point.row===784 && point.depth>.102);
    const seam = cavity.filter(point=>Math.abs(point.across)<.0001);
    const mouth = seam.reduce((sum,point)=>sum+point.height,0)/seam.length;
    const lips = span(cavity.map(point=>point.across));
    const width = section(face,skin,faceGuide.eyeLine-.016);
    const height = faceGuide.crown-chin;
    const jaw = section(face,skin,mouth)/width;
    const atlas = sharp(doc.getRoot().listTextures()[0].getImage());
    const {data,info} = await atlas.greyscale().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,suffix ? 1024 : 2048);
    assert.equal(info.width,info.height);
    const scale = info.width/1024;
    const sample = (column,row)=>data[row*scale*info.width+column*scale];
    const scan = Array.from({length:380},(_,index)=>sample(index+18,834));
    const diameter = scan.findLastIndex(value=>value<120)-scan.findIndex(value=>value<120);
    assert(scan[179]<40 && scan[26]>175 && scan[353]>175, 'dark pupil between two pale corners');
    assert(diameter/380>.45 && diameter/380<.60, 'broad iris: '+diameter/380);
    for (const row of [695,708,957,971]) assert(sample(197,row)<168, 'no white gap at row '+row);
    assert(sample(197,951)>sample(197,834)+35, 'reflected light at the base');
    assert.equal(seam.length,2);
    assert(span(seam.map(point=>point.height))<.00003);
    assert(jaw<.83 && section(face,skin,chin+.012)/width<.32, 'tapered jaw');
    assert(Math.abs(lips/width-reference.lips/breadth)<.026, 'smile span: '+lips/width);
    for (const side of [1,-1]) {
      const lid = overlay.filter(point=>point.column<416 && point.across*side>0);
      const corners = lid.filter(point=>Math.abs(point.column-208)>189);
      const eye = corners.reduce((sum,point)=>sum+point.height,0)/corners.length;
      const aperture = span(lid.filter(point=>point.column===208).map(point=>point.height))/width;
      const opening = span(lid.map(point=>point.across))/width;
      const desired = span(side<0 ? reference.left : reference.right)/breadth;
      const measured = [eye,nose.height,mouth,chin].map(level=>(faceGuide.crown-level)/height);
      const target = [reference.eye,reference.tip,reference.mouth,reference.chin].map(level=>level/reference.chin);
      if (side===1) console.log(who+suffix,'eye width, aperture, iris/eye, jaw, eye line, tip, mouth, chin',
        [opening,aperture,diameter/380,jaw,...measured].map(value=>value.toFixed(4)).join(' '));
      assert(Math.abs(opening/desired-1)<=.08, 'eye width/face width: '+opening);
      assert(Math.abs(aperture-reference.aperture/breadth)<.012, 'opening height: '+aperture);
      assert(Math.abs(chin-faceGuide.chin)<.0001);
      for (const [index,level] of measured.entries()) assert(Math.abs(level-target[index])<=.05,
        'landmark '+index+': '+level+' vs '+target[index]);
      assert(Math.abs((mouth-chin)/(eye-chin)-(reference.chin-reference.mouth)/(reference.chin-reference.eye))<.05);
      assert(Math.abs((nose.height-chin)/(eye-chin)-(reference.chin-reference.tip)/(reference.chin-reference.eye))<.05);
    }
  });
}
