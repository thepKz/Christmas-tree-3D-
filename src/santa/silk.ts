import * as THREE from 'three';
import type { Ctx } from '../types';

export function silk(ctx: Ctx) {
  const geometry = new THREE.PlaneGeometry(1,1,[120,200,300][ctx.quality.tier],1);
  const material = new THREE.ShaderMaterial({
    uniforms:{...ctx.uniforms, opacity:{value:0}},
    transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
    blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime, uWind;
      varying vec2 thread;
      void main() {
        float drift = uTime*(.14+uWind*.08);
        float along = uv.x*8.-4.;
        float curl = sin(along*3. + drift);
        float fold = sin(along*11. + drift*1.6 + 1.7*curl);
        float height = 22. + 1.75*curl + .52*fold;
        vec3 point = vec3(24.+18.*along + fold, height + 11.*uv.y, -31.-4.*curl - 2.*fold + 3.*uv.y);
        thread = vec2(along+.023*fold+.027*drift,uv.y);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform float opacity, uReveal;
      varying vec2 thread;
      void main() {
        float along = thread.x;
        float hem = thread.y-.13;
        float fringe = .6+.23*sin(37.*along)+.12*sin(149.*along)+.05*sin(301.*along);
        float ray = exp(-abs(hem)*5.) * smoothstep(-.13,.024,hem);
        float edge = exp(-125.*abs(hem));
        vec3 color = mix(vec3(.035,1.,.7),vec3(.52,.13,1.),.48+.42*sin(5.*along+hem*3.));
        gl_FragColor = vec4(color*(.67*ray+.31*edge), opacity*fringe*uReveal*(1.-smoothstep(2.,3.95,abs(along))));
      }`,
  });
  const curtain = new THREE.Mesh(geometry,material);
  curtain.name = 'Lụa trên mái làng';
  curtain.frustumCulled = false;
  return curtain;
}
