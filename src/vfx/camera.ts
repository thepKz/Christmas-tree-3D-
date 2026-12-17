import { Euler, MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three';

export function cameraFeel(camera: PerspectiveCamera) {
  const base = new Quaternion(), applied = new Quaternion(), offset = new Quaternion();
  const rotation = new Euler(), right = new Vector3();
  let kick = 0, lag = 0, impulse = 0, start = 0;
  let originalFov = 0, appliedFov = 0, active = false;

  function restore() {
    if (!active) return;
    if (camera.fov === appliedFov && appliedFov !== originalFov) {
      camera.fov = originalFov;
      camera.updateProjectionMatrix();
    }
    if (camera.quaternion.equals(applied)) {
      camera.quaternion.copy(base);
      camera.updateMatrixWorld();
    }
    active = false;
  }
  function update(dt: number, now: number, velocity: Vector3, sprint: number, impact: number) {
    restore();
    const lateral = velocity.dot(right.set(1,0,0).applyQuaternion(camera.quaternion));
    lag = MathUtils.damp(lag, MathUtils.clamp(lateral, -5, 5) * .0024, 10, dt);
    kick = MathUtils.damp(kick, sprint * 3, sprint ? 10 : 7, dt);
    if (impact > 4.5) {
      start = now;
      impulse = MathUtils.smoothstep(impact, 4.5, 8) * .005;
    }
    const age = now - start;
    const shake = impulse * Math.max(0, 1 - age / .24) ** 2;
    if (kick < .001 && Math.abs(lag) < .00001 && shake === 0) return;
    active = true;
    originalFov = camera.fov;
    appliedFov = originalFov + kick;
    if (kick) {
      camera.fov = appliedFov;
      camera.updateProjectionMatrix();
    }
    base.copy(camera.quaternion);
    rotation.set(-shake * Math.cos(42 * age), lag + .33 * shake * Math.sin(57 * age), 0, 'YXZ');
    applied.copy(base).multiply(offset.setFromEuler(rotation));
    camera.quaternion.copy(applied);
    camera.updateMatrixWorld();
  }
  return { update, reset() { restore(); kick = lag = impulse = 0; } };
}
