import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { AnimationMixer, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const root = process.argv[3] ?? 'public/characters';
const shared = process.argv[2] ?? (existsSync(`${root}/her/skeleton.json`) ? root : `../S-char-body/${root}`);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const keys = ['blinkLeft','blinkRight','smile','A','I','U','E','O','surprised','shy','angry','sad','wink','laugh','pout'];
const point = new Vector3();
const decode = input => execFileSync('python', ['-c', [
  'import io, sys',
  'from PIL import Image',
  'image = Image.open(io.BytesIO(sys.stdin.buffer.read()))',
  'assert image.format == "WEBP" and image.size in [(1024,1024),(2048,2048)]',
  'sys.stdout.buffer.write(image.convert("RGBA").tobytes())',
].join('\n')], { input, maxBuffer: 17_000_000 });
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => {
  const data = decode(Buffer.from(await blob.arrayBuffer()));
  const size = Math.sqrt(data.length/4);
  return {width:size, height:size, data};
};

async function read(path) {
  const bytes = readFileSync(path);
  const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  gltf.scene.updateMatrixWorld(true);
  const meshes = [];
  gltf.scene.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
  const document = gltf.parser.json;
  const triangles = meshes.reduce((total, mesh) => total + mesh.geometry.index.count/3, 0);
  const texture = document.images.reduce((total, image) => total + document.bufferViews[image.bufferView].byteLength, 0);
  return { ...gltf, meshes, triangles, texture, bytes: bytes.length };
}

function verifyInk(geometry) {
  const {color, _outline: ink, normal, position} = geometry.attributes;
  assert.equal(ink.count, position.count);
  assert.equal(color.count, position.count);
  let widthMax = 0, transferred = 0;
  for (let slot=0; slot<ink.count; slot++) {
    const stored = new Vector3().fromBufferAttribute(ink, slot);
    const width = color.getZ(slot);
    const east = 2*color.getX(slot)-1, up = 2*color.getY(slot)-1;
    const front = 1-Math.abs(east)-Math.abs(up);
    const direction = front >= 0 ? new Vector3(east,up,front) :
      new Vector3(Math.sign(east)*(1-Math.abs(up)),Math.sign(up)*(1-Math.abs(east)),front);
    assert(direction.normalize().multiplyScalar(width).distanceTo(stored) < .001, `ink ${slot}`);
    const lighting = new Vector3().fromBufferAttribute(normal, slot);
    assert(Math.abs(lighting.length()-1) < .001);
    if (width > .5 && stored.normalize().distanceTo(lighting) > .04) transferred++;
    widthMax = Math.max(widthMax, width);
  }
  assert(widthMax > .65 && transferred > 100, `proxy and outline ${transferred}`);
}

function verifyLids(eyes, who) {
  const {uv,position} = eyes.geometry.attributes;
  const weights = eyes.morphTargetInfluences;
  const keys = eyes.morphTargetDictionary;
  const span = who === 'her' ? .0512 : .0516;
  const gap = (who === 'her' ? .0876 : .0864)-span;
  const aperture = who === 'her' ? .0198 : .0118;
  for (const sign of [1,-1]) {
    const lid = Array.from({length:position.count}, (_, index) => index).filter(index =>
      Math.sign(position.getX(index)) === sign && uv.getX(index) < 416/1024);
    const horizontal = lid.map(index => sign*position.getX(index));
    assert(Math.abs(2*Math.min(...horizontal)-gap) < .0001);
    assert(Math.abs(Math.max(...horizontal)-Math.min(...horizontal)-span) < .0001);
    const corners = [Math.min(...horizontal), Math.max(...horizontal)].map(edge => {
      const rim = lid.filter(index => Math.abs(sign*position.getX(index)-edge) < .000001);
      return rim.reduce((sum, index) => sum+position.getY(index), 0)/rim.length;
    });
    const tilt = Math.atan2(corners[1]-corners[0], span)*180/Math.PI;
    assert(Math.abs(tilt-(who === 'her' ? 4.5 : 3.3)) < .07, 'outer corner at 99.9% span');
    assert(tilt >= (who === 'her' ? 3 : 2) && tilt <= (who === 'her' ? 6 : 5));
    const center = lid.filter(index => Math.abs(uv.getX(index)*1024-208) < .01);
    const height = () => {
      const vertical = center.map(index => eyes.getVertexPosition(index,point).y);
      return Math.max(...vertical)-Math.min(...vertical);
    };
    assert(Math.abs(height()-aperture) < .00001);
    const blink = sign > 0 ? keys.blinkLeft : keys.blinkRight;
    const other = sign > 0 ? keys.blinkRight : keys.blinkLeft;
    weights[other] = 1;
    assert(Math.abs(height()-aperture) < .00001);
    weights[other] = 0;
    for (const amount of [.25,.5,.75,1]) {
      weights[blink] = amount;
      assert(Math.abs(height()-((1-amount)*aperture+amount*.00028)) < .00001);
    }
    weights[keys.smile] = .58;
    assert(height() < .0003);
    weights.fill(0);
    weights[keys.laugh] = 1;
    assert(height() < .0003);
    weights.fill(0);
  }
}

function verify(mesh, contract, body, atlasSize) {
  assert(mesh.morphTargetInfluences.every(value => value === 0), 'neutral at load');
  assert(mesh.isSkinnedMesh && mesh.material.map.image.data.length === atlasSize**2*4);
  assert.equal(mesh.material.map.colorSpace, 'srgb');
  assert.equal(mesh.skeleton.bones.length, Object.keys(contract.bones).length);
  const joints = mesh.skeleton.bones.map((bone, index) => {
    const bind = contract.bones[bone.name];
    assert(bone.matrixWorld.elements.every((value, slot) => Math.abs(value-bind.matrixWorld[slot]) < 1e-6), bone.name);
    const rest = new Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[index]);
    assert(rest.elements.every((value, slot) => Math.abs(value-Number(slot%5 === 0)) < 1e-6));
    const joint = body.scene.getObjectByName(bone.name);
    assert(joint?.isBone);
    return joint;
  });
  mesh.skeleton.bones = joints;
  const {position, skinWeight, skinIndex} = mesh.geometry.attributes;
  const groups = new Set();
  for (let index=0; index<position.count; index++) {
    const rest = new Vector3().fromBufferAttribute(position, index);
    assert(mesh.getVertexPosition(index, point).distanceTo(rest) < 1e-5);
    assert(Math.abs(skinWeight.getX(index)+skinWeight.getY(index)-1) < 1e-5);
    groups.add(joints[skinIndex.getX(index)].name);
  }
  if (mesh.name === 'Face') {
    assert.deepEqual(groups, new Set(['neck','head','jaw']));
    assert.deepEqual(Object.keys(mesh.morphTargetDictionary), keys);
    const uv = mesh.geometry.attributes.uv;
    const neck = [], ears = [], earDepth = [];
    for (let index=0; index<uv.count; index++) {
      if (uv.getX(index)*1024 > 656 && uv.getY(index)*1024 >= 780) neck.push(uv.getY(index)*1024);
      if (uv.getX(index)*1024 > 865 && uv.getY(index)*1024 > 650 && uv.getY(index)*1024 < 740) {
        ears.push(position.getY(index));
        earDepth.push(position.getZ(index));
      }
    }
    assert(Math.max(...neck)-Math.min(...neck) > 145, 'neck UV spans shadow and collar');
    const ear = Math.max(...ears)-Math.min(...ears);
    const expected = contract.character === 'him' ? .04488 : .03872;
    assert(Math.abs(ear-expected) < .0008, 'ear height at both detail levels');
    const earCenter = (Math.min(...ears)+Math.max(...ears))/2;
    const drop = contract.character === 'him' ? .0118 : .013165;
    assert(Math.abs(contract.faceGuide.eyeLine-earCenter-drop) < .0001, 'ear placement');
    if (contract.character === 'him') {
      const center = (Math.min(...earDepth)+Math.max(...earDepth))/2;
      assert(Math.abs(center-.036) < .004, 'ear forward of the jaw hinge');
    }
    verifyInk(mesh.geometry);
  } else {
    assert.deepEqual(groups, new Set(['head','leftEye','rightEye']));
    assert.equal(mesh.name, 'eye_over');
    assert.equal(mesh.material.name, 'eye_over');
    assert.deepEqual(Object.keys(mesh.morphTargetDictionary), keys.filter(name => name.length > 1));
    const glint = mesh.geometry.attributes._glint;
    assert.equal(glint.count, position.count);
    const ink = mesh.geometry.attributes._fringe_ink;
    assert.equal(ink.count, position.count);
    const primary = new Set(), secondary = new Set(), strokes = new Set();
    const uv = mesh.geometry.attributes.uv;
    for (let slot=0; slot<position.count; slot++) {
      const horizontal = uv.getX(slot)*1024, row = uv.getY(slot)*1024;
      const atLight = Math.abs(horizontal-452)<28 && Math.abs(row-784)<38;
      if (ink.getX(slot)) {
        assert.equal(ink.getX(slot),1);
        assert(Math.abs(row-708)<38 && horizontal>=424 && horizontal<536, 'only lashes and brows');
        assert(position.getY(slot) > mesh.userData.eyeLine-.005, 'no lower lid');
        strokes.add((horizontal<480 ? 452 : 508)*Math.sign(position.getX(slot)));
      }
      if (horizontal < 416 || Math.abs(row-784)<38) assert.equal(ink.getX(slot),0,'iris and highlights stay behind fringe');
      assert.equal(glint.getX(slot), Number(atLight));
      if (atLight) primary.add(Math.sign(position.getX(slot)));
      if (Math.abs(horizontal-508)<28 && Math.abs(row-784)<38) secondary.add(Math.sign(position.getX(slot)));
    }
    assert.deepEqual(strokes,new Set([-508,-452,452,508]));
    for (const highlights of [primary,secondary]) assert.deepEqual(highlights, new Set([-1, 1]));
  }
  for (const slot of Object.values(mesh.morphTargetDictionary)) {
    mesh.morphTargetInfluences[slot] = 1;
    let delta = 0;
    for (let index=0; index<position.count; index++) {
      const rest = new Vector3().fromBufferAttribute(position, index);
      delta = Math.max(delta, mesh.getVertexPosition(index, point).distanceTo(rest));
    }
    assert(delta > .0005 && delta < .05, `morph ${slot}: ${delta}`);
    mesh.morphTargetInfluences[slot] = 0;
  }
}

function verifyPaint(face, who) {
  const {width, data:pixels} = face.material.map.image;
  const sample = (column,row) => {
    const start = 4*(width*row+column)*width/1024;
    return pixels.slice(start,start+3);
  };
  const iris = sample(197,927);
  assert(Math.max(...iris)-Math.min(...iris)<32, 'charcoal with rose reflection');
  assert(Math.max(...iris)<170 && Math.min(...iris)>30, 'iris fibres visible');
  for (const column of [452,508]) assert(Math.min(...sample(column,784))>159, 'reflections');
  const mark = sample(721,420), other = sample(303,420);
  assert(Math.min(...other)>170 && (who==='her' ? Math.max(...mark)<105 : Math.min(...mark)>170), 'beauty mark');
  const plain = sample(444,470), fringe = sample(475,287), jaw = sample(512,610);
  const neck = sample(832,826), collar = sample(832,931);
  assert(Math.abs(plain[1]-fringe[1]) < 8 && Math.abs(plain[1]-jaw[1]) < 8, 'flat skin, no AO in paint');
  assert(collar[1]-neck[1] > 46 && collar[0]-neck[0] > 33, 'shadow below chin');
  const wash = sample(351,who==='her' ? 432 : 411);
  assert(plain[1]-wash[1]>(who==='her' ? 27 : 10), 'horizontal blush');
  assert(other[1]>=wash[1]-6, 'no dark lower-lid patch');
  const lip = who==='her' ? 531 : 519;
  assert(sample(522,lip)[1]-sample(512,lip-9)[1]>105, 'lower lip reflection');
  console.log(who, 'sRGB iris', [...iris], 'cheeks', [...other], [...mark], 'neck', [...neck], [...collar]);
}

function verifyRelief(face, guide, who) {
  const {position} = face.geometry.attributes;
  const front = (low, high) => {
    let depth = -Infinity;
    for (let index=0; index<position.count; index++) {
      const height = (position.getY(index)-guide.eyeLine)*1000;
      if (Math.abs(position.getX(index)) < .006 && height >= low && height <= high) {
        depth = Math.max(depth, position.getZ(index)*1000);
      }
    }
    assert(Number.isFinite(depth));
    return depth;
  };
  const root = front(4,15), tip = front(-39,-32);
  const seam = who === 'her' ? -59 : -54;
  const mouth = front(seam-2,seam+2), groove = front(seam+4,seam+13.5);
  assert(tip-root > 11 && tip-root < 23, 'defined nose in profile');
  assert(Math.abs(mouth-groove)<4 && tip-mouth > 10, 'restrained lips behind the nose');
  const chin = [];
  for (let index=0; index<position.count; index++) {
    const height = (position.getY(index)-guide.chin)*1000;
    const depth = position.getZ(index)*1000;
    if (Math.abs(position.getX(index)) < .0001 && height < 22 && depth > 70 && face.geometry.attributes.uv.getY(index)<.63) chin.push({height,depth});
  }
  chin.sort((left,right)=>left.depth-right.depth);
  assert(chin.length >= 5 && chin[0].height > 1 && chin[0].height < 3, 'chin rolls under the jaw');
  assert(chin.some(({height,depth})=>Math.abs(height)<.01 && depth>86 && depth<90), 'rounded chin landmark');
  const angles = chin.slice(1).map(({height,depth},index)=>
    Math.atan2(height-chin[index].height,depth-chin[index].depth)*180/Math.PI);
  const turn = Math.max(...angles.slice(1).map((angle,index)=>Math.abs(angle-angles[index])));
  assert(turn < 35, 'no sharp corner along the chin profile');
  console.log('chin samples',chin.length,'peak turn',turn.toFixed(1));
  console.log('profile mm', {root, tip, groove, mouth});
}

let payload = 0, maps = 0;
for (const who of ['her','him']) {
  const source = `${shared}/${who}`;
  const contract = JSON.parse(readFileSync(`${source}/skeleton.json`, 'utf8'));
  const bytes = readFileSync(`${root}/${who}/face_sdf.webp`);
  const field = decode(bytes);
  assert.equal(field.length,1024*1024*4);
  const threshold = column => field[(380*1024+column)*4];
  assert(threshold(242) > 185 && threshold(512) > 120 && threshold(512) < 145 && threshold(782) < 88);
  const lipRow = who === 'her' ? 531 : 519;
  const gloss = field[(lipRow*1024+522)*4+2];
  assert(gloss > 32 && gloss <= 60, 'wet lower lip');
  const tipRow = who === 'her' ? 462 : 450;
  const tip = field[(tipRow*1024+522)*4+2];
  assert(tip > 45 && tip <= 60 && field[(tipRow*1024+545)*4+2] === 32, 'isolated nose reflection');
  assert(Math.abs(field[(402*1024+479)*4]-field[(402*1024+545)*4]) < 28, 'no long bridge shadow');
  for (const sign of [1,-1]) {
    let previous = Infinity;
    for (let step=0; step<=8; step++) {
      let lit = 0;
      for (let row=142; row<600; row+=3) {
        for (let column=75; column<949; column+=3) {
          const offset = (row*1024+(sign > 0 ? 1023-column : column))*4;
          const mask = field[offset+2];
          assert(mask >= 32 && mask <= 60, 'skin threshold ID');
          const lip = Math.abs(row-lipRow)<=9 && Math.abs(column-512) < 78;
          const nose = Math.abs(row-tipRow) <= 15 && Math.abs(column-512) <= 32;
          if (mask !== 32) assert(lip || nose, 'reflection outside lips or nose');
          if (field[offset]/255 > step/8) lit++;
        }
      }
      assert(lit < previous && (step !== 8 || lit === 0));
      previous = lit;
    }
  }
  payload += bytes.length;
  maps += bytes.length;
  for (const suffix of ['', '_lod1']) {
    const model = await read(`${root}/${who}/face${suffix}.glb`);
    const body = await read(`${source}/${who}${suffix}.glb`);
    assert.equal(model.meshes.length, 2);
    const face = model.scene.getObjectByName('Face');
    const eyes = model.scene.getObjectByName('eye_over');
    assert.equal(eyes.userData.throughHair, true);
    assert.equal(eyes.userData.renderOrder, 3);
    assert.equal(face.userData.lightMap, 'face_sdf.webp');
    assert.equal(model.parser.json.images.length, 1);
    assert(Math.abs(eyes.userData.eyeLine - contract.faceGuide.eyeLine - (who === 'her' ? .0008 : .0094)) < 1e-6);
    for (const mesh of model.meshes) verify(mesh, contract, body, suffix ? 1024 : 2048);
    verifyLids(eyes, who);
    verifyRelief(face, contract.faceGuide, who);
    verifyPaint(face, who);
    if (contract.faceGuide.crown >= 1.70 && contract.faceGuide.halfWidth < .1) {
      const suit = body.meshes[0].geometry.attributes;
      const skin = face.geometry.attributes.position;
      let crown = -Infinity, sole = Infinity, chin = Infinity;
      for (let slot=0; slot<suit.position.count; slot++) {
        const level = suit.position.getY(slot);
        if (suit._surface.getX(slot) === 4) crown = Math.max(crown, level);
        sole = Math.min(sole, level);
      }
      for (let slot=0; slot<skin.count; slot++) {
        if (skin.getZ(slot) > .07 && Math.abs(skin.getX(slot)) < .02) chin = Math.min(chin, skin.getY(slot));
      }
      const heads = (crown-sole)/(crown-chin);
      assert(Math.abs(crown-sole-(who === 'her' ? 1.70 : 1.80)) < .00001, 'height without hat');
      assert(Math.abs(chin-contract.faceGuide.chin) < .0001 && Math.abs(heads-7.5) < .01, 'head proportion');
      console.log(who+suffix, 'height', (crown-sole).toFixed(6), 'chin', chin.toFixed(6), 'heads', heads.toFixed(3));
    }
    const {skinIndex, position} = eyes.geometry.attributes;
    for (const name of ['leftEye','rightEye']) {
      const bone = body.scene.getObjectByName(name);
      const index = Array.from({length:position.count}, (_, slot) => slot).find(slot => eyes.skeleton.bones[skinIndex.getX(slot)] === bone);
      const start = eyes.getVertexPosition(index, new Vector3());
      bone.rotation.y = .1;
      body.scene.updateMatrixWorld(true);
      assert(eyes.getVertexPosition(index, point).distanceTo(start) > .0005);
      bone.rotation.y = 0;
      body.scene.updateMatrixWorld(true);
    }
    const mixer = new AnimationMixer(body.scene);
    for (const clip of body.animations) {
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration*.43);
      body.scene.updateMatrixWorld(true);
      const head = body.scene.getObjectByName('head');
      const center = head.getWorldPosition(new Vector3());
      for (const mesh of model.meshes) {
        for (let index=0; index<mesh.geometry.attributes.position.count; index++) {
          assert(mesh.getVertexPosition(index, point).distanceTo(center) < .27, clip.name);
        }
      }
      mixer.stopAllAction();
    }
    assert(body.animations.length >= 17);
    const total = model.triangles + body.triangles;
    assert(model.triangles <= (suffix ? 2016 : who === 'her' ? 4864 : 4728));
    assert(total <= (suffix ? 12000 : 30000));
    console.log(`${who}${suffix}: ${model.bytes} B, ${model.meshes.length} draws, ${model.triangles} + ${body.triangles} = ${total} tris, ${face.skeleton.bones.length} joints, ${keys.length} keys, ${body.animations.length} clips`);
    payload += model.bytes;
    maps += model.texture;
  }
}
assert(maps <= 2500000);
console.log(`OK: ${payload} public bytes including ${maps} texture bytes`);
