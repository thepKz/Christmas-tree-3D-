import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Ctx } from '../types';
import { dyes, type Look } from './style';

export type Item = { mesh: THREE.Mesh; texture: THREE.Texture };

export function stock(base: string, tier: number) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const images = new THREE.TextureLoader();
  const textures = new Map<string,Promise<THREE.Texture>>();
  const models = new Map<string,Promise<Item>>();
  const path = base+'wardrobe/';
  function image(name: string) {
    if (!textures.has(name)) textures.set(name,images.loadAsync(path+name+'.webp').then(texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 1 << tier;
      return texture;
    }).catch(error => { textures.delete(name); throw error; }));
    return textures.get(name)!;
  }
  function get(name: string) {
    if (!models.has(name)) models.set(name,loader.loadAsync(path+name+'.glb').then(async gltf => {
      const mesh = gltf.scene.getObjectByName(name);
      if (!(mesh instanceof THREE.Mesh)) throw Error('Thiếu mẫu: '+name);
      mesh.material.dispose();
      try { return { mesh, texture:await image(mesh.userData.texture) }; }
      catch (error) { mesh.geometry.dispose(); throw error; }
    }).catch(error => { models.delete(name); throw error; }));
    return models.get(name)!;
  }
  return { get, dispose() {
    for (const model of models.values()) void model.then(({mesh}) => mesh.geometry.dispose(), () => {});
    for (const texture of textures.values()) void texture.then(map => map.dispose(), () => {});
    models.clear();
    textures.clear();
  } };
}

export function brocade(ctx: Ctx, item: Item, dye: Look['dye'], wings: boolean) {
  return new THREE.ShaderMaterial({
    uniforms:{ ...ctx.uniforms, weave:{value:item.texture}, dye:{value:new THREE.Color(dyes[dye])},
      magic:{value:Number(wings)} },
    defines:{ CUT_GLASS:Number(item.mesh.name==='ice'), DETAIL:ctx.quality.tier },
    side:THREE.DoubleSide,
    vertexShader:`
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      attribute vec4 color, _finish;
      varying vec3 pigment, normalView, eye, finish;
      varying vec2 stitch;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        normalView = normalMatrix * objectNormal;
        vec4 pos = modelViewMatrix * vec4(transformed,1.);
        eye = -pos.xyz;
        pigment = color.rgb;
        finish = _finish.rgb;
        stitch = uv;
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader:`
      varying vec3 pigment, normalView, eye, finish;
      varying vec2 stitch;
      uniform sampler2D weave;
      uniform vec3 dye;
      uniform float uTime, uReveal, magic;
      void main(){
        vec3 normalDir = normalize(normalView) * (gl_FrontFacing ? 1. : -1.);
        #if CUT_GLASS == 1
          normalDir = normalize(cross(dFdx(eye),dFdy(eye)));
        #endif
        vec3 viewDir = normalize(eye);
        vec3 key = normalize(vec3(-.55,.8,.46));
        vec3 fabric = texture2D(weave,stitch).rgb;
        vec3 base = pigment * mix(vec3(1.), fabric*dye,finish.x);
        float rim = pow(1.-clamp(dot(normalDir,viewDir),0.,1.),2.4);
        float light = smoothstep(-.45,.44,dot(normalDir,key));
        vec3 lit = base * mix(vec3(.28,.29,.52),vec3(1.,.91,.79),light);
        float pulse = .88+.12*sin(2.5*uTime+5.*stitch.x);
        float glint = max(dot(normalDir,normalize(key+viewDir)),0.);
        lit += (.07+.65*finish.y)*pow(glint,24.)*vec3(1.,.82,.58);
        #if DETAIL > 0
          lit += .15 * finish.x * pow(glint,8.) * fabric;
        #endif
        lit += rim*vec3(.21,.37,.56)*(.43+magic*pulse);
        vec3 glow = finish.z * pigment * pulse * (2.6+1.7*uReveal);
        glow += magic * rim * pigment * 1.42;
        gl_FragColor = vec4(min(lit,vec3(1.))+glow,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
