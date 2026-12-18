import * as THREE from 'three';
import { vrmRigs } from '../character/vrm/rigs.ts';
import { PoseGroup } from '../render/skinPalettes.ts';
import { cast, choreography, place } from '../village/villagerMotion';

function sit(body: THREE.Object3D, side: number) {
  const tracks: THREE.KeyframeTrack[] = [];
  function bend(name: string, pitch: number, yaw = 0, roll = 0, glance = 0) {
    const joint = body.getObjectByName(name);
    if (!joint) return;
    const keys = [0,0,1,1,0,0].flatMap(weight => new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitch+.035*weight, yaw+glance*weight, roll+.055*weight*side)).toArray());
    tracks.push(new THREE.QuaternionKeyframeTrack(joint.uuid+'.quaternion',[0,2,3.7,5.8,7.3,10],keys));
  }
  bend('head',-.145,-side*.07,0,-side*.48);
  bend('spine',.05,-side*.04);
  bend('front',-1.16);
  for (const limb of ['left','right']) {
    const sign = limb === 'left' ? 1 : -1;
    bend(limb+'UpperLeg',-1.55,sign*.055);
    bend(limb+'LowerLeg',1.46);
    bend(limb+'Foot',.19);
    const arm = body.getObjectByName(limb+'LowerArm');
    if (!arm) continue;
    const rest = Math.atan2(Math.abs(arm.position.x),Math.abs(arm.position.y));
    const extended = rest > Math.PI/4;
    bend(limb+'UpperArm',-.31,0,sign*((sign===side ? .17 : .035)-rest));
    bend(limb+'LowerArm',extended ? 0 : -1.02,extended ? -sign*1.02 : 0,-sign*.26);
  }
  const mixer = new THREE.AnimationMixer(body);
  const action = mixer.clipAction(new THREE.AnimationClip('Sit',10,tracks));
  const hair = new Map<THREE.IUniform<number>,number>();
  body.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.ShaderMaterial)) return;
    const parting = mesh.material.uniforms.parting;
    if (parting) hair.set(parting,parting.value);
  });
  return { action, mixer, hair, hips:body.getObjectByName('hips') };
}

export function passenger(body: THREE.Object3D, wagon: THREE.Group, side: number) {
  const socket = new THREE.Object3D();
  socket.name = 'seat/'+body.name;
  socket.position.set(side*.273,.731,.105);
  socket.rotation.y = -side*.068;
  wagon.add(socket);
  const shadow = body.children.find(mesh => mesh instanceof THREE.Mesh && mesh.geometry instanceof THREE.PlaneGeometry);
  const offset = new THREE.Vector3(), walk = new THREE.Vector3(), walkRotation = new THREE.Euler();
  let rig: THREE.Object3D | undefined, pose: ReturnType<typeof sit> | undefined;
  let visible = false, grounded = false, seated = false, held = false;
  function syncPose() {
    if (rig?.parent === body) vrmRigs.get(rig)?.update(0);
    body.updateMatrixWorld(true);
  }
  function restore() {
    if (!seated) return;
    seated = false;
    pose?.action.stop();
    pose?.hair.forEach((value,parting) => { parting.value = value; });
    body.position.copy(walk);
    body.rotation.copy(walkRotation);
    body.visible = visible;
    if (shadow) shadow.visible = grounded;
    syncPose();
    if (body instanceof PoseGroup) body.held = held;
  }
  return {
    show(time: number) {
      restore();
      if (!pose || rig !== body.children.at(-1)) {
        rig = body.children.at(-1);
        pose = sit(body,side);
      }
      seated = true;
      if (body instanceof PoseGroup) {
        held = body.held;
        body.held = false;
      }
      visible = body.visible;
      body.visible = true;
      if (shadow) { grounded = shadow.visible; shadow.visible = false; }
      walk.copy(body.position);
      walkRotation.copy(body.rotation);
      pose.action.play();
      pose.hair.forEach((_,parting) => {
        pose!.hair.set(parting,parting.value);
        parting.value = 1;
      });
      pose.mixer.setTime(time + (side > 0 ? .46 : 0));
      if (pose.hips) body.worldToLocal(pose.hips.getWorldPosition(offset));
      else offset.set(0,.84,0);
      socket.getWorldQuaternion(body.quaternion);
      socket.getWorldPosition(body.position).sub(offset.multiply(body.scale).applyQuaternion(body.quaternion));
      syncPose();
    },
    restore,
    dispose() { restore(); socket.removeFromParent(); },
  };
}

export function skaters(scene: THREE.Scene) {
  const mirror = scene.getObjectByName('ice/reflections');
  if (!(mirror instanceof THREE.InstancedMesh && mirror.material instanceof THREE.ShaderMaterial)) return;
  const bones = mirror.material.uniforms.bones?.value;
  if (!(bones instanceof THREE.DataTexture)) return;
  const dancers = cast([]).filter(actor => actor.part === 'skater');
  const { pose, palette } = choreography(1);
  const stride = palette.image.width*4;
  const source = palette.image.data, buffer = bones.image.data;
  if (!source || !buffer || bones.image.width !== palette.image.width) { palette.dispose(); return; }
  return {
    wave(now: number, strength: number) {
      const tags = mirror.instanceColor;
      if (!tags || !strength) return;
      for (let index = 0; index < mirror.count; index++) {
        const row = tags.getX(index);
        const actor = dancers.find(skater => skater.costume === tags.getY(index));
        if (!actor || row < 0 || row >= bones.image.height) continue;
        place(actor,now);
        actor.wave = strength;
        actor.look = -.48*strength;
        pose(actor,0,now,actor);
        buffer.set(source,row*stride);
        bones.needsUpdate = true;
      }
    },
    dispose() { palette.dispose(); },
  };
}
