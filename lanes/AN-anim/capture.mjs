import { mkdirSync, writeFileSync } from 'node:fs';
import { Vector3, MathUtils } from 'three';
import { dt, studio, roles } from './studio.mjs';
import { catalog } from '../../src/character/reel.ts';

const folder = 'assets-src/AN-anim/frames';
mkdirSync(folder,{recursive:true});
const point = new Vector3(), up = new Vector3(0,1,0);
const duet = new Set(['hands','hug','backHug','cheek','forehead','liftSpin','turnSmile']);
const slow = new Set(['cold','idle','wave']);
const chosen = process.argv.slice(2);
const names = chosen.length ? chosen : [...Object.keys(catalog.her),'cam-hug','cam-cheek','cam-turnSmile','cam-hands'];
const takes = {};
for (const name of names) {
  const camera = name.startsWith('cam-');
  const take = name.replace('cam-','');
  const {ctx,actors,cast,pair,lens} = await studio(0);
  if (camera) lens(take);
  const count = duet.has(take) ? take==='cheek' || take==='forehead' ? 360 : 300 : 84;
  const moments = Array.from({length:8},(_,index)=>Math.round((index+.2)*count/7.4));
  const meshes = [];
  for (const role of roles) actors[role].body.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    meshes.push(mesh);
    const key = role+mesh.name;
    const {uv,color,_surface:surface} = mesh.geometry.attributes;
    const mapping = new Float32Array(uv.count*5);
    for (let index=0; index<uv.count;index++) {
      const hair = surface && Math.round(surface.getX(index))===4;
      mapping.set([uv.getX(index),1-uv.getY(index),hair ? .028 : surface ? color.getX(index) : 1,
        hair ? .023 : surface ? color.getY(index) : 1,hair ? .051 : surface ? color.getZ(index) : 1],index*5);
    }
    const faces = Uint32Array.from(mesh.geometry.index.array);
    writeFileSync(`${folder}/${key}.uv`,Buffer.from(mapping.buffer));
    writeFileSync(`${folder}/${key}.tri`,Buffer.from(faces.buffer));
    writeFileSync(`${folder}/${key}.webp`,mesh.material.uniforms.albedo.value.image.bytes);
  });
  const yaw = take==='hands' ? -.19 : take==='backHug' ? -.58 : duet.has(take) ? .125 : slow.has(take) ? -.24 : -.85;
  const spin = take==='turn90' ? Math.PI*.5 : take==='turn180' || take==='pivot' ? Math.PI : 0;
  const samples = [];
  let extent = 0;
  for (let frame=0;frame<=count;frame++) {
    const at = frame/count;
    if (duet.has(take)) pair(take,at);
    else {
      ctx.uniforms.uTime.value = frame*dt;
      for (const role of roles) {
        const actor = actors[role];
        actor.body.position.set(role==='her' ? -.51 : .51,take==='air' ? .18*Math.sin(at*Math.PI) : 0,0);
        actor.body.rotation.y = spin*MathUtils.smootherstep(at,.08,.89);
        actor.play(take,at,dt);
        actor.apply(frame*dt);
        if (slow.has(take) || ['soft','hard','stop','start'].includes(take)) actor.plant(0,0,1,0);
        actor.correct();
        actor.rig.update(dt);
      }
      cast.updateMatrixWorld(true);
    }
    if (!moments.includes(frame)) continue;
    const center = new Vector3().lerpVectors(actors.her.body.position,actors.him.body.position,.5);
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      const positions = new Float32Array(geometry.attributes.position.count*3);
      for (let index=0;index<positions.length/3;index++) {
        mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld);
        if (camera) {
          point.project(ctx.camera);
          point.x = MathUtils.clamp(point.x,-1.09,1.09)*ctx.camera.aspect;
          point.y = MathUtils.clamp(point.y,-1.09,1.09);
          point.z = -point.z*5;
        } else if (duet.has(take)) point.sub(center).applyAxisAngle(up,yaw);
        else {
          const foot = mesh.parent.parent.position;
          point.sub(foot).applyAxisAngle(up,yaw).add(foot);
          extent = Math.max(extent,Math.abs(point.x));
        }
        point.toArray(positions,index*3);
      }
      samples.push(Buffer.from(positions.buffer));
    }
  }
  writeFileSync(`${folder}/${name}.xyz`,Buffer.concat(samples));
  takes[name] = {meshes:meshes.map(mesh=>mesh.parent.parent.name+mesh.name),moments,span:Math.max(2.21,extent*2.12)};
}
writeFileSync(`${folder}/takes.json`,JSON.stringify(takes));
console.log(names.length,'takes x 8 poses, meshes:',takes[names[0]].meshes.join(','));
