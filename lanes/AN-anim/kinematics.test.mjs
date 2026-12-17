import test from 'node:test';
import assert from 'node:assert/strict';
import { Line3, Ray, Vector3 } from 'three';
import { roles, studio, point, dt } from './studio.mjs';
import { bank } from './reel.ts';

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
