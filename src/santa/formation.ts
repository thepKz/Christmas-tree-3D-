import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

export function performer(root: THREE.Object3D, clips: THREE.AnimationClip[], phase = 0) {
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
  const skin = root.getObjectByProperty('isSkinnedMesh',true) as THREE.SkinnedMesh;
  let current = actions.get('Idle')!.play();
  current.time = phase;
  return {
    root, skin,
    play(name: string, delta: number) {
      const next = actions.get(name)!;
      if (next !== current) {
        current.fadeOut(.19);
        current = next.reset().fadeIn(.19).play();
        if (name === 'Fly' || name === 'Trot') current.time = phase % current.getClip().duration;
      }
      mixer.update(delta);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      skin.skeleton.dispose();
    },
  };
}

export function reindeer(asset: GLTF, stalls: THREE.Vector3[]) {
  const team = stalls.map((_, index) => performer(index ? clone(asset.scene) : asset.scene,asset.animations,.69*index));
  const { geometry, skeleton } = team[0].skin;
  const width = skeleton.bones.length * 4;
  const palette = new Float32Array(width * 4 * team.length);
  const poses = new THREE.DataTexture(palette,width,team.length,THREE.RGBAFormat,THREE.FloatType);
  const herd = new THREE.InstancedMesh(geometry,team[0].skin.material,team.length);
  herd.name = 'Bốn tuần lộc';
  herd.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1,3.7),3.3);
  const matrix = new THREE.Matrix4();
  const drawbars = traces(stalls);
  const draw = (delta: number, now: number, departure: number) => {
    const airborne = THREE.MathUtils.smoothstep(departure,.88,1.9);
    team.forEach((actor,index) => {
      const local = (now + 4.6*index) % 21;
      const resting = local < 4 ? 'Graze' : local > 14 && local < 16 ? 'Head_Shake' : 'Idle';
      actor.play(departure < .6 ? resting : departure < 1.82 ? 'Trot' : 'Fly',delta);
      actor.root.updateMatrixWorld(true);
      actor.skin.skeleton.update();
      palette.set(actor.skin.skeleton.boneMatrices!, index*width*4);
      const position = stalls[index];
      const rise = index % 2 ? .41 : .03;
      const height = position.y*(1-airborne) + airborne*(rise+.075*Math.sin(now*5+index));
      const depth = position.z + (index % 2 ? .22 : -.22)*airborne;
      matrix.makeTranslation(position.x,height,depth);
      herd.setMatrixAt(index,matrix);
      drawbars.attach(index,height,depth);
    });
    poses.needsUpdate = true;
    herd.instanceMatrix.needsUpdate = true;
  };
  return { herd, poses, draw, reins:drawbars.reins,
    dispose() {
      team.forEach(actor => actor.dispose());
      poses.dispose();
      herd.dispose();
    },
  };
}

function traces(stalls: THREE.Vector3[]) {
  const steps = 12;
  const vertices = new THREE.BufferAttribute(new Float32Array(stalls.length*steps*6),3);
  const anchors = stalls.map(position => position.clone());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',vertices);
  const reins = new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({ color:'#deb072' }));
  const from = new THREE.Vector3(), point = new THREE.Vector3();
  function attach(index: number, height: number, depth: number) {
    const sign = Math.sign(stalls[index].x);
    const anchor = anchors[index].set(stalls[index].x+sign*.22,height+.86,depth+.14);
    if (index < 2) from.set(sign*.54,.97,1.19);
    else from.copy(anchors[index-2]);
    for (let vertex=0; vertex<steps*2; vertex++) {
      const fraction = Math.ceil(vertex*.5)/steps;
      point.lerpVectors(from,anchor,fraction);
      point.y -= .14*Math.sin(Math.PI*fraction);
      vertices.setXYZ(index*steps*2+vertex,point.x,point.y,point.z);
    }
    if (index === stalls.length-1) vertices.needsUpdate = true;
  }
  return { reins, attach };
}
