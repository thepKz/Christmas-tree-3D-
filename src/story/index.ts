// STUB (lane G replaces): orbit camera + "start" button that ramps uReveal.
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import type { Ctx, SceneModule } from '../types';

CameraControls.install({ THREE });

export async function createStory(ctx: Ctx): Promise<SceneModule> {
  const controls = new CameraControls(ctx.camera, ctx.canvas);
  controls.setLookAt(0, 2.2, 9.5, 0, 2.0, 0, false);
  const ui = document.querySelector<HTMLElement>('#ui')!;
  ui.innerHTML = `<button class="stub-start">Mở quà cho ${ctx.config.herName}</button>`;
  let revealing = false;
  ui.querySelector('button')!.addEventListener('click', (e) => { revealing = true; (e.target as HTMLElement).remove(); ctx.emit('story:phase', { phase: 'reveal' }); });
  return {
    name: 'story', object: new THREE.Group(),
    update(dt) {
      controls.update(dt);
      if (revealing) ctx.uniforms.uReveal.value = Math.min(1, ctx.uniforms.uReveal.value + dt / 2.4);
    },
  };
}
