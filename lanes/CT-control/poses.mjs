import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { MathUtils, OrthographicCamera, Quaternion, Vector3 } from 'three';
import sharp from 'sharp';
import { surface } from './strip.mjs';

const { radToDeg } = MathUtils;
const sides = ['left','right'];
const identity = new Quaternion();
const position = bone => bone.getWorldPosition(new Vector3());
const segment = (parent,child,base) => position(child).sub(position(parent)).normalize()
  .applyQuaternion(base.getWorldQuaternion(new Quaternion()).invert());
const pitch = vector => radToDeg(Math.atan2(vector.z,-vector.y));

function measure({rig,body}) {
  const target = name=>rig.root.vrm.humanoid.getNormalizedBoneNode(name);
  const chest = target('upperChest');
  const lean = -pitch(segment(chest,target('hips'),body));
  const limbs = sides.map(side=>{
    const joint = name=>target(side+name);
    const arm = segment(joint('UpperArm'),joint('LowerArm'),chest);
    const fore = segment(joint('LowerArm'),joint('Hand'),chest);
    const leg = segment(joint('UpperLeg'),joint('LowerLeg'),body);
    const shin = segment(joint('LowerLeg'),joint('Foot'),body);
    const toes = segment(joint('Foot'),joint('Toes'),body);
    return {swing:pitch(arm),out:radToDeg(Math.asin(arm.x)),elbow:radToDeg(arm.angleTo(fore)),
      thigh:pitch(leg),knee:radToDeg(leg.angleTo(shin)),toe:radToDeg(Math.atan2(-toes.y,toes.z))};
  });
  return {lean,limbs};
}

const frames = new Map([
  [16,'Đứng'],[27,'Khởi bước'],[60,'Đi bộ'],[73,'Chuyển chân'],
  [170,'Chạy'],[179,'Thu chân'],[331,'Nước rút'],[340,'Đạp sau'],
  [347,'Lấy đà'],[350,'Rời đất'],[367,'Đỉnh nhảy'],[379,'Sắp chạm'],
  [382,'Chạm đất'],[386,'Hấp lực'],[399,'Hãm bước'],[413,'Thu về'],
]);
const groups = ['walk','run','jump','stop'];
const width = 844, height = 390, scale = 3;
const output = process.env.CT5_STRIP;
const before = output === 'before';
const round = number=>Math.round(number);
const report = ({lean,limbs})=>[round(lean),...limbs.map(limb=>Object.values(limb).map(round).join('/'))].join('  ');

function shot(tick,actors,samples,side) {
  const pixels = Buffer.alloc(width*height*scale*scale*4);
  const depth = new Float64Array(width*height*scale*scale).fill(1);
  const jump = tick>=347 && tick<=379;
  const pixelScale = jump ? 115 : 163;
  const floor = 334;
  const aspect = width/pixelScale/2, range = height/pixelScale/2;
  let notes = '';
  actors.forEach(({body},index)=>{
    const center = body.position.clone().setY((floor-height/2)/pixelScale);
    const angle = body.rotation.y+(side?Math.PI/2:.7);
    const camera = new OrthographicCamera(-aspect,aspect,range,-range,.1,12);
    center.addScaledVector(new Vector3(Math.cos(angle),0,-Math.sin(angle)),(index? -1:1)*aspect*.5);
    camera.position.set(5*Math.sin(angle),0,5*Math.cos(angle)).add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    body.traverseVisible(mesh=>{ if (mesh.isSkinnedMesh) surface(mesh,camera,depth,pixels); });
    const left = index*422;
    notes += '<ellipse cx="'+(left+211)+'" cy="334" rx="85" ry="6" fill="url(#shadow)"/>';
    notes += '<text x="'+(left+18)+'" y="359" font-size="13" fill="#d9e4ee">'+(body.name==='him'?'Anh':'Em')+'　Thân　　Trái: Vai / Dạng / Khuỷu / Đùi / Gối / Mũi　　Phải</text>';
    notes += '<text x="'+(left+18)+'" y="380" font-family="Consolas" font-size="15">'+report(samples[index])+'</text>';
  });
  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="844" height="390">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#081322"/><stop offset=".81" stop-color="#345173"/><stop offset="1" stop-color="#162b44"/></linearGradient>
      <radialGradient id="shadow"><stop stop-color="#05081a" stop-opacity=".8"/><stop offset="1" stop-color="#05081a" stop-opacity="0"/></radialGradient></defs>
    <rect width="844" height="390" fill="url(#sky)"/><rect y="344" width="844" height="46" fill="#071525"/>
    <path stroke="#91b5d1" stroke-opacity=".4" d="M0 334H844M422 35V390"/>
    <g font-family="Arial" fill="#fff2d7"><text x="18" y="26" font-weight="bold" font-size="20">${frames.get(tick)}</text>
      <text x="422" y="25" text-anchor="middle" font-size="16" fill="#ebc783">${before?'CT4':'CT5   CMU'}　${side?'Nghiêng':'Góc 3/4'}</text>
      <text x="826" y="25" text-anchor="end" font-size="16">F${tick}　${(tick/60).toFixed(3)} s</text>${notes}</g>
    <rect x=".5" y=".5" width="843" height="389" fill="none" stroke="#526780"/></svg>`);
  return sharp(pixels,{raw:{width:width*scale,height:height*scale,channels:4}}).resize(width,height).png().toBuffer()
    .then(input=>sharp(overlay).composite([{input}]).png().toBuffer());
}

export function inspect(...actors) {
  let tick = 0;
  const swapped = actors[0].body.name==='him';
  const images = [];
  const maxima = {out:0,elbow:0,knee:0,wrist:0};
  const ranges = new Map();
  function check(actor,index,sample) {
    const {take} = actor.status;
    if (index) assert.ok(!['air','jump','soft','hard'].includes(take),'flat companion copied jump at '+tick);
    const {limbs,lean} = sample;
    for(const [side,limb] of limbs.entries()) {
      const {out,elbow,knee} = limb;
      const label = actor.body.name+' '+take+' F'+tick+' '+sides[side];
      const nodes = actor.rig.root.vrm.humanoid;
      const hand = nodes.getNormalizedBoneNode(sides[side]+'Hand');
      const wrist = radToDeg(hand.quaternion.angleTo(identity));
      maxima.out = Math.max(maxima.out,Math.abs(out));
      maxima.elbow = Math.max(maxima.elbow,elbow);
      maxima.knee = Math.max(maxima.knee,knee);
      maxima.wrist = Math.max(maxima.wrist,wrist);
      assert.ok(Math.abs(out)<=25,label+' abduction '+out);
      assert.ok(elbow>=0 && elbow<=145.001 && knee>=0 && knee<=150.001,label+' hinge '+elbow+' '+knee);
      assert.ok(wrist<=40.001,label+' wrist '+wrist);
      assert.ok((side?1:-1)*nodes.getNormalizedBoneNode(sides[side]+'LowerArm').rotation.y>=0,label+' elbow reversed');
    }
    if (tick===16) assert.ok(limbs.every(({elbow})=>elbow>=10 && elbow<=25));
    if (!index && tick===367) {
      assert.ok(lean>=14 && lean<=21 && limbs[0].thigh>=60 && limbs[0].thigh<=90 && limbs[1].thigh<0);
      assert.ok(limbs[0].swing<-20 && limbs[1].swing>25 && limbs.every(({elbow})=>elbow>=75 && elbow<=105));
      assert.ok(limbs.every(({toe})=>Math.abs(toe-32)<=15));
    }
    if (!index && [347,386].includes(tick)) assert.ok(lean>=20 && lean<=35,tick+' lean '+lean);
    const section = tick>=53 && tick<=88 ? 'walk' : tick>=170 && tick<=195 ? 'run' : tick>=317 && tick<=344 ? 'sprint' : '';
    if (section) {
      const tag = actor.body.name+' '+section;
      const values = ranges.get(tag) ?? [];
      values.push(...limbs);
      ranges.set(tag,values);
    }
  }
  return { frame(player) {
    tick++;
    const samples = actors.map(measure);
    if (!before) actors.forEach((actor,index)=>check(actor,index,samples[index]));
    if (frames.has(tick) && output && (!swapped || tick>=347)) {
      console.log('frame',tick,player.anim,...samples.map(report));
      for(const side of [true,false]) images.push(shot(tick,actors,samples,side));
    }
  },async finish() {
    if (!before) {
      assert.equal(ranges.size,6);
      console.log('CT5 limits',tick,JSON.stringify(maxima));
      for (const [label,values] of ranges) {
        const swings = values.map(limb=>limb.swing);
        const amplitude = (Math.max(...swings)-Math.min(...swings))*.5;
        const elbow = values.reduce((sum,limb)=>sum+limb.elbow,0)/values.length;
        const opposition = values.reduce((sum,limb)=>sum+limb.swing*limb.thigh,0)/values.length;
        console.log('CT5',label,'amplitude / mean elbow / opposition',amplitude,elbow,opposition);
        assert.ok(opposition<0,label);
        if (label.endsWith('walk')) assert.ok(amplitude>=20 && amplitude<=30 && elbow>15 && elbow<25,label);
        else assert.ok(amplitude>=44 && amplitude<=60 && elbow>=80 && elbow<=90,label);
      }
    }
    if (!output) return;
    const tiles = await Promise.all(images);
    for(const [group,name] of groups.slice(swapped?2:0).entries()) {
      const file = (before?'ct4-':'ct5-')+(swapped?'him-':'')+name+'.webp';
      await sharp({create:{width:width*2,height:height*4,channels:3,background:'#0b1930'}})
        .composite(tiles.slice(group*8,group*8+8).map((input,index)=>({input,left:index%2*width,top:Math.floor(index/2)*height})))
        .webp({quality:92}).toFile(fileURLToPath(new URL(file,import.meta.url)));
    }
  }};
}
