import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';

registerHooks({resolve(specifier,context,next) {
  if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) specifier += '.ts';
  return next(specifier,context);
}});
const { ride, rideSeconds } = await import('./ride.ts');
const { passenger: seatPassenger } = await import('./passengers.ts');
const { couple } = await import('../sky/couple.ts');
const { joints } = await import('../character/rig.ts');
const { layout, pond } = await import('../village/layout.ts');
const { choreography } = await import('../village/villagerMotion.ts');

function passenger(name,height) {
  const body = new THREE.Group();
  body.name = name;
  const hips = new THREE.Bone(), knee = new THREE.Bone();
  hips.name = 'hips';
  hips.position.y = height;
  knee.name = 'rightLowerLeg';
  hips.add(knee);
  body.add(hips);
  return body;
}

test('leaving either seat preserves walk Euler angles across yaw wraps and wardrobe tilt', () => {
  const scene = new THREE.Scene(), wagon = new THREE.Group(), actors = new THREE.Group();
  scene.add(actors,wagon);
  wagon.rotation.set(.2,2.1,-.07);
  for (const side of [-1,1]) {
    const body = passenger(side < 0 ? 'her' : 'him',.8);
    actors.add(body);
    for (const yaw of [-Math.PI,Math.PI,-3.13,3.13]) {
      const seat = seatPassenger(body,wagon,side);
      for (const [order,tilt] of [['XYZ',0],['YXZ',.12]]) {
        const original = new THREE.Euler(0,yaw,tilt,order);
        body.rotation.copy(original);
        seat.show(1);
        seat.show(2);
        if (tilt) seat.dispose();
        else seat.restore();
        assert.equal(body.parent,actors);
        assert.equal(body.matrixAutoUpdate,true);
        const angles = body.rotation.toArray();
        body.rotation.y = yaw;
        body.rotation.z = 0;
        body.updateMatrixWorld(true);
        assert.ok(body.matrixWorld.elements[5] > .999,body.name+' up: '+body.matrixWorld.elements[5]);
        assert.deepEqual(angles,original.toArray());
      }
    }
  }
});

test('finale returns both passengers to walk without changing the Euler branch', () => {
  const scene = new THREE.Scene(), actors = new THREE.Group();
  actors.name = 'character';
  scene.add(actors);
  for (const role of ['her','him']) {
    const body = new THREE.Group();
    body.name = role;
    body.rotation.y = role === 'her' ? Math.PI : -Math.PI;
    for (const name of joints) body.add(Object.assign(new THREE.Bone(),{name}));
    actors.add(body);
  }
  const film = couple({scene,camera:new THREE.PerspectiveCamera(),world:{groundHeight:() => 0}});
  film.pose(16,false);
  film.restore();
  for (const actor of actors.children) {
    actor.rotation.y = Math.PI;
    actor.rotation.z = 0;
    actor.updateMatrixWorld(true);
    assert.equal(actor.matrixWorld.elements[5],1);
  }
});

for (const [tier,aspect] of [[0,844/390],[1,667/375],[2,1366/768]]) {
  test('tier '+tier+': ride, sockets, camera, waves and restoration', () => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58,aspect,.05,400);
    const home = new THREE.Vector3(-7.05,0,4.54);
    const wagon = new THREE.Group(), her = passenger('her',.79), him = passenger('him',.86);
    const control = {position:new THREE.Vector3(0,0,7),active:true};
    const uniforms = {uTime:{value:0},uReveal:{value:1},uWind:{value:.2}};
    const {palette} = choreography(2);
    const ice = new THREE.InstancedMesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({uniforms:{bones:{value:palette}}}),2);
    ice.name = 'ice/reflections';
    ice.setColorAt(0,new THREE.Color(0,6,0));
    ice.setColorAt(1,new THREE.Color(1,7,0));
    scene.add(wagon,her,him,ice);
    const original = scene.onBeforeRender, after = scene.onAfterRender;
    const journey = ride({scene,camera,quality:{tier},uniforms,player:control},wagon,home,her,him);
    const silk = scene.getObjectByName('Lụa trên mái làng');
    const extraTriangles = silk.geometry.index.count/3;
    assert.ok(silk.material.forceSinglePass && extraTriangles===[240,400,600][tier]);
    const obstacles = layout(tier).filter(site=>site.kind.startsWith('house') || site.kind === 'church');
    const hit = new Set();
    const crown = new THREE.Vector3(0,8.76,0), water = new THREE.Vector3(pond.x,0,pond.y);
    let peakRoll = 0, nearest = Infinity, highest = 0, jump = 0, last = camera.position.clone();
    const point = new THREE.Vector3(), socket = new THREE.Vector3();
    assert.ok(rideSeconds >= 60 && rideSeconds <= 80);
    for (let tick=0;tick<=rideSeconds*30;tick++) {
      const age = tick/30;
      uniforms.uTime.value = age;
      journey.move(age);
      if (age===32) {
        const stride = palette.image.width*4;
        for (const row of [0,1]) assert.ok(palette.image.data[row*stride+(11-row)*16+13]>1.5);
      }
      if (tick && ![17,36,61].includes(age)) jump = Math.max(jump,camera.position.distanceTo(last));
      last.copy(camera.position);
      const roll = Math.abs(THREE.MathUtils.radToDeg(Math.asin(camera.matrixWorld.elements[1])));
      peakRoll = Math.max(peakRoll,roll);
      highest = Math.max(highest,wagon.position.y);
      nearest = Math.min(nearest,wagon.position.distanceTo(crown));
      if (!tick || age === rideSeconds) assert.ok(wagon.position.distanceTo(home)<1e-5);
      if (age===32) assert.ok(wagon.position.distanceTo(water)<4.1);
      if (age===22) assert.ok(wagon.position.distanceTo(point.set(0,14,-34))<9);
      for (const site of obstacles) {
        if (camera.position.y > site.height+site.center.y) continue;
        point.subVectors(camera.position,site.center).applyAxisAngle(THREE.Object3D.DEFAULT_UP,-site.yaw);
        if (Math.abs(point.x)<site.width/2 && Math.abs(point.z)<site.depth/2) hit.add(site.kind+' at '+Math.floor(age));
      }
      scene.onBeforeRender(null,scene,camera);
      for (const actor of [her,him]) {
        const seat = wagon.getObjectByName('seat/'+actor.name);
        seat.getWorldPosition(socket);
        assert.ok(actor.getObjectByName('hips').getWorldPosition(point).distanceTo(socket)<1e-5);
        assert.ok(actor.getObjectByName('rightLowerLeg').rotation.x>1.4);
        point.copy(socket).setY(socket.y+.6).project(camera);
        assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1 && point.z<1,'face framing @ '+age);
      }
      scene.onAfterRender(null,scene,camera);
      assert.ok(her.position.length()===0 && him.position.length()===0);
      assert.ok(him.getObjectByName('rightLowerLeg').rotation.x===0);
    }
    console.log({tier,extraTriangles,peakRoll,jump,highest,nearest,hit});
    assert.ok(peakRoll<=10 && jump<1 && highest>39 && nearest<7 && nearest>4);
    assert.equal(hit.size,0);
    journey.dispose();
    assert.deepEqual(control.position.toArray(),[0,0,7]);
    assert.equal(scene.onBeforeRender,original);
    assert.equal(scene.onAfterRender,after);
    assert.equal(camera.fov,58);
    assert.ok(camera.position.length()===0 && wagon.children.length===0);
    assert.equal(scene.getObjectByName('Lụa trên mái làng'),undefined);
  });
}
