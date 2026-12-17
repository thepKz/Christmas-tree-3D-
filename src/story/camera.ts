import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { gsap } from 'gsap';
import { STAR_Y } from '../tree/profile';
import type { Ctx } from '../types';

CameraControls.install({ THREE });
const { Vector3, MathUtils, CatmullRomCurve3 } = THREE;
const fly = gsap.parseEase('power3.inOut');
const glide = gsap.parseEase('sine.inOut');

export function createCamera({ camera, canvas, uniforms }: Ctx, reduced: MediaQueryList) {
  const controls = new CameraControls(camera, canvas);
  controls.enabled = false;
  controls.minDistance = 3;
  controls.maxDistance = 14;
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
  const center = new Vector3(0, 2.04, 0);
  const gaze = center.clone();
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

  function reveal(complete: () => void) {
    const heightToStarTip = STAR_Y + 0.278;
    const halfFov = MathUtils.degToRad(camera.getEffectiveFOV() / 2);
    const distance = heightToStarTip / (2 * Math.tan(halfFov) * 0.76);
    const path = new CatmullRomCurve3([
      new Vector3(-8, 13, 14), new Vector3(-4.8, 8, 12),
      new Vector3(-0.6, 4.1, distance + 0.45), new Vector3(0.32 * distance, 2.1, 0.9474 * distance),
    ]);
    const focus = new CatmullRomCurve3([
      new Vector3(0, STAR_Y + 1.5, -2.5), new Vector3(0, STAR_Y, 0), new Vector3(0, 2.6, 0), center,
    ]);
    animate(4.6, progress => {
      const travel = fly(progress);
      path.getPointAt(travel, camera.position);
      focus.getPointAt(travel, gaze);
      uReveal.value = MathUtils.clamp((progress * 4.6 - 1.9) / 2.4, 0, 1);
    }, () => {
      orbit();
      complete();
    });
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
    const position = target.clone().addScaledVector(normal.normalize(), MathUtils.clamp(0.71 / camera.aspect, 0.9, 2));
    position.y = Math.max(0.45, target.y + 0.12);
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
    reveal, focusFrame, returnFromFrame, orbit,
    pause() {
      shot = undefined;
      controls.enabled = false;
    },
    finale() {
      const distance = Math.max(12.6, camera.position.distanceTo(center) + 2);
      dolly(new Vector3(0, 2.85, distance), new Vector3(0, 1.75, 0), 5.6);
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
