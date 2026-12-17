import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Line3, Mesh, Ray, Raycaster, Vector3 } from 'three';
import { roles, studio, point, dt } from './studio.mjs';
import { bank } from '../../src/character/reel.ts';

test('paired GLBs: all 4 skin indices valid, compact palette and budget', async () => {
  const bytes = bank.reduce((total,data)=>total+Buffer.from(data,'base64').length,0);
  assert.ok(bytes < 1_500_000);
  console.log('Animation bank:',bytes,'bytes');
  for (const tier of [0,1,2]) {
    const { actors } = await studio(tier);
    for (const name of roles) {
      let calls = 1, triangles = 2, palette = 0;
      const used = new Set();
      actors[name].body.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        calls++;
        triangles += mesh.geometry.index.count/3;
        const joint = mesh.skeleton.bones;
        palette = Math.max(palette,joint.length);
        const { skinIndex,skinWeight } = mesh.geometry.attributes;
        assert.equal(skinIndex.itemSize,4);
        for (let vertex = 0; vertex < skinIndex.count; vertex++) {
          for (let channel = 0; channel < 4; channel++) {
            const bone = joint[skinIndex.getComponent(vertex,channel)];
            assert.ok(bone);
            if (skinWeight.getComponent(vertex,channel)) used.add(bone.name);
          }
        }
      });
      console.log(`tier ${tier} ${name}: ${used.size}/${palette} bones, ${calls} draws, ${triangles} tri incl shadow`);
      assert.ok(palette <= 60 && used.size <= 60 && calls <= 6 && triangles <= 25000);
    }
  }
});

for (const name of roles) test('world foot locks '+name, async () => {
  const { ctx,cast,actors } = await studio();
  const actor = actors[name], target = new Vector3(0,0,10);
  const gait = { speed:0,vertical:0,grounded:true,emote:null,turn:0 };
  const toes = [null,null];
  const mesh = actor.rig.root.getObjectByName(name+'Body');
  const vertices = [0,0], offsets = [Infinity,Infinity];
  for (let index=0;index<mesh.geometry.attributes.position.count;index++) {
    const position = mesh.getVertexPosition(index,new Vector3());
    if (Math.abs(position.y)>.002) continue;
    const side = position.x > 0 ? 0 : 1;
    const distance = Math.abs(position.z-.115);
    if (distance < offsets[side]) { offsets[side] = distance; vertices[side] = index; }
  }
  assert.ok(offsets.every(Number.isFinite));
  for (const [take,speed] of Object.entries({walk:1.8,jog:2.72,run:4.35,sprint:5.9,slope:1.5,stairs:1.4})) {
    ctx.world.floorAt = (_east,north)=>take==='stairs' ? Math.floor(north/.34)*.12 : take==='slope' ? north*.18 : 0;
    let worst = 0, steps = 0;
    const seen = new Set();
    gait.speed = speed;
    toes.fill(null);
    for (let frame = 0; frame < 300; frame++) {
      const distance = speed*frame*dt;
      actor.body.position.set(0,ctx.world.floorAt(0,distance),distance);
      gait.emote = frame>70 && frame<120 ? 'wave' : null;
      ctx.uniforms.uTime.value += dt;
      actor.animator.update(dt,gait,target,true);
      cast.updateMatrixWorld(true);
      seen.add(actor.status.take);
      for (const index of [0,1]) {
        const hit = index ? actor.status.second : actor.status.first;
        if (!hit.planted || frame < 5) { toes[index] = null; continue; }
        const boot = mesh.getVertexPosition(vertices[index],new Vector3()).applyMatrix4(mesh.matrixWorld);
        if (!toes[index]) { toes[index]=boot; steps++; }
        worst = Math.max(worst,boot.distanceTo(toes[index]));
      }
    }
    console.log(`${name} ${take}: vertices ${vertices}, ${steps} stance intervals, max drift ${(worst*1000).toExponential(3)} mm`);
    assert.ok(seen.has(take),[...seen].join(','));
    assert.ok(worst < .02 && steps >= 6);
  }
});

function capsules(actor) {
  const items = [];
  function add(name,radius,start,end) { items.push({name,radius,line:new Line3(start,end)}); }
  add('coat',.132,point(actor,'spine',0,.057),point(actor,'upperChest'));
  add('head',.092,point(actor,'head',0,.066),point(actor,'head',0,.125));
  for (const side of ['left','right']) {
    if (actor.body.name==='her') {
      const strand = `hair_${side}_`;
      add(side+'Locks',.037,point(actor,strand+'1'),point(actor,strand+'2'));
      add(side+'Ends',.033,point(actor,strand+'2'),point(actor,strand+'3'));
    }
    const elbow = point(actor,side+'LowerArm');
    add(side+'Sleeve',.045,point(actor,side+'UpperArm'),elbow);
    add(side+'Cuff',.036,elbow,point(actor,side+'Hand'));
  }
  return items;
}

for (const take of ['hands','hug','cheek','forehead','turnSmile','backHug','liftSpin']) test('contact '+take,async () => {
  const { actors:{her,him},pair } = await studio();
  const count = take === 'cheek' || take === 'forehead' ? 360 : 300;
  const sample = new Vector3(), nearest = new Vector3(), ray = new Ray();
  let minimum = Infinity, worst = '', gap = 0, chest = Infinity, head = Infinity;
  const hits = new Map();
  for (let frame = 0; frame <= count; frame++) {
    const at = frame/count;
    pair(take,at);
    if (at >= .36 && at <= .52) {
      if (take === 'cheek' || take === 'forehead') {
        const mark = take==='cheek' ? point(her,'head',-.057,.066,.079) : point(her,'head',0,.133,.094);
        gap = Math.max(gap,mark.distanceTo(point(him,'head',0,.044,.102)));
      }
    }
    if (take === 'hands' && at>.06) gap = Math.max(gap,point(her,'leftHand',.025,-.043).distanceTo(point(him,'rightHand',-.025,-.043)));
    const female = capsules(her), male = capsules(him);
    for (const first of female) for (const second of male) {
      if (take==='hands' && first.name==='leftCuff' && second.name==='rightCuff') continue;
      ray.origin.copy(first.line.start);
      first.line.delta(ray.direction).normalize();
      ray.distanceSqToSegment(second.line.start,second.line.end,sample,nearest);
      if (sample.distanceToSquared(ray.origin)>first.line.distanceSq()) {
        sample.copy(first.line.end);
        second.line.closestPointToPoint(sample,true,nearest);
      }
      const space = sample.distanceTo(nearest)-first.radius-second.radius;
      if (space < 0) {
        const name = `${first.name}/${second.name}`;
        if (space < (hits.get(name)?.space ?? 0)) hits.set(name,{space,frame});
      }
      if (first.name === second.name && first.name === 'coat') chest = Math.min(chest,space);
      if (first.name === second.name && first.name === 'head') head = Math.min(head,space);
      if (space < minimum) { minimum = space; worst = `${first.name}/${second.name}@${frame}`; }
    }
  }
  const mm = number => (number*1000).toFixed(2);
  if (hits.size) console.log('overlap:',...Array.from(hits,([key,hit])=>`${key}:${mm(hit.space)}@${hit.frame}`));
  console.log(`${take} mm: head ${mm(head)}, chest ${mm(chest)}, min ${mm(minimum)} ${worst}, gap ${mm(gap)}`);
  assert.ok(gap < .025 && minimum >= 0);
});

test('hug: head, neck, beret and hair after camera (5 mm penetration limit)', async () => {
  const { actors:{her,him},pair,lens } = await studio();
  lens('hug');
  function bounds(actor) {
    const female = actor === her;
    const top = point(actor,'head',0,female ? .183 : .11,-.016);
    return [
      ['neck',.052,new Line3(point(actor,'neck'),point(actor,'head',0,.04))],
      ['head',.1,new Line3(point(actor,'head',0,.074),point(actor,'head',0,.113))],
      [female ? 'beret' : 'hair',female ? .155 : .132,new Line3(top,point(actor,'head',0,female ? .185 : .117,-.032))],
    ];
  }
  let clearance = Infinity, worst = '', chin = Infinity, shoulder = 0;
  const ray = new Ray(), sample = new Vector3(), nearest = new Vector3();
  for (let frame=0;frame<=300;frame++) {
    pair('hug',frame/300);
    const partner = bounds(him);
    for (const [name,radius,line] of bounds(her)) for (const [other,width,segment] of partner) {
      ray.origin.copy(line.start);
      line.delta(ray.direction).normalize();
      ray.distanceSqToSegment(segment.start,segment.end,sample,nearest);
      if (sample.distanceToSquared(line.start) > line.distanceSq()) {
        sample.copy(line.end);
        segment.closestPointToPoint(sample,true,nearest);
      }
      const space = sample.distanceTo(nearest)-radius-width;
      if (space < clearance) { clearance = space; worst = name+'/'+other+'@'+frame; }
    }
    if (frame>=104 && frame<=222) {
      const cap = point(her,'head',0,.268,-.014);
      chin = Math.min(chin,point(him,'head',0,.01,.067).y-cap.y);
      shoulder = Math.max(shoulder,point(her,'head',.068,.057,.071).distanceTo(point(him,'leftUpperArm')));
    }
  }
  console.log('hug mm: crown/neck min', (clearance*1000).toFixed(2),worst,'chin above crown', (chin*1000).toFixed(2),'cheek to left shoulder axis max', (shoulder*1000).toFixed(2));
  assert.ok(clearance >= -.005,worst);
  assert.ok(chin > 0 && shoulder < .14);
});

test('T5 and 667x375 game camera preserve cheek contact and closed eyes', async () => {
  const { actors:{her,him},lens,pair,ctx } = await studio();
  lens('cheek');
  let gap = 0;
  for (let frame=0;frame<=180;frame++) {
    pair('cheek',frame/360);
    if (frame<125) continue;
    const cheek = point(her,'head',-.057,.066,.079);
    gap = Math.max(gap,cheek.distanceTo(point(him,'head',0,.044,.102)));
    const view = cheek.project(ctx.camera);
    assert.ok(Math.abs(view.x)<.9 && Math.abs(view.y)<.9 && Math.abs(view.z)<1);
    for (const actor of [her,him]) {
      const eyes = actor.body.getObjectByName('eye_over');
      for (const blink of ['blinkLeft','blinkRight']) assert.ok(eyes.morphTargetInfluences[eyes.morphTargetDictionary[blink]]>.98);
    }
  }
  console.log('Post-camera gap (mm)',gap*1000);
  assert.ok(gap<.005);
});

function angle(actor, side) {
  const elbow = point(actor,side+'LowerArm');
  const upper = elbow.clone().sub(point(actor,side+'UpperArm'));
  return upper.angleTo(point(actor,side+'Hand').sub(elbow))*180/Math.PI;
}

function smile(actor) {
  const face = actor.body.getObjectByName('Face');
  return face.morphTargetInfluences[face.morphTargetDictionary.smile];
}

function skinForRays(actor) {
  const meshes = [];
  const vertex = new Vector3();
  for (const name of [actor.body.name+'Body','Face','eye_over']) {
    const source = actor.body.getObjectByName(name);
    const geometry = new BufferGeometry();
    const positions = new BufferAttribute(new Float32Array(source.geometry.attributes.position.count*3),3);
    geometry.setIndex(source.geometry.index);
    geometry.setAttribute('position',positions);
    const mesh = new Mesh(geometry);
    mesh.name = name;
    meshes.push({mesh,source,positions});
  }
  function pose() {
    for (const {mesh,source,positions} of meshes) {
      for (let index = 0; index < positions.count; index++) {
        source.getVertexPosition(index,vertex).applyMatrix4(source.matrixWorld);
        positions.setXYZ(index,vertex.x,vertex.y,vertex.z);
      }
      mesh.geometry.computeBoundingSphere();
    }
  }
  return {pose,parts:meshes.map(item=>item.mesh)};
}

for (const role of roles) {
  test('V23: T8 hold, all four landmarks from '+role,()=>hugVisibility(role));
  test('V23: S13 with wind, all four landmarks from '+role,()=>hugVisibility(role,.35));
}

async function hugVisibility(role,wind) {
  const {actors:{her,him},ctx,lens,pair} = await studio(1,role,wind);
  if (wind !== undefined) assert.ok(her.drape && him.drape);
  lens('hug');
  const female = skinForRays(her), male = skinForRays(him);
  const parts = [...female.parts,...male.parts];
  const [,face,lids] = female.parts;
  const camera = ctx.camera, ray = new Raycaster();
  const eyes = her.body.getObjectByName('eye_over');
  const clear = [0,0,0,0];
  let chin = Infinity, back = Infinity;
  let total = 0, together = 0, closed = 1, smileMin = 1, low = 180, high = 0;
  for (let frame=0;frame<=228;frame++) {
    pair('hug',frame/300);
    if (frame<96) continue;
    female.pose();
    male.pose();
    const coat = female.parts[0].geometry;
    coat.computeBoundingBox();
    chin = Math.min(chin,point(him,'head',0,-.013,.088).y-coat.boundingBox.max.y);
    back = Math.min(back,point(her,'rightUpperArm').y-point(him,'leftHand').y);
    const blink = Math.min(...['blinkLeft','blinkRight'].map(key=>eyes.morphTargetInfluences[eyes.morphTargetDictionary[key]]));
    const lid = .104-.010*blink;
    const marks = [[.039,lid,.100],[-.039,lid,.100],[0,.060,.127],[0,.034,.115]];
    let visible = 0;
    for (const [index,mark] of marks.entries()) {
      const target = point(her,'head',...mark);
      const screen = target.clone().project(camera);
      if (Math.max(Math.abs(screen.x),Math.abs(screen.y),Math.abs(screen.z))>=1) continue;
      ray.setFromCamera(screen,camera);
      const first = ray.intersectObjects(parts,false)[0];
      if (!first || first.object !== (index<2 ? lids : face) || first.point.distanceTo(target)>.012) continue;
      visible++;
      clear[index]++;
    }
    if (visible===marks.length) together++;
    total++;
    closed = Math.min(closed,blink);
    smileMin = Math.min(smileMin,smile(her));
    low = Math.min(low,angle(him,'left'),angle(him,'right'));
    high = Math.max(high,angle(him,'left'),angle(him,'right'));
  }
  console.log('V23',role,'wind',wind ?? 'off','L R nose mouth',...clear,'joint',together+'/'+total,'lids',closed.toFixed(3),'smile',smileMin.toFixed(3),'elbows',low.toFixed(2),high.toFixed(2));
  console.log('V23',role,'chin above beret mm',(chin*1000).toFixed(2),'wrist below shoulder mm',(back*1000).toFixed(2));
  assert.equal(total,133);
  assert.ok(together/total >= .9);
  assert.ok(chin>0 && back>.025);
  assert.ok(closed>.98 && smileMin>.3);
  assert.ok(low>=80 && high<=100);
}

test('S13: hug clears hair colliders and releases both temples on interruption',async () => {
  const {actors,lens,pair,director} = await studio(1,'her',.35);
  lens('hug');
  const sample = new Vector3(), relative = new Vector3(), radii = new Vector3();
  let checks = 0, minimum = Infinity, peak = 0;
  for (let frame=0;frame<=300;frame++) {
    pair('hug',frame/300);
    if (!frame) continue;
    for (const role of roles) {
      const {particles,colliders} = actors[role].drape.chains;
      for (const {bone,rest,probe,radius} of particles) {
        if (!/^(hair_|braid_)/.test(bone.name)) continue;
        peak = Math.max(peak,bone.position.distanceTo(rest));
        sample.copy(probe).applyMatrix4(bone.matrixWorld);
        for (const collider of colliders) {
          relative.copy(sample).applyMatrix4(collider.inverse).sub(collider.center);
          minimum = Math.min(minimum,relative.divide(radii.copy(collider.radii).addScalar(radius)).length());
          checks++;
        }
      }
    }
  }
  console.log('S13 hug probes',checks,'minimum ratio',minimum.toFixed(6),'peak mm',(peak*1000).toFixed(2));
  assert.ok(checks>0 && minimum>=.9999 && peak>0 && peak<.095);
  const temples = ['left','right'].map(side=>actors.her.rig.bones['hair_side_'+side+'_1']);
  assert.ok(temples.every(bone=>bone.quaternion.w===1));
  pair('hug',.5);
  assert.ok(temples.every(bone=>bone.quaternion.w<1));
  director.release();
  assert.ok(temples.every(bone=>bone.quaternion.w===1));
});

test('cheek: bent arm, loose far hand and shy recovery after contact', async () => {
  const { actors:{her,him},pair,lens,ctx } = await studio();
  lens('cheek');
  let low = 180, high = 0, recovery = 0, waist = 0;
  let start, anticipation;
  for (let frame=0; frame<=360; frame++) {
    pair('cheek',frame/360);
    if (frame===0) start = him.body.position.x;
    if (frame===12) anticipation = him.body.position.x;
    if (frame>=58 && frame<=197) {
      const bend = angle(him,'right');
      low = Math.min(low,bend);
      high = Math.max(high,bend);
      const elbow = point(him,'rightLowerArm').project(ctx.camera);
      assert.ok(Math.abs(elbow.y)<1 && Math.abs(elbow.x)<1,'cropped elbow at '+frame);
      assert.ok(angle(him,'left') < 35);
    }
    if (frame>=125 && frame<=180) {
      const belt = point(her,'hips',.167,.09,.089);
      waist = Math.max(waist,point(him,'rightHand').distanceTo(belt));
    }
    if (frame>=274 && frame<=310) {
      const glove = point(her,'rightHand',-.063,-.104,0);
      const mark = point(her,'head',-.057,.066,.079);
      recovery = Math.max(recovery,glove.distanceTo(mark));
      assert.ok(her.rig.bones.head.getWorldDirection(new Vector3()).y < -.09 && smile(her) > .44);
    }
  }
  console.log('cheek elbow deg',low.toFixed(2),high.toFixed(2),'wrist to waist mm',(waist*1000).toFixed(2),'mitten to cheek mm',(recovery*1000).toFixed(2));
  assert.ok(anticipation < start-.01 && low >= 60 && high <= 100 && recovery < .015 && waist < .055);
});

test('turnSmile: head leads, two faces stay on screen and he answers', async () => {
  const { actors:{her,him},pair,lens,ctx } = await studio();
  lens('turnSmile');
  const onset = new Map();
  let width = 0, minFront = 1, minLook = 1;
  for (let frame=0; frame<=300; frame++) {
    pair('turnSmile',frame/300);
    for (const actor of [her,him]) {
      const { body,rig } = actor;
      for (const joint of ['head','upperChest','hips']) {
        const id = body.name+joint;
        if (!onset.has(id) && rig.bones[joint].getWorldDirection(new Vector3()).z>.1) onset.set(id,frame);
      }
      if (frame < 200) continue;
      const target = (actor===her ? him : her).body.position.clone().sub(body.position);
      width = target.length();
      assert.ok(width >= .6 && width <= .8 && body.getWorldDirection(new Vector3()).dot(target.normalize())>.995);
      const direction = rig.bones.head.getWorldDirection(new Vector3());
      minLook = Math.min(minLook,direction.dot(target));
      minFront = Math.min(minFront,direction.dot(ctx.camera.getWorldDirection(new Vector3()).negate()));
      for (const eye of ['leftEye','rightEye']) {
        const image = point(actor,eye).project(ctx.camera);
        assert.ok(Math.abs(image.x)<.85 && Math.abs(image.y)<.85 && Math.abs(image.z)<1);
      }
    }
    if (frame === 153) assert.ok(smile(her) > smile(him)+.2);
  }
  console.log('turnSmile frames',Object.fromEntries(onset),'m',width,'min front',minFront.toFixed(3),'min partner',minLook.toFixed(3));
  for (const role of roles) {
    const head = onset.get(role+'head'), shoulders = onset.get(role+'upperChest'), hips = onset.get(role+'hips');
    assert.ok(Math.abs(shoulders-head-6)<=1 && Math.abs(hips-shoulders-6)<=1);
  }
  assert.ok(onset.get('himhead') > onset.get('herhips') && smile(him)>.5 && minFront>.51 && minLook>.76);
});

test('CT locomotion signals only cue the matching actor', async () => {
  const { actors:{her,him},ctx } = await studio();
  const gait = {speed:0,grounded:true,emote:null,turn:0,vertical:0};
  const target = new Vector3(0,0,1);
  ctx.bus.dispatchEvent(new CustomEvent('character:locomotion',{detail:{character:'him',clip:'turn180',radians:-Math.PI,speed:0}}));
  for (const actor of [her,him]) actor.animator.update(dt,gait,target,true);
  assert.equal(him.status.take,'turn180');
  assert.equal(her.status.take,'idle');
});

test('turn hooks, anticipation, airborne, soft and hard recovery', async () => {
  const { cueMotion } = await import('../../src/character/animation.ts');
  const { actors:{her}, ctx } = await studio();
  const gait = {speed:0,grounded:true,emote:null,turn:0,vertical:0};
  const target = new Vector3(0,0,1);
  const tick = () => {
    ctx.uniforms.uTime.value += dt;
    her.animator.update(dt,gait,target,true);
    return her.status.take;
  };
  for (const cue of ['start','stop','turn90','turn180','pivot']) {
    gait.speed = cue === 'start' || cue === 'pivot' ? 4 : 0;
    assert.ok(cueMotion(her.body,cue,-1));
    assert.equal(tick(),cue);
  }
  for (const fall of [-3,-8]) {
    gait.speed = 0;
    gait.grounded = false;
    gait.vertical = 5.45;
    assert.equal(tick(),'jump');
    gait.vertical = fall;
    for (let frame=0;frame<20;frame++) tick();
    assert.equal(tick(),'air');
    gait.grounded = true;
    assert.equal(tick(),fall===-3?'soft':'hard');
    for (let frame=0;frame<40;frame++) tick();
    assert.equal(tick(),'idle');
  }
  her.animator.dispose();
  assert.equal(cueMotion(her.body,'turn90'),false);
});
