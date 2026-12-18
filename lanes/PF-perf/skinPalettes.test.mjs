import assert from 'node:assert/strict';
import test from 'node:test';
import { Bone, Group, Matrix4, Mesh, Object3D, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { PoseGroup, shareSkinPalettes } from '../../src/render/skinPalettes.ts';

test('PF14: control-only trees update transforms out of the render list until a wearable is added', () => {
  for (const name of ['hips','VRMHumanoidRig']) {
    const actor = new PoseGroup(), rig = new Group(), root = new Object3D();
    actor.add(rig);
    rig.add(root);
    root.name = name;
    const joints = Array.from({length:10}, () => new Object3D());
    root.add(...joints);
    shareSkinPalettes(rig,actor);
    root.position.x = 1.2;
    actor.updateMatrixWorld();
    assert.equal(joints[0].matrixWorld.elements[12],1.2);
    assert.equal(root.visible,false);
    joints[0].add(new Mesh());
    assert.equal(root.visible,true);
    shareSkinPalettes(rig,actor);
    assert.equal(root.visible,true);
  }
});

test('PF12: joint-only branches still animate and rejoin projection if an accessory is attached', () => {
  const actor = new PoseGroup(), rig = new Group(), mesh = new SkinnedMesh();
  const bones = Array.from({length:12}, () => new Bone());
  for (let index=1;index<bones.length;index++) bones[index-1].add(bones[index]);
  actor.add(rig);
  rig.add(bones[0],mesh);
  mesh.bind(new Skeleton(bones),new Matrix4());
  shareSkinPalettes(rig,actor);
  bones[3].position.y = 2;
  actor.updateMatrixWorld(true);
  mesh.skeleton.update();
  assert.equal(mesh.skeleton.boneMatrices[11*16+13],2);
  assert.equal(bones[0].visible,false);
  const accessory = new Mesh();
  bones[9].add(accessory);
  const projected = [];
  rig.traverseVisible(node => projected.push(node));
  assert.ok(projected.includes(accessory));
  shareSkinPalettes(rig,new PoseGroup());
  assert.equal(bones[0].visible,true);
});

test('PF10: a held companion reuses matrices but updates after culling, motion or a parent change', () => {
  const scene = new Group(), actor = new PoseGroup(), hip = new Bone(), mesh = new SkinnedMesh();
  scene.add(actor);
  const rig = new Group(), shadow = new Group();
  actor.add(rig,shadow);
  rig.add(hip,mesh);
  mesh.bind(new Skeleton([hip]),new Matrix4());
  shareSkinPalettes(rig,actor);
  const skin = mesh.skeleton;
  skin.computeBoneTexture();
  scene.updateMatrixWorld();
  skin.update();
  const first = skin.boneTexture.version;
  actor.held = true;
  actor.position.x = 2;
  actor.rotation.y = .7;
  scene.updateMatrixWorld();
  skin.update();
  assert.equal(skin.boneTexture.version,first);
  assert.equal(shadow.matrixWorld.elements[12],2);
  const point = new Vector3(.5,1,-.3);
  const expected = point.clone().applyMatrix4(actor.matrixWorld);
  point.applyMatrix4(new Matrix4().fromArray(skin.boneMatrices)).applyMatrix4(mesh.bindMatrixInverse).applyMatrix4(mesh.matrixWorld);
  assert.ok(point.distanceTo(expected) < 1e-6);
  actor.position.x = actor.rotation.y = 0;
  scene.position.z = 5;
  scene.updateMatrixWorld();
  skin.update();
  assert.equal(skin.boneMatrices[14],5);
  actor.held = false;
  hip.position.x = 1.25;
  scene.updateMatrixWorld();
  actor.held = true;
  scene.updateMatrixWorld();
  skin.update();
  assert.equal(skin.boneMatrices[12],1.25);
  assert.equal(skin.boneTexture.version,first+2);
  skin.dispose();
});

test('PF10: only identical skin transforms inside the same rig share one GPU palette', () => {
  const root = new Group();
  const hip = new Bone(), knee = new Bone();
  hip.add(knee);
  root.add(hip);
  const part = (bones, shift = 0) => {
    const mesh = new SkinnedMesh();
    const inverses = bones.map(() => new Matrix4().makeTranslation(0,shift,0));
    mesh.bind(new Skeleton(bones,inverses), new Matrix4());
    root.add(mesh);
    return mesh;
  };
  const jacket = part([hip,knee]);
  const scarf = part([hip,knee]);
  const reversed = part([knee,hip]);
  const independent = part([hip,new Bone()]);
  const shifted = part([hip,knee],.01);
  const uploaded = part([hip,knee]);
  uploaded.skeleton.computeBoneTexture();
  knee.rotation.x = .52;
  hip.position.x = 1.2;
  root.updateMatrixWorld(true);
  scarf.skeleton.update();
  const expected = scarf.skeleton.boneMatrices.slice();
  shareSkinPalettes(root);
  shareSkinPalettes(root);
  assert.equal(jacket.skeleton,scarf.skeleton);
  jacket.skeleton.update();
  assert.deepEqual(scarf.skeleton.boneMatrices,expected);
  assert.equal(new Set([jacket,reversed,independent,shifted,uploaded].map(mesh => mesh.skeleton)).size,5);
  uploaded.skeleton.dispose();
});
