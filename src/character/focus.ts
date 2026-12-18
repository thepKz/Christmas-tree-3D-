import * as THREE from 'three';
import type { Ctx } from '../types';

export function softFocus(ctx: Ctx, parent: THREE.Group) {
  if (!ctx.quality.tier) return;
  const layer = new THREE.Group();
  layer.renderOrder = 10000;
  layer.name = 'Portrait focus';
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const source = new THREE.FramebufferTexture(1,1);
  const release = () => source.dispose();
  ctx.canvas?.addEventListener('webglcontextlost',release);
  source.minFilter = source.magFilter = THREE.LinearFilter;
  const depth = {value:3}, radius = {value:0};
  const material = new THREE.ShaderMaterial({
    depthWrite:false, transparent:true, blending:THREE.NoBlending,
    uniforms:{source:{value:source}, depth, radius},
    vertexShader:`
      uniform float depth;
      void main() {
        vec4 plane = projectionMatrix * vec4(0.,0.,-depth,1.);
        gl_Position = vec4(position.xy,plane.z/plane.w,1.);
      }`,
    fragmentShader:`
      uniform sampler2D source;
      uniform float radius;
      void main() {
        if (radius <= 0.) discard;
        vec2 texel = 1. / vec2(textureSize(source,0));
        vec2 coord = gl_FragCoord.xy * texel;
        vec2 size = texel * radius;
        vec4 sum = texture2D(source,coord)*2.;
        sum += texture2D(source,coord+size*vec2(1.,0.));
        sum += texture2D(source,coord-size*vec2(1.,0.));
        sum += texture2D(source,coord+size*vec2(.5,.866));
        sum += texture2D(source,coord-size*vec2(.5,.866));
        sum += texture2D(source,coord+size*vec2(-.5,.866));
        sum += texture2D(source,coord-size*vec2(-.5,.866));
        gl_FragColor = sum * .125;
      }`,
  });
  const screen = new THREE.Mesh(geometry,material);
  screen.frustumCulled = false;
  screen.onBeforeRender = (renderer, _scene, camera) => {
    const target = renderer.getRenderTarget();
    if (!target || camera !== ctx.camera) { radius.value = 0; return; }
    const { width, height, texture } = target;
    if (width !== source.image.width || height !== source.image.height || texture.type !== source.type) {
      source.dispose();
      source.image = {width,height};
      source.type = texture.type;
      source.needsUpdate = true;
    }
    radius.value = strength * Math.min(2.7,height*.0035);
    renderer.copyFramebufferToTexture(source);
  };
  layer.add(screen);
  parent.add(layer);
  layer.visible = false;
  let strength = 0;
  return {
    set(distance: number, amount: number) {
      strength = amount;
      depth.value = distance;
      layer.visible = amount > .02;
    },
    dispose() {
      ctx.canvas?.removeEventListener('webglcontextlost',release);
      layer.removeFromParent();
      geometry.dispose();
      material.dispose();
      source.dispose();
    },
  };
}
