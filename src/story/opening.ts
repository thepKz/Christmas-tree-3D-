import { Group, WebGLRenderTarget } from 'three';
import type { Ctx } from '../types';

export function playOpening(start: number, cues: {
  launch(): void;
  fly(progress: number, light: number): void;
  dock(instant: boolean): void;
}, alreadyOpen = false, flight = 2.8) {
  const lift = alreadyOpen ? 0 : 1.6;
  let active = true;
  let flying = false;
  const deadline = setTimeout(finish, (lift + flight + .4) * 1000);

  function cancel() {
    active = false;
    clearTimeout(deadline);
  }

  function finish(instant = true) {
    if (!active) return;
    cancel();
    cues.fly(1, 1);
    cues.dock(instant);
  }

  return {
    cancel, finish,
    update(now: number) {
      const elapsed = now - start - lift;
      if (!active || elapsed < 0) return;
      if (!flying) {
        flying = true;
        cues.launch();
      }
      if (elapsed >= flight) finish(false);
      else cues.fly(elapsed / flight, Math.min(1, Math.max(0, (elapsed - .3) / 2.4)));
    },
  };
}

export async function warmReveal({ renderer, scene, camera }: Ctx) {
  const effects = new Group();
  scene.traverse(object => {
    if (!object.visible && (object.type === 'Points' || object.type === 'Sprite')) {
      effects.add(object.clone(false));
    }
  });
  if (!effects.children.length) return;
  const previous = renderer.getRenderTarget();
  const linear = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  try {
    renderer.setRenderTarget(linear);
    return renderer.compileAsync(effects, camera, scene);
  } finally {
    renderer.setRenderTarget(previous);
    linear.dispose();
  }
}
