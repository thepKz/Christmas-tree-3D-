import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bone, EqualStencilFunc, Group, PerspectiveCamera, ReplaceStencilOp, Vector3, Vector4 } from 'three';
import { faceActing } from './acting.ts';

const vowels = ['A','I','U','E','O'];
const keys = ['blinkLeft','blinkRight','smile','shy','surprised'];

function actor(across, height) {
  const body = new Group(), head = new Bone();
  body.position.x = across;
  body.add(head);
  head.position.y = height-.1;
  const uniforms = { expression:{value:new Vector4(0,0,0,0)}, catchlight:{value:1}, blush:{value:0} };
  function part(name, names) {
    const node = new Group();
    node.name = name;
    node.material = { uniforms };
    node.morphTargetDictionary = Object.fromEntries(names.map((key,index) => [key,index]));
    node.morphTargetInfluences = names.map(() => 0);
    body.add(node);
    return key => node.morphTargetInfluences[node.morphTargetDictionary[key]];
  }
  const face = part('Face',[...keys,...vowels]), eyes = part('eye_over',keys.slice().reverse());
  const left = new Bone(), right = new Bone();
  left.name = 'leftEye'; right.name = 'rightEye';
  left.position.set(.041,.1,.081); right.position.set(-.041,.1,.081);
  head.add(left,right);
  function tick() {
    head.rotation.set(0,0,0);
    body.updateMatrixWorld();
  }
  return { body, bones:{head}, eyeLine:height, uniforms, left, right, face, eyes, tick, relight() {} };
}

function stage(rate = 60) {
  const her = actor(-.4,1.58), him = actor(.4,1.68);
  const ctx = { player:{anim:'idle'}, uniforms:{uTime:{value:0}}, camera:new PerspectiveCamera(), bus:new EventTarget() };
  const host = new Vector3(-1,0,1), controller = new AbortController();
  ctx.camera.position.set(0,1.6,.85);
  const faces = faceActing(ctx,{her,him},controller.signal);
  function step(count, shot, role='her', radius=3.1) {
    for (let frame=0; frame<count; frame++) {
      ctx.uniforms.uTime.value += 1/rate;
      her.tick(); him.tick();
      faces.update(1/rate,shot,role,radius,host);
      for (const who of [her,him]) {
        assert.ok(who.left.quaternion.equals(who.right.quaternion));
        assert.ok(Math.abs(who.left.rotation.y) <= .139 && Math.abs(who.left.rotation.x) <= .066);
        assert.equal(who.face('blinkLeft'),who.eyes('blinkRight'));
        assert.equal(who.uniforms.catchlight.value,1-who.eyes('blinkLeft'));
        for (const key of [...keys,...vowels]) assert.ok(who.face(key) >= 0 && who.face(key) <= 1);
        assert.ok(['smile','shy','surprised',...vowels].reduce((sum,key) => sum+who.face(key),0) <= 1);
      }
    }
  }
  function ink(role, ...glyphs) { ctx.bus.dispatchEvent(new CustomEvent('social:ink',{detail:{role,glyphs}})); }
  return { her, him, faces, controller, ctx, ink, step };
}

test('fringe ink is masked per head with a depth fallback and survives a rig replacement', () => {
  const { her, him, ctx, step } = stage();
  ctx.renderer = { getContextAttributes:() => ({ stencil:true }) };
  function prepare(person) {
    const eyes = person.body.getObjectByName('eye_over');
    eyes.geometry = { hasAttribute:key => key === '_fringe_ink' };
    eyes.material = { defines:{ GLINT:1 }, vertexShader:'void main() {}' };
    return [person.body.getObjectByName('Face').material, eyes.material];
  }
  const [skin,ink] = prepare(her), [other,lines] = prepare(him);
  step(2);
  for (const [face,layer,bit] of [[skin,ink,1],[other,lines,2]]) {
    assert.equal(face.stencilWriteMask,bit);
    assert.equal(face.stencilZFail,ReplaceStencilOp);
    assert.equal(layer.stencilFuncMask,bit);
    assert.equal(layer.stencilFunc,EqualStencilFunc);
    assert.equal(layer.stencilRef,face.stencilRef);
    assert.equal(layer.vertexShader.match(/attribute float _fringe_ink/g).length,1);
  }
  ctx.renderer.getContextAttributes = () => ({ stencil:false });
  Object.assign(her,actor(-.4,1.58));
  const [fresh,overlay] = prepare(her);
  step(1);
  assert.equal(fresh.stencilWrite,undefined);
  assert.equal(overlay.defines.FRINGE_INK,1);
  assert.match(overlay.vertexShader,/gl_Position.z = min/);
});

test('hug warms gradually, lids soften, blink phases differ, release clears the cheeks', () => {
  const {her,him,step} = stage();
  step(32,'hug');
  const early = her.uniforms.blush.value;
  step(46,'hug');
  assert.ok(her.uniforms.blush.value > early+.5 && her.face('shy') > .3);
  assert.ok(her.eyes('blinkLeft') > .45 && her.face('smile') > .34);
  step(18,'hug');
  assert.ok(her.eyes('blinkLeft') > .99 && him.eyes('blinkLeft') < .5);
  step(50);
  assert.equal(her.uniforms.blush.value,0);
  assert.equal(him.face('shy'),0);
});

for (const [shot,peak,end] of [['hands',120,214],['dance',115,184],['sit',163,272]]) {
  test(`${shot}: reciprocal glance eases in and out`, () => {
    const {her,him,step} = stage();
    step(39,shot);
    const early = her.left.rotation.y;
    step(peak-39,shot);
    const glance = her.left.rotation.y;
    assert.ok(glance > early+.03 && him.right.rotation.y < -.04);
    assert.ok(her.face('smile') > .31);
    step(end-peak,shot);
    assert.ok(her.left.rotation.y < glance-.03);
  });
}

test('Santa surprises only the guest, then smiles and resets even on interruption', () => {
  const {her,him,faces,step} = stage();
  step(45,'santa','him');
  assert.ok(him.face('surprised') > .58 && him.eyes('surprised') > .58);
  assert.equal(her.face('surprised'),0);
  step(96,'santa','him');
  assert.ok(him.face('surprised') === 0 && him.face('smile') > .44);
  faces.reset();
  step(45,'santa');
  assert.ok(her.face('surprised') > .58);
  faces.reset();
  assert.equal(her.face('surprised'),0);
});

test('idle portrait tracks the lens, blinks slowly and yields to locomotion', () => {
  const {her,ctx,step} = stage();
  step(65,undefined,'her',.82);
  assert.ok(her.left.rotation.y > .09 && her.bones.head.rotation.y > .02);
  step(30,undefined,'her',.82);
  assert.ok(her.eyes('blinkLeft') > .99);
  ctx.camera.position.x = -1;
  step(46,undefined,'her',.82);
  assert.ok(her.left.rotation.y < -.09 && her.bones.head.rotation.y < -.02);
  ctx.player.anim = 'walk';
  step(65,undefined,'her',.82);
  assert.equal(her.left.rotation.y,0);
  assert.equal(her.bones.head.rotation.y,0);
});

test('Vietnamese ink drives five vowels, including NFD and y; tails and listeners expire', () => {
  const {her,him,step,ink,controller} = stage();
  for (const [index,glyph] of ['ắ','ỉ','ứ','ề','ỡ'].entries()) {
    ink('him','h',glyph,'!');
    step(3);
    assert.ok(him.face(vowels[index]) > .38);
    assert.equal(her.face(vowels[index]),0);
    step(15);
    for (const key of vowels) assert.equal(him.face(key),0);
  }
  ink('her','ý'); ink('him','🙂');
  step(3,'dance');
  assert.ok(her.face('I') > .53 && him.face('I') === 0);
  controller.abort();
  ink('her','Ô'); step(2);
  assert.equal(her.face('O'),0);
  assert.equal(her.face('I'),0);
});

test('no face mesh during the asynchronous rig swap is safe at 30/60/120 Hz', () => {
  for (const rate of [30,60,120]) {
    const {her,ink,step} = stage(rate);
    const original = her.bones.head;
    her.bones.head = new Bone();
    ink('her','ế'); step(2,'hug');
    her.bones.head = original;
    step(rate,'hug');
    assert.ok(her.face('shy') > .25);
    assert.equal(her.face('E'),0);
  }
});
