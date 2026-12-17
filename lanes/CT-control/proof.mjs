import * as THREE from 'three';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const width = 667, height = 375;
const atlas = sharp('public/ui/crests@2x.webp');
const size = (await atlas.metadata()).width/4;
const crest = (col,row,side) => atlas.clone().extract({left:col*size,top:row*size,width:size,height:size}).resize(side,side).png().toBuffer();
const rim = await crest(2,1,112), knob = await crest(3,1,54), jump = await crest(1,0,70);
const mask = sharp('src/ui/hud-masks.webp');
const unit = (await mask.metadata()).width/5;
const glyph = await mask.extract({left:0,top:0,width:unit,height:unit}).resize(30,30).tint('#fff2d7').png().toBuffer();
const sprint = await Promise.all([0,160].map(left => sharp('public/textures/CT-control/sprint.webp')
  .extract({left,top:0,width:160,height:160}).resize(52,52).png().toBuffer()));

function surfaces(scene,camera) {
  const point = new THREE.Vector3(), normal = new THREE.Vector3(), edge = new THREE.Vector3();
  const tint = new THREE.Color(), light = new THREE.Vector3(-.55,.85,.39).normalize();
  const triangles = [], drawn = new Set();
  scene.updateMatrixWorld(true);
  scene.traverseVisible(mesh => {
    if (!mesh.isSkinnedMesh || drawn.has(mesh.geometry)) return;
    const {geometry} = mesh;
    drawn.add(geometry);
    const vertices = Array.from({length:geometry.attributes.position.count},(_,index)=>{
      const world = mesh.getVertexPosition(index,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
      point.copy(world).project(camera);
      return {world,depth:point.z,pixel:`${((1+point.x)*width/2).toFixed(1)},${((1-point.y)*height/2).toFixed(1)}`};
    });
    const indices = geometry.index.array;
    for (let index=0;index<indices.length;index+=3) {
      const one = vertices[indices[index]], two = vertices[indices[index+1]], three = vertices[indices[index+2]];
      normal.subVectors(two.world,one.world).cross(edge.subVectors(three.world,one.world)).normalize();
      if (normal.dot(edge.subVectors(camera.position,one.world))<=0) continue;
      tint.fromBufferAttribute(geometry.attributes.color,indices[index]).multiplyScalar(.55+.69*Math.max(0,normal.dot(light)));
      const color = tint.getHexString();
      triangles.push({depth:one.depth+two.depth+three.depth,
        path:`<polygon fill="#${color}" stroke="#${color}" stroke-width=".5" points="${one.pixel} ${two.pixel} ${three.pixel}"/>`});
    }
  });
  return triangles.sort((first,second)=>second.depth-first.depth).map(item=>item.path).join('');
}

export function snapshot(ctx,hud,button,label) {
  const {camera,player,scene} = ctx;
  const stick = hud.querySelector('.walk-stick');
  const parsed = stick.querySelector('span').style.transform?.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [0,0];
  const left = Math.round(parseFloat(stick.style.left)||84), top = Math.round(parseFloat(stick.style.top)||291);
  const held = button.getAttribute('aria-pressed') === 'true';
  const stamp = ctx.uniforms.uTime.value.toFixed(3);
  const speed = Math.hypot(player.velocity.x,player.velocity.z).toFixed(2);
  const yaw = Math.round(THREE.MathUtils.radToDeg(player.yaw));
  const grid = [];
  for (let line=-12;line<=12;line++) {
    for (const cross of [true,false]) {
      const points = [];
      for (let step=-32;step<=32;step++) {
        const pixel = new THREE.Vector3(cross ? line : step/2,0,7+(cross ? step/2 : line)).project(camera);
        if (Math.abs(pixel.z)<1) points.push(`${(1+pixel.x)*width/2},${(1-pixel.y)*height/2}`);
      }
      if (points.length) grid.push(`<polyline points="${points.join(' ')}"/>`);
    }
  }
  const sheet = Buffer.from(`<svg width="667" height="375" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="ink"><stop stop-color="#294b64"/><stop offset="1" stop-color="#09172b"/></radialGradient></defs>
    <rect width="667" height="375" fill="url(#ink)"/>
    <g stroke="#7696b4" stroke-opacity=".32" fill="none" stroke-width=".7">${grid.join('')}</g>
    ${surfaces(scene,camera)}
    <g font-family="Arial" fill="#fff2d7"><text x="23" y="34" font-size="19" font-weight="bold">${label}</text>
    <text x="23" y="55" fill="#ebc783" font-size="13">CPU / ${stamp} s</text>
    <text x="645" y="32" font-size="15" text-anchor="end">${speed} m/s　 ${yaw}°</text>
    <text x="645" y="54" fill="#a8cce4" font-size="13" text-anchor="end">Độ cao ${player.position.y.toFixed(2)} m</text></g>
    <rect x=".5" y=".5" width="666" height="374" fill="none" stroke="#466080"/>
  </svg>`);
  return sharp(sheet).composite([{input:rim,left:left-56,top:top-56},
    {input:knob,left:left+Math.round(parsed[0])-27,top:top+Math.round(parsed[1])-27},
    {input:sprint[Number(held)],left:503,top:289},{input:jump,left:579,top:281},{input:glyph,left:599,top:301}]).png().toBuffer();
}

export async function save(name,frames) {
  const images = await Promise.all(frames);
  const path = fileURLToPath(new URL(`${name}.webp`,import.meta.url));
  await sharp({create:{width:width*2,height:height*2,channels:3,background:'#09172b'}})
    .composite(images.map((input,index)=>({input,left:width*(index%2),top:height*Math.floor(index/2)})))
    .webp({quality:94}).toFile(path);
}
