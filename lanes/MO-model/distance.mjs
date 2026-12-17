import { BufferGeometry, BufferAttribute, Skeleton, Quaternion, Vector3, MathUtils } from 'three';

export function fingerprint(positions,indices,joints) {
  let hash = 2166136261;
  for (const stream of [new Uint32Array(positions.buffer,positions.byteOffset,positions.length),indices,joints.join('/')]) {
    for (let index=0; index<stream.length; index++) {
      hash = Math.imul(hash ^ (typeof stream==='string' ? stream.charCodeAt(index) : stream[index]),16777619);
    }
  }
  return hash >>> 0;
}

export async function loadFitting(who, signal) {
  const url = who==='her' ? new URL('./geometry/her.bin',import.meta.url) : new URL('./geometry/him.bin',import.meta.url);
  const response = await fetch(url,{signal});
  if (!response.ok) throw Error('No model fitting');
  return fitting(await response.arrayBuffer());
}

export function fitting(bytes) {
  const view = new DataView(bytes);
  const length = view.getUint32(0,true);
  const manifest = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length)));
  const start = 4+((length+3)&~3);
  return (key, mesh) => {
    const data = manifest[key];
    const geometry = mesh.geometry;
    const {position,skinIndex,skinWeight} = geometry.attributes;
    const names = mesh.skeleton.bones.map(bone=>bone.name);
    if (!data || data.hash!==fingerprint(position.array,geometry.index.array,names)) {
      throw Error(`Stale model fitting: ${key}; run npm run models:refit`);
    }
    return {
      edit() {
        if (skinWeight.normalized && skinWeight.array instanceof Uint8Array) {
          for (let index=0;index<skinWeight.count;index++) {
            const offset = index*4, weights = skinWeight.array;
            const sum = weights[offset]+weights[offset+1]+weights[offset+2]+weights[offset+3];
            if (sum===256) weights[offset]--;
          }
          skinWeight.needsUpdate = true;
        }
        if (!data.edits) return;
        const [offset,size] = data.edits;
        for (let row=start+offset; row<start+offset+size; row+=12) {
          const vertex = view.getUint16(row,true), weight = view.getFloat32(row+4,true);
          position.setZ(vertex,view.getFloat32(row+8,true));
          skinIndex.setXYZW(vertex,view.getUint8(row+2),view.getUint8(row+3),0,0);
          skinWeight.setXYZW(vertex,weight,1-weight,0,0);
        }
        position.needsUpdate = skinWeight.needsUpdate = skinIndex.needsUpdate = true;
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      },
      indices: data.far && new Uint16Array(bytes,start+data.far[0],data.far[1]/2),
    };
  };
}

function farGeometry(source, indices) {
  const far = new BufferGeometry();
  far.attributes = source.attributes;
  far.morphAttributes = source.morphAttributes;
  far.morphTargetsRelative = source.morphTargetsRelative;
  far.setIndex(new BufferAttribute(indices,1));
  return far;
}

export function sleeveClearance() {
  const direction = new Vector3(), axis = new Vector3(0,0,1), offset = new Quaternion();
  return (pose, side, style, output) => {
    if (style!=='lantern' && style!=='snow' && style!=='star') return output.copy(pose);
    const sign = side==='left' ? 1 : -1;
    direction.set(sign*.5,-.8660254,0).applyQuaternion(pose);
    const amount = MathUtils.smoothstep(-direction.y,.6,.83);
    offset.setFromAxisAngle(axis,MathUtils.degToRad(sign*7*amount));
    return output.multiplyQuaternions(offset,pose);
  };
}

export function distanceRig({who, tier, fitting, medium, close=[]}) {
  const primary = medium[0].skeleton;
  const slots = [...medium,...close].map(mesh=>({mesh, patch:fitting(`${medium.includes(mesh)?'lod1':'lod0'}:${mesh.name}`,mesh)}));
  const excluded = who==='her' ? /(Index|Middle|Ring|Little)/ : /(Middle|Ring|Little)Distal$|Shoulder$|Toes$/;
  const bones = primary.bones.filter(bone=>!excluded.test(bone.name));
  const order = new Map(bones.map((bone,index)=>[bone.name,index]));
  if (bones.length>60) throw Error('Skin budget');
  const skeleton = new Skeleton(bones,bones.map(bone=>primary.boneInverses[primary.bones.indexOf(bone)].clone()));
  for (const {mesh,patch} of slots) {
    patch.edit();
    const remap = mesh.skeleton.bones.map(bone=>order.get(bone.name));
    const {skinIndex,skinWeight} = mesh.geometry.attributes;
    for (let vertex=0;vertex<skinIndex.count;vertex++) {
      for (let channel=0;channel<4;channel++) {
        const joint = remap[skinIndex.getComponent(vertex,channel)];
        if (joint==null && skinWeight.getComponent(vertex,channel)>0) throw Error('Missing deform joint');
        skinIndex.setComponent(vertex,channel,joint??0);
      }
    }
    skinIndex.needsUpdate = true;
    mesh.bind(skeleton,mesh.bindMatrix);
  }
  const levels = medium.map((mesh,index)=>{
    const high = close.find(other=>other.name===mesh.name);
    const shapes = [high?.geometry, mesh.geometry, farGeometry(mesh.geometry,slots[index].patch.indices)];
    const peers = [mesh,...mesh.children.filter(child=>child.isSkinnedMesh && child.geometry===mesh.geometry)];
    for (const peer of peers.slice(1)) peer.bind(skeleton,mesh.bindMatrix);
    return {peers,shapes};
  });
  const detailed = tier===2 && levels.every(level=>level.shapes[0]);
  let active = 1;
  return {
    update(distance, dressing=false) {
      const next = dressing ? 1 : detailed && distance<(active===0?3.3:2.9) ? 0 :
        distance>(tier===0?6:9)-(active===2?1:0) ? 2 : 1;
      if (next!==active) {
        for (const {peers,shapes} of levels) for (const peer of peers) {
          if (peer.geometry===shapes[active]) peer.geometry = shapes[next];
        }
        active = next;
      }
      return active;
    },
    dispose() {
      for (const {peers,shapes} of levels) {
        for (const peer of peers) if (shapes.includes(peer.geometry)) peer.geometry = shapes[1];
        shapes[2].dispose();
      }
    },
  };
}
