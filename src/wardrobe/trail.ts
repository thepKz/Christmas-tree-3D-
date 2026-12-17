import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Partner } from '../net/sync';
import type { Look } from './style';

export function trail(ctx: Ctx, group: THREE.Group) {
  const count = [8,14,22][ctx.quality.tier];
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    uniforms:{...ctx.uniforms, atlas:{value:null as THREE.Texture | null}, ready:{value:0}, silk:{value:0}, gold:{value:0}},
    vertexShader:`
      uniform float uTime, uWind, silk, gold;
      attribute vec3 previous;
      attribute float birth, seed;
      varying vec2 coord;
      varying float fade, side;
      void main(){
        float age=clamp((uTime-birth)/.86,0.,1.);
        side=sign(seed);
        coord=uv;
        fade=(1.-age)*(1.-age);
        vec3 anchor=position;
        if(silk>.5) {
          anchor=mix(previous,position,uv.x);
          vec3 along=normalize(mat3(modelViewMatrix)*(position-previous)+vec3(.00001));
          vec2 across=normalize(vec2(-along.y,along.x)+vec2(.0001));
          vec4 view=modelViewMatrix*vec4(anchor,1.);
          fade*=smoothstep(1.2,3.8,-view.z)*(1.-smoothstep(.28,.57,age));
          view.xy+=across*(uv.y-.5)*.145+along.xy*(uv.x-.5)*.024;
          gl_Position=projectionMatrix*view;
        } else {
          float phase=abs(seed)*7.39;
          anchor+=age*vec3(.29*uWind+.31*sin(phase+4.*age),-.32-.45*gold,.26*cos(phase));
          float angle=side*(phase+age*(1.1+gold*2.1));
          vec2 offset=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(uv-.5);
          vec4 view=modelViewMatrix*vec4(anchor,1.);
          view.xy+=offset*(.26+.12*gold+.08*sin(phase))*(1.-age*.42);
          gl_Position=projectionMatrix*view;
        }
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float ready, gold, silk;
      varying vec2 coord;
      varying float fade, side;
      void main(){
        vec3 light;
        if(silk>.5) {
          float width=abs(coord.y-.5)*2.;
          vec3 dye=mix(vec3(.23,1.45,2.2),vec3(2.,.35,1.34),.5+.5*side);
          light=dye*(1.-smoothstep(.08,1.,width))+vec3(2.1)*(1.-smoothstep(.0,.22,width));
        } else {
          float glow=pow(max(0.,1.-length(coord-.5)*2.),3.);
          vec3 tint=mix(vec3(.24,1.,1.86),vec3(2.,.98,.21),gold);
          vec3 motif=texture2D(atlas,vec2((coord.x+gold)*.5,coord.y)).rgb;
          light=motif*tint*1.12*ready+tint*glow*.43;
        }
        gl_FragColor=vec4(light,fade);
      }`,
  });
  material.forceSinglePass = true;
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.Float32BufferAttribute(new Float32Array(count*24),3);
  const previous = points.clone();
  const births = new THREE.Float32BufferAttribute(new Float32Array(count*8).fill(-10),1);
  const seeds = [], coords = [], indices = [];
  for (let quad=0;quad<count*2;quad++) {
    const start = quad*4;
    indices.push(start,start+1,start+2,start,start+2,start+3);
    coords.push(0,0,1,0,1,1,0,1);
    const seed = (quad%2 ? -1 : 1)*(quad+1);
    seeds.push(seed,seed,seed,seed);
  }
  geometry.setAttribute('position',points);
  geometry.setAttribute('previous',previous);
  geometry.setAttribute('birth',births);
  geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'wardrobe:trail';
  mesh.frustumCulled = mesh.visible = false;
  group.add(mesh);
  const tips = [new THREE.Vector3(),new THREE.Vector3()];
  const point = new THREE.Vector3();
  let last = -10, next = 0, kind: Look['wings'] = 'none';
  let map: THREE.Texture | undefined;
  function reset() {
    if (mesh.visible) {
      births.array.fill(-10);
      births.needsUpdate = true;
    }
    last = -10;
    mesh.visible = false;
  }
  function update(player: Pick<Partner,'position'|'yaw'> | null, wings: Look['wings'], reduced: boolean,
    pair?: THREE.Mesh[], remoteRoot?: THREE.Object3D) {
    const now = ctx.uniforms.uTime.value;
    if (reduced || wings==='none') return reset();
    if (!player) {
      if (now-last>.86) reset();
      return;
    }
    if (wings!==kind) {
      reset();
      kind = wings;
      material.uniforms.silk.value = Number(kind==='silk');
      material.uniforms.gold.value = Number(kind==='gold');
    }
    if (!map && wings!=='silk' && typeof document!=='undefined') {
      map = new THREE.TextureLoader().load(ctx.base+'wardrobe/flight.webp',texture => {
        material.uniforms.atlas.value = texture;
        material.uniforms.ready.value = 1;
      });
    }
    const silk = kind==='silk';
    if (now-last<.80/count*(silk ? .74 : 1.18)) return;
    for (let slot=0;slot<2;slot++) {
      const tip = tips[slot], sign = slot ? -1 : 1;
      const wing = pair?.[slot];
      if (wing) {
        wing.localToWorld(point.set(1.03,.68,-.055));
        if (remoteRoot) point.sub(remoteRoot.position).add(player.position);
      } else {
        const { yaw, position } = player;
        point.set(position.x+sign*Math.cos(yaw)-.46*Math.sin(yaw),position.y+1.94,
          position.z-sign*Math.sin(yaw)-.46*Math.cos(yaw));
      }
      const link = now-last<.18 && tip.distanceToSquared(point)<1.15;
      if (silk && link) point.lerp(tip,Math.exp(-26*(now-last)));
      const start = next*8+slot*4;
      for (let index=start;index<start+4;index++) {
        points.setXYZ(index,point.x,point.y,point.z);
        previous.setXYZ(index,tip.x,tip.y,tip.z);
        births.setX(index,silk && !link ? -10 : now);
      }
      tip.copy(point);
    }
    next = (next+1)%count;
    last = now;
    mesh.visible = points.needsUpdate = previous.needsUpdate = births.needsUpdate = true;
  }
  return {update,reset,dispose() { mesh.removeFromParent(); map?.dispose(); geometry.dispose(); material.dispose(); }};
}
