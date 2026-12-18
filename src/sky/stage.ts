import { MathUtils, Mesh, Points, ShaderMaterial, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import { STAR_Y } from '../tree/profile';

const { smoothstep, lerp } = MathUtils;
type Cast = typeof import('./couple');

export function stage(ctx: Ctx, moon: Vector3, cast?: Cast) {
  const { camera, scene } = ctx;
  const position = camera.position.clone(), orientation = camera.quaternion.clone();
  const { zoom, fov } = camera;
  const village = scene.getObjectByName('village');
  const lamps = { value: 1 }, flakes = { value: 1 };
  const restore: (() => void)[] = [];
  let actors: ReturnType<Cast['couple']>;
  const santa = scene.getObjectByName('santa');
  const oldParticles: { value: number }[] = [];
  const dimmed = new Set<ShaderMaterial['uniforms']>();
  const wide = new Vector3(), target = new Vector3(), lunar = new Vector3();
  const start = new Vector3(), facing = camera.quaternion.clone();
  let arrived = false;
  function fade(node: Object3D, key: string, dimmer: typeof lamps) {
    if (!(node instanceof Points || node instanceof Mesh) || !(node.material instanceof ShaderMaterial)) return;
    const uniforms = node.material.uniforms;
    const original = uniforms[key];
    if (!original || uniforms === ctx.uniforms || dimmed.has(uniforms)) return;
    dimmed.add(uniforms);
    uniforms[key] = {
      get value() { return original.value * dimmer.value; },
      set value(level: number) { original.value = level; },
    };
    restore.push(() => { uniforms[key] = original; });
  }
  village?.traverse(node => fade(node, 'uReveal', lamps));
  scene.traverse(node => {
    if (!(node instanceof Points || node instanceof Mesh) || !(node.material instanceof ShaderMaterial)) return;
    const uniforms = node.material.uniforms;
    if (uniforms.uSpacing && uniforms.uLayout && uniforms.uStart) oldParticles.push(uniforms.uStart);
    if (uniforms.uAtmosphere) fade(node, 'uAtmosphere', flakes);
  });
  function update(time: number, reduced: boolean) {
    lamps.value = reduced ? .15 : 1 - .94 * smoothstep(time, .3, 6.5);
    const soft = smoothstep(time, 13, 15) - smoothstep(time, 22, 24);
    flakes.value = reduced ? .065 : (.45 - .37 * soft - .38 * smoothstep(time, 30, 33)) * (1 - smoothstep(time, 40, 43));
    for (const start of oldParticles) start.value = -100;
    if (reduced) {
      if (santa?.visible) {
        santa.visible = false;
        restore.push(() => { santa.visible = true; });
      }
    }
    if (time < 5.75) return;
    if (!arrived || actors?.changed()) {
      actors?.restore();
      actors = cast?.couple(ctx);
    }
    if (!arrived) {
      start.copy(camera.position);
      facing.copy(camera.quaternion);
      arrived = true;
    }
    camera.zoom = 1;
    const close = time >= 15 && time < 22.5 && !!actors;
    if (!close) {
      const intro = smoothstep(time, 5.75, 9.2);
      const sky = smoothstep(time, 28.7, 33) - smoothstep(time, 41.3, 45.8);
      const bloom = smoothstep(time, 44, 52.6);
      const narrow = Math.max(0, 1 - camera.aspect);
      wide.set(.72 * Math.sin((time - 12) * .16), 3.5, 16.3 + narrow * 4);
      target.set(0, 6.98, 0);
      if (time >= 22.5 && time < 41.3) {
        wide.set(0, 3.9, 17.4);
        target.y = 4.55;
      }
      wide.y += 5 * bloom;
      wide.z -= 6 * bloom;
      target.y = lerp(target.y, STAR_Y, bloom);
      lunar.set(0, 11, 10);
      camera.position.lerpVectors(wide, lunar, sky);
      lunar.addScaledVector(moon, 20);
      lunar.y -= 1.18;
      target.lerp(lunar, sky);
      camera.lookAt(target);
      camera.fov = lerp(44 - 18 * bloom, 19 + 13 * narrow, sky);
      if (intro < 1) {
        camera.position.lerp(start, 1 - intro);
        camera.quaternion.slerp(facing, 1 - intro);
        camera.fov = lerp(fov, camera.fov, intro);
      }
    }
    actors?.pose(time, close);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  return { update, dispose() {
    for (const reset of restore) reset();
    camera.position.copy(position);
    camera.quaternion.copy(orientation);
    camera.zoom = zoom;
    camera.fov = fov;
    actors?.restore();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  } };
}
