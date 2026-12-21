import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { gsap } from 'gsap';
import { MEMORY_SCALE, STAR_TIP, STAR_Y, TREE_HEIGHT, TREE_SCALE } from '../tree/profile';
import type { Ctx } from '../types';

CameraControls.install({ THREE });
const { Vector3, MathUtils, CatmullRomCurve3 } = THREE;
const fly = gsap.parseEase('power3.inOut');
const glide = gsap.parseEase('sine.inOut');

/** First-open tree film: six slow shots joined by hard cuts, then a glide to the explore pose. */
export const CINEMA_SECONDS = 18;
type Shot = { until: number; pose(t: number, eye: THREE.Vector3, look: THREE.Vector3): void };
const ring = (eye: THREE.Vector3, radius: number, angle: number, y: number) =>
  eye.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);

export function createCamera({ camera, canvas, uniforms }: Ctx, reduced: MediaQueryList) {
  const controls = new CameraControls(camera, canvas);
  controls.enabled = false;
  controls.minDistance = 3 * TREE_SCALE;
  controls.maxDistance = 18;
  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = Math.PI / 2 + 0.11;
  controls.azimuthRotateSpeed = 0.55;
  controls.polarRotateSpeed = 0.3;
  controls.dollySpeed = 0.5;
  controls.smoothTime = 0.32;
  controls.draggingSmoothTime = 0.09;
  controls.mouseButtons.right = CameraControls.ACTION.NONE;
  controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY;
  controls.touches.three = CameraControls.ACTION.NONE;

  const { uTime, uReveal } = uniforms;
  const center = new Vector3(0, TREE_HEIGHT / 2, 0);
  const gaze = center.clone();
  const intro = new Vector3(-8.1, 7.68, 14.12);
  camera.position.copy(intro);
  camera.lookAt(center);
  let returnPose: { position: THREE.Vector3; target: THREE.Vector3 } | undefined;
  let shot: (() => void) | undefined;
  let idleAfter = 0;
  const hold = () => { idleAfter = uTime.value + 5; };
  controls.addEventListener('controlstart', () => { idleAfter = Infinity; });
  controls.addEventListener('controlend', hold);
  canvas.addEventListener('wheel', hold, { passive: true });

  function orbit() {
    const { position } = camera;
    controls.setLookAt(position.x, position.y, position.z, gaze.x, gaze.y, gaze.z, false);
    controls.update(0);
    controls.enabled = true;
    hold();
  }

  function animate(seconds: number, render: (progress: number) => void, done?: () => void) {
    controls.enabled = false;
    const start = uTime.value;
    shot = () => {
      const progress = reduced.matches ? 1 : MathUtils.clamp((uTime.value - start) / seconds, 0, 1);
      render(progress);
      camera.lookAt(gaze);
      if (progress === 1) {
        shot = undefined;
        done?.();
      }
    };
    shot();
  }

  function reveal() {
    const halfFov = MathUtils.degToRad(camera.getEffectiveFOV() / 2);
    const distance = STAR_TIP / (2 * Math.tan(halfFov) * 0.76);
    const path = new CatmullRomCurve3([
      intro, new Vector3(-5.3, 6.86, 15.74),
      new Vector3(-2.6, 5.35, distance - 0.15), new Vector3(-0.062 * distance, 4.35, 0.99808 * distance),
    ]);
    const focus = new CatmullRomCurve3([
      center, new Vector3(0, 4.25, 0), new Vector3(0, 4.24, 0), center,
    ]);
    return (progress: number, light: number) => {
      const travel = MathUtils.lerp(progress, fly(progress), .48);
      path.getPointAt(travel, camera.position);
      focus.getPointAt(travel, gaze);
      camera.lookAt(gaze);
      uReveal.value = light;
      if (progress === 1) orbit();
    };
  }

  /** Same handoff contract as reveal(), stretched over CINEMA_SECONDS with cut shots and its own light ramp. */
  function cinematic() {
    const final = reveal();
    const halfFov = MathUtils.degToRad(camera.getEffectiveFOV() / 2);
    const distance = STAR_TIP / (2 * Math.tan(halfFov) * 0.76);
    const end = new Vector3(-0.062 * distance, 4.35, 0.99808 * distance);
    const shots: Shot[] = [
      // 1. the tree itself, from the envelope-era pose, slow push in (no village, no roofs in frame)
      { until: 3.2, pose(t, eye, look) { eye.set(-6.2 + 1.6 * t, 6.4 - 1.4 * t, 12.5 - 2.4 * t); look.set(0, 4.6 + .3 * t, 0); } },
      // 2. low crane up the trunk while the lights climb with it
      { until: 6.6, pose(t, eye, look) { ring(eye, 5.6 - .6 * t, .35 + .12 * t, .7 + 5.2 * t); look.set(0, 1.6 + 5.4 * t, 0); } },
      // 3. ornaments close, slow lateral track
      { until: 9.4, pose(t, eye, look) { ring(eye, 4.3, 1.45 + .32 * t, 3.3 + .25 * t); ring(look, 1.9, 1.45 + .32 * t, 3.4 + .2 * t); } },
      // 4. quarter orbit at mid height
      { until: 12.6, pose(t, eye, look) { ring(eye, 11.5, 2.3 + Math.PI / 2 * t, 4.8); look.set(0, 4.3, 0); } },
      // 5. tilt up to the star
      { until: 15, pose(t, eye, look) { ring(eye, 5.8, 4.1 - .2 * t, 7.6 + .6 * t); look.set(0, MathUtils.lerp(7.2, STAR_Y, t), 0); } },
      // 6. pull back to the explore pose (no cut: hands off to orbit controls)
      { until: CINEMA_SECONDS, pose(t, eye, look) {
        const from = new Vector3(), at = new Vector3();
        ring(from, 7.5, 3.6, 7.2);
        at.set(0, STAR_Y - .6, 0);
        const amount = glide(t);
        eye.lerpVectors(from, end, amount);
        if (amount > 0) eye.y += Math.sin(Math.PI * amount) * 1.4;
        look.lerpVectors(at, center, amount);
      } },
    ];
    return (progress: number) => {
      if (progress >= 1) { final(1, 1); return; }
      const time = progress * CINEMA_SECONDS;
      let begin = 0;
      for (const shot of shots) {
        if (time < shot.until) {
          // slow constant drift inside a shot: ease only the first and last 15 %
          const raw = (time - begin) / (shot.until - begin);
          shot.pose(MathUtils.lerp(raw, glide(raw), .35), camera.position, gaze);
          break;
        }
        begin = shot.until;
      }
      camera.lookAt(gaze);
      uReveal.value = MathUtils.clamp((time - 3.6) / 2.8, 0, 1);
    };
  }

  function dolly(position: THREE.Vector3, target: THREE.Vector3, duration: number, done?: () => void) {
    const start = new THREE.Cylindrical().setFromVector3(camera.position);
    const end = new THREE.Cylindrical().setFromVector3(position);
    const angle = MathUtils.euclideanModulo(end.theta - start.theta + Math.PI, 2 * Math.PI) - Math.PI;
    const from = gaze.clone();
    animate(duration, progress => {
      const amount = glide(progress);
      camera.position.setFromCylindricalCoords(
        MathUtils.lerp(start.radius, end.radius, amount), start.theta + angle * amount,
        MathUtils.lerp(start.y, end.y, amount),
      );
      gaze.lerpVectors(from, target, amount);
      if (progress === 1) {
        camera.position.copy(position);
        gaze.copy(target);
      }
    }, done);
  }

  function focusFrame(object: THREE.Object3D) {
    returnPose ??= { position: camera.position.clone(), target: controls.getTarget(new Vector3(), false) };
    const target = object.getWorldPosition(new Vector3());
    const normal = new Vector3(target.x, 0, target.z);
    if (!normal.lengthSq()) normal.z = 1;
    const position = target.clone().addScaledVector(normal.normalize(), MEMORY_SCALE * MathUtils.clamp(0.71 / camera.aspect, 0.9, 2));
    position.y = Math.max(0.45, target.y + 0.12 * MEMORY_SCALE);
    dolly(position, target, 0.64);
  }

  function returnFromFrame(complete: () => void) {
    if (!returnPose) return;
    dolly(returnPose.position, returnPose.target, 0.76, () => {
      returnPose = undefined;
      orbit();
      complete();
    });
  }

  return {
    reveal, cinematic, focusFrame, returnFromFrame, orbit,
    pause() {
      shot = undefined;
      controls.enabled = false;
    },
    finale(journey: boolean) {
      const distance = Math.max(18, camera.position.distanceTo(center) + 2);
      dolly(new Vector3(0, 5.7, distance), new Vector3(0, journey ? 5.6 : 3.5, 0), 5.6);
    },
    update(dt: number) {
      if (shot) shot();
      else if (controls.enabled) {
        if (!reduced.matches && uTime.value > idleAfter) controls.rotate(0.048 * dt, 0, false);
        controls.update(dt);
      }
    },
    dispose() {
      canvas.removeEventListener('wheel', hold);
      controls.dispose();
    },
  };
}
