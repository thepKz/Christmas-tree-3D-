import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Character } from '../character/rig';

export type Walker = NonNullable<Ctx['player']> & { character: Character; anim: string; velocity: THREE.Vector3; yaw: number };

export function flight(ctx: Ctx, group: THREE.Group) {
  const count = [6,12,20][ctx.quality.tier];
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array(count*3),3);
  const birth = new THREE.BufferAttribute(new Float32Array(count).fill(-10),1);
  geometry.setAttribute('position',points);
  geometry.setAttribute('birth',birth);
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:ctx.uniforms,
    vertexShader:`
      uniform float uTime, uWind;
      attribute float birth;
      varying float life;
      void main(){
        float age = clamp((uTime-birth)/.56,0.,1.);
        life = 1.-age;
        vec3 pos = position+vec3(.15*uWind,.24,.04)*age;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(pos,1.);
        gl_PointSize = clamp(40.*life/max(.5,gl_Position.w),1.,18.);
      }`,
    fragmentShader:`
      varying float life;
      void main(){
        vec2 delta = abs(gl_PointCoord-.5)*2.;
        float ray = (1.-smoothstep(0.,.2,min(delta.x,delta.y)))*(1.-length(delta));
        gl_FragColor = vec4(3.1,2.2,1.65,life*max(0.,ray));
      }`,
  });
  const sparks = new THREE.Points(geometry,material);
  sparks.name = 'wardrobe:trail';
  sparks.frustumCulled = false;
  sparks.visible = false;
  group.add(sparks);
  let active: Character | null = null, external = false, next = 0, last = -10;
  function close() {
    if (active) ctx.bus.dispatchEvent(new CustomEvent('wings:close',{detail:{character:active}}));
    active = null;
  }
  return {
    update(player: Walker | null, enabled: boolean, reduced: boolean) {
      const now = ctx.uniforms.uTime.value;
      const airborne = enabled && player?.active && ['start','jump','air'].includes(player.anim);
      if (!airborne || player?.character !== active) close();
      if (airborne && player) {
        if (!active) {
          active = player.character;
          external = !ctx.bus.dispatchEvent(new CustomEvent('wings:open',{cancelable:true,
            detail:{character:active,position:player.position,velocity:player.velocity}})) || !!ctx.scene.getObjectByName('vfx');
        }
        player.velocity.y = Math.max(player.velocity.y,-1.35);
        if (!external && !reduced && now-last>=.62/count) {
          const side = next%2 ? 1 : -1, spread = side*(.72+.21*Math.sin(16*now));
          const sine = Math.sin(player.yaw), cosine = Math.cos(player.yaw);
          points.setXYZ(next,player.position.x+spread*cosine-.48*sine,
            player.position.y+1.33+.26*Math.sin(24*now),player.position.z-spread*sine-.48*cosine);
          birth.setX(next,now);
          points.needsUpdate = birth.needsUpdate = true;
          last = now;
          next = (next+1)%count;
        }
      }
      sparks.visible = Boolean(player && !reduced && !external && now-last<.56);
      return Boolean(active);
    },
    dispose() { close(); sparks.removeFromParent(); material.dispose(); geometry.dispose(); },
  };
}
