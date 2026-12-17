import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { BoxGeometry, Group, Mesh, Scene, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { locomotion } from '../character/physics.ts';
import { layout, register } from '../village/layout.ts';

registerHooks({ resolve(specifier,context,resolve) {
  if (specifier.startsWith('.') && !specifier.split('/').at(-1).includes('.') && context.parentURL?.includes('/src/')) {
    return resolve(specifier+'.ts',context);
  }
  return resolve(specifier,context);
} });
const { flight, banking } = await import('./flight.ts');

function fixture(tier = 1) {
  const world = new World(), group = new Group(), scene = new Scene(), bus = new EventTarget();
  const uniforms = {uTime:{value:0},uWind:{value:0}};
  const position = new Vector3();
  const motor = locomotion(world,position);
  const wings = flight({world,scene,bus,uniforms,quality:{tier}},group);
  const player = {position,velocity:motor.velocity,character:'her',active:true,yaw:0,anim:'idle'};
  const step = (dt,jump,hold,east=0,north=0)=>{
    const state = motor.advance(dt,east,north,jump);
    player.anim = state.grounded ? 'land' : 'air';
    uniforms.uTime.value += dt;
    wings.update(player,true,false,dt,hold);
    return state;
  };
  motor.spawn();
  return {step,world,group,player,motor,wings,scene};
}

for (const hz of [20,60,120]) test('held lift drains once, flares and refills on contact at '+hz+' Hz',()=>{
  const {step,wings,player} = fixture();
  let apex = 0, minimum = 1, landed = false;
  for (let frame=0;frame<hz*24;frame++) {
    const velocity = player.velocity.y;
    const {grounded} = step(1/hz,frame===0,true);
    apex = Math.max(apex,player.position.y);
    if (grounded) {
      assert(velocity-17.8/hz>-.59);
      assert.equal(wings.energy,1);
      landed = true;
      break;
    }
    assert(wings.energy<=minimum);
    minimum = wings.energy;
  }
  console.log(hz,'Hz apex',apex,'min',minimum);
  assert(landed && minimum===0 && apex>18 && apex<=22);
  wings.dispose();
});

test('dome damps ascent at the rim without breaking the 70 m limit',()=>{
  const {step,player,motor,wings} = fixture();
  motor.spawn(55,0);
  let farthest = 0;
  for (let frame=0;frame<620;frame++) {
    step(1/60,frame===0,true,4.35);
    const distance = player.position.length();
    assert(Number.isFinite(distance));
    assert(Math.hypot(player.position.x/70,player.position.z/70,player.position.y/22)<=1+1e-8);
    farthest = Math.max(farthest,Math.hypot(player.position.x,player.position.z));
  }
  assert(farthest>60 && farthest<=70);
  wings.dispose();
});

test('shortest bank across network yaw wrap; reduced motion disables roll and beat',()=>{
  const bank = banking(), velocity = new Vector3(0,4,0);
  bank(.02,{yaw:Math.PI-.01,velocity},false);
  const state = bank(.02,{yaw:-Math.PI+.01,velocity},false);
  assert(state.roll<0 && state.roll>-.05);
  assert(bank(.1,{yaw:-1.8,velocity},false).roll<-.2);
  assert.deepEqual(bank(.1,{yaw:1.6,velocity},true),{roll:0,beat:0});
});

test('landing refines a church box, supports walking and restores original heights',()=>{
  const {world,scene,player,wings,step} = fixture();
  register(world,layout(1),[],new Map([['church',true]]));
  const building = new Mesh(new BoxGeometry(8,11,10).translate(0,5.5,0));
  building.name = 'church/glb';
  scene.add(building);
  const box = world.colliders.find(item=>item.tag==='church');
  const original = box.top;
  player.anim = 'air';
  player.position.set(0,19,-38);
  wings.update(player,true,false);
  for (let frame=0;frame<420;frame++) step(1/60,false,false);
  assert.equal(player.position.y,11);
  for (let frame=0;frame<30;frame++) step(1/60,false,false,1);
  assert(player.position.x>.3);
  assert.equal(player.position.y,11);
  wings.dispose();
  assert.equal(box.top,original);
});

test('one bounded trail draw per flyer with clean reset and disposal',()=>{
  for (const tier of [0,1,2]) {
    const {wings,group,player} = fixture(tier);
    const mesh = group.children[0];
    for (const kind of ['ice','gold','silk']) {
      wings.draw(player,kind,false);
      assert(mesh.visible);
      assert.equal(mesh.geometry.index.count/3,[32,56,88][tier]);
      assert.equal(mesh.material.uniforms.silk.value,Number(kind==='silk'));
      assert.equal(mesh.material.uniforms.gold.value,Number(kind==='gold'));
      wings.draw(player,kind,true);
      assert.equal(mesh.visible,false);
    }
    wings.dispose();
    assert.equal(group.children.length,0);
  }
});
