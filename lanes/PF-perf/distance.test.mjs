import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { distantSquare } from '../../src/render/distance.ts';
import { PoseGroup } from '../../src/render/skinPalettes.ts';

function fixture(tier = 0) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(59.5,16/9,.1,100);
  const canvas = new EventTarget(), bus = new EventTarget();
  canvas.height = 375;
  const fir = new THREE.Group(), needles = new THREE.Mesh(), trunk = new THREE.Mesh();
  needles.name = 'Snow-laden tips';
  fir.add(needles,trunk);
  const santa = new THREE.Group(), sled = new THREE.Group(), deer = new THREE.Mesh();
  santa.name = 'santa';
  sled.name = 'Xe trượt tuyết';
  sled.add(deer);
  sled.userData.parked = true;
  santa.add(sled);
  scene.add(fir,santa);
  camera.position.set(0,1.5,14);
  const targets = [], programs = [], initial = {};
  let current = initial;
  const renderer = {
    compile(object,eye,world) {
      assert.equal(world,scene);
      assert.equal(eye,camera);
      assert.notEqual(current,initial);
      programs.push(object.material);
    },
    setRenderTarget(target) {current = target;}, getRenderTarget() {return current;}, clear() {},
    render(world,eye) {
      assert(!world.matrixWorldAutoUpdate);
      assert(eye.layers.test(trunk.layers) !== eye.layers.test(deer.layers));
      targets.push(current);
    },
  };
  const ctx = {scene,camera,renderer,canvas,bus,quality:{tier},player:{active:true},uniforms:{uReveal:{value:1},uTime:{value:4}}};
  const draw = distantSquare(ctx);
  const shown = () => {
    const masks = [trunk.layers.mask,deer.layers.mask];
    const active = [];
    draw(() => {scene.traverseVisible(node => {if (node.layers.test(camera.layers)) active.push(node);});});
    assert.equal(current,initial);
    assert(scene.matrixWorldAutoUpdate);
    assert.deepEqual([trunk.layers.mask,deer.layers.mask],masks);
    return active;
  };
  return {ctx,draw,shown,targets,programs,trunk,deer,fir,santa,sled};
}

test('PF15: tier 1 always uses live geometry and restores ink and scenery after a tight turn', () => {
  const {ctx,draw,shown,targets,programs,trunk,deer} = fixture(1);
  const cast = new THREE.Group(), actor = new PoseGroup();
  cast.name = 'character';
  cast.add(actor);
  const ink = Object.assign(new THREE.MeshBasicMaterial(),{isOutline:true});
  actor.skins.push(new THREE.SkinnedMesh(undefined,[ink]));
  const flecks = new THREE.Points();
  flecks.name = 'Diamond dust';
  ctx.scene.add(cast,flecks);
  ctx.camera.position.z = 21;
  ctx.camera.fov = 43;
  ctx.camera.updateProjectionMatrix();
  ctx.player.anim = 'walk';
  for (let frame=0;frame<10;frame++) {
    const active = shown();
    assert(active.includes(trunk) && active.includes(deer) && !active.includes(flecks));
    draw(() => assert.equal(ink.visible,false));
    assert(ink.visible && flecks.layers.isEnabled(0));
  }
  actor.position.z = 20;
  draw(() => assert(ink.visible));
  actor.position.z = 0;
  ctx.player.anim = 'idle';
  draw(() => assert(ink.visible && flecks.layers.isEnabled(0)));
  ctx.camera.fov = 59.5;
  ctx.player.active = false;
  draw(() => assert(ink.visible && flecks.layers.isEnabled(0)));
  assert(!ctx.scene.getObjectByName('Snow globe'));
  assert.equal(targets.length+programs.length,0);
});

test('PF15: resume distant relief on the first stride, before the follow camera moves', () => {
  const {ctx,shown,trunk} = fixture();
  ctx.camera.position.z = 11;
  for (let pass=0;pass<8;pass++) shown();
  ctx.uniforms.uTime.value += 1;
  assert(shown().includes(trunk));
  ctx.player.anim = 'walk';
  assert(!shown().includes(trunk));
  ctx.camera.position.z = 6;
  assert(shown().includes(trunk));
});

test('PF14: trim only distant ink during movement, restore on errors, stop, approach and portrait', () => {
  const {ctx,draw} = fixture();
  const cast = new THREE.Group(), actor = new PoseGroup();
  cast.name = 'character';
  cast.add(actor);
  ctx.scene.add(cast);
  const color = new THREE.MeshBasicMaterial();
  const outline = Object.assign(color.clone(),{isOutline:true});
  const disabled = Object.assign(color.clone(),{isOutline:true,visible:false});
  const mesh = new THREE.SkinnedMesh(undefined,[color,outline,disabled]);
  actor.skins.push(mesh);
  const check = visible => {
    assert.equal(color.visible,true);
    assert.equal(outline.visible,visible);
    assert.equal(disabled.visible,false);
  };
  assert.throws(() => draw(() => { check(false); throw Error('draw interrupted'); }),/draw interrupted/);
  check(true);
  ctx.uniforms.uTime.value += .5;
  draw(() => check(true));
  ctx.camera.position.z = 2;
  draw(() => check(true));
  ctx.camera.position.z = 10;
  draw(() => check(false));
  ctx.camera.fov = 43;
  draw(() => check(true));
  check(true);
});

test('PF12: reliefs precompile once per atlas with identical source, keeping their own scale and depth', () => {
  const {ctx,shown,programs} = fixture();
  for (let pass=0;pass<12;pass++) shown();
  assert.equal(programs.length,2);
  const [tree,sled] = programs;
  assert.equal(tree.vertexShader,sled.vertexShader);
  assert.equal(tree.fragmentShader,sled.fragmentShader);
  assert.notEqual(tree.uniforms.distances.value,sled.uniforms.distances.value);
  assert.deepEqual(tree.uniforms.extent.value.toArray(),[7,10,7]);
  assert.deepEqual(sled.uniforms.extent.value.toArray(),[9,3,9]);
  ctx.canvas.dispatchEvent(new Event('webglcontextrestored'));
  shown();
  assert.equal(programs.length,3);
});

test('PF11: one capture per frame, original meshes on approach, touch, zoom, takeoff and return to story', () => {
  const {ctx,draw,shown,targets,trunk,deer,sled} = fixture();
  for (let pass=0;pass<8;pass++) {
    const active = shown();
    assert.equal(active.includes(trunk),pass<4);
    assert(active.includes(deer));
    assert.equal(targets.length,pass+1);
  }
  assert.equal(shown().filter(node=>node.isPoints).length,2);
  assert.throws(()=>draw(()=>{throw Error('frame failed');}),/frame failed/);
  assert(trunk.layers.isEnabled(0) && deer.layers.isEnabled(0));
  ctx.bus.dispatchEvent(new Event('tree:touch'));
  assert(shown().includes(trunk));
  ctx.uniforms.uTime.value += 4;
  assert(!shown().includes(trunk));
  sled.userData.parked = false;
  assert(shown().includes(deer));
  ctx.camera.position.z = 10;
  assert(!shown().includes(trunk));
  ctx.uniforms.uTime.value += .5;
  assert(shown().includes(trunk));
  ctx.camera.position.z = 10.2;
  ctx.camera.fov = 43;
  ctx.camera.updateProjectionMatrix();
  assert(shown().includes(trunk));
  ctx.camera.position.z = 6;
  assert(shown().includes(trunk));
  ctx.camera.position.z = 17;
  ctx.player.active = false;
  assert(shown().includes(trunk));
  assert.equal(targets.length,8);
});

test('PF11: thin out subpixel samples, restore detail on zoom or a pause and preserve disabled layers', () => {
  const {ctx,shown,targets,deer,trunk} = fixture();
  for (let pass=0;pass<8;pass++) shown();
  const near = shown().filter(node=>node.isPoints).map(node=>node.geometry.drawRange.count);
  ctx.camera.position.z = 30;
  const far = shown().filter(node=>node.isPoints).map(node=>node.geometry.drawRange.count);
  assert.deepEqual(far,near.map(count=>count/4));
  ctx.camera.position.z = 16;
  ctx.camera.fov = 43;
  ctx.camera.updateProjectionMatrix();
  assert(shown().includes(trunk) && shown().includes(deer));
  ctx.camera.fov = 59.5;
  ctx.camera.updateProjectionMatrix();
  ctx.camera.position.z = 13;
  assert(!shown().includes(deer));
  ctx.uniforms.uTime.value += .5;
  assert(shown().includes(deer));
  ctx.camera.position.z = 25;
  deer.layers.set(4);
  shown();
  assert.equal(deer.layers.mask,1 << 4);
  assert.equal(targets.length,8);
});

test('PF11: only the hardware joins the distant tree, prints and market frames stay live', () => {
  const {ctx,shown,trunk} = fixture();
  const rim = new THREE.Mesh(), photo = new THREE.Mesh(), stand = new THREE.Mesh();
  rim.name = 'tree/photo-hardware';
  photo.name = 'memory-print';
  stand.name = 'market-keepsakes';
  ctx.scene.add(rim,photo,stand);
  for (let pass=0;pass<4;pass++) shown();
  const far = shown();
  assert(!far.includes(rim) && !far.includes(trunk));
  assert(far.includes(photo) && far.includes(stand));
  ctx.camera.position.z = 7;
  assert(shown().includes(rim));
  ctx.camera.position.z = 24;
  ctx.camera.position.y = 6;
  assert(shown().includes(rim));
});

test('PF11: hidden rooms do not fill cache, context restoration and removal release both proxies', () => {
  const {ctx,shown,targets,fir,santa,trunk} = fixture();
  fir.visible = false;
  shown();
  assert.equal(targets.length,0);
  fir.visible = true;
  for (let pass=0;pass<8;pass++) shown();
  ctx.canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert(shown().includes(trunk));
  assert.equal(targets.length,9);
  let released = 0;
  for (const target of new Set(targets)) target.addEventListener('dispose',()=>released++);
  ctx.scene.remove(fir,santa);
  assert.equal(released,2);
  assert.equal(ctx.scene.children.length,0);
});
