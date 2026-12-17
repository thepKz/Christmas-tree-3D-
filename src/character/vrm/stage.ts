import { Color, DirectionalLight, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { Ctx } from '../../types';
import { animate, type Gait } from '../animation';
import { follow } from '../camera';
import { tuneMToon } from '../mtoon';
import { locomotion } from '../physics';
import type { VrmRig } from './index';

export function stage(ctx: Ctx) {
  const object = new Group(), body = new Group();
  const camera = ctx.camera, orbit = follow(ctx);
  const motion = locomotion(ctx.world, body.position);
  const gaze = new Vector3(), pivot = new Vector3();
  const oldPosition = camera.position.clone(), oldRotation = camera.quaternion.clone();
  const gait: Gait = { speed: 0, grounded: true, vertical: 0, turn: 0, emote: null };
  const shadow = new Mesh(new PlaneGeometry(.88, .54), new ShaderMaterial({
    uniforms: { opacity: { value: .55 } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 at; void main(){ at=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 at; uniform float opacity; void main(){ gl_FragColor=vec4(.009,.006,.022,opacity*(1.-smoothstep(.05,1.,dot(at,at)))); }`,
  }));
  const key = new DirectionalLight(new Color('#fff2d7'), 1.45);
  motion.spawn();
  key.position.copy(body.position).add(new Vector3(-2, 3, 4));
  key.target = body;
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.copy(body.position).y += .014;
  object.add(body, shadow, key);
  orbit.reset();
  let actor: ReturnType<typeof animate> | undefined;
  let jump = false, spinning = false, close = false;
  let stature = 1.7, faceHeight = 1.44, portraitFov = 12;
  const oldFov = camera.fov, oldZoom = camera.zoom, oldReveal = ctx.uniforms.uReveal.value;
  return {
    object, body,
    mount(rig: VrmRig) {
      actor?.dispose();
      tuneMToon(rig.root, rig.character);
      body.add(rig.root);
      stature = rig.stature;
      const head = rig.bones.head.getWorldPosition(gaze).y - body.position.y;
      faceHeight = head + Math.min(.12, (stature - head) * .34);
      portraitFov = Math.min(11.5, Math.max(10, (stature - faceHeight) * 46));
      actor = animate(ctx, body, rig, {}, 0);
      body.rotation.y = 0;
    },
    speed(value: number) { gait.speed = value; },
    jump() { jump = true; },
    spin() { return spinning = !spinning; },
    portrait() { return close = !close; },
    update(dt: number) {
      const step = motion.advance(dt, 0, 0, jump);
      jump = false;
      gait.grounded = step.grounded;
      gait.vertical = motion.velocity.y;
      if (spinning) body.rotation.y += dt * .6;
      const altitude = body.position.y + .014 - shadow.position.y;
      shadow.material.uniforms.opacity.value = .55 / (1 + 2 * Math.max(0, altitude));
      ctx.uniforms.uReveal.value = 1;
      pivot.copy(body.position).y += close ? .31 : -.12 - altitude * .55;
      orbit.update(dt, pivot, Math.PI, false);
      pivot.y = body.position.y + (close ? faceHeight : stature * .5 - .045 - altitude * .55);
      camera.lookAt(pivot);
      camera.updateMatrixWorld();
      const fov = (close ? portraitFov : 45) / Math.min(1, Math.max(.58, camera.aspect));
      if (camera.fov !== fov || camera.zoom !== 1) {
        camera.fov = fov;
        camera.zoom = 1;
        camera.updateProjectionMatrix();
      }
      gaze.copy(camera.position);
      return actor?.update(dt, gait, gaze, false);
    },
    dispose() {
      actor?.dispose();
      shadow.material.dispose();
      shadow.geometry.dispose();
      key.dispose();
      object.removeFromParent();
      camera.position.copy(oldPosition);
      camera.quaternion.copy(oldRotation);
      camera.updateMatrixWorld();
      camera.fov = oldFov;
      camera.zoom = oldZoom;
      camera.updateProjectionMatrix();
      ctx.uniforms.uReveal.value = oldReveal;
    },
  };
}
