import { afterOpening, plaza, textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';
import type { PineSite } from './clearing';

export function cost(root: THREE.Object3D) {
  let draws = 0;
  let triangles = 0;
  root.traverseVisible(child => {
    if (child instanceof THREE.Points) draws++;
    if (!(child instanceof THREE.Mesh)) return;
    const geometry = child.geometry;
    const instances = child instanceof THREE.InstancedMesh ? child.count : 1;
    draws += Array.isArray(child.material) ? geometry.groups.length : 1;
    triangles += (geometry.index ?? geometry.attributes.position).count * instances / 3;
  });
  return { draws, triangles };
}

export async function forest(ctx: Ctx, group: THREE.Group, sites: PineSite[], pine?: THREE.Group) {
  const sprite = await plazaTextures(ctx).loadAsync(`${ctx.base}textures/PF-perf/spruce.webp`).catch(() => null);
  if (sprite) sprite.colorSpace = THREE.SRGBColorSpace;
  const cards = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(.482, 1).translate(0, .5, 0),
    new THREE.MeshBasicMaterial({ map: sprite, alphaTest: .39, side: THREE.DoubleSide }), sites.length,
  );
  cards.name = 'Fir: skyline';
  cards.frustumCulled = false;
  group.add(cards);
  const limit = [3, 6, 12][ctx.quality.tier];
  const close: { mesh: THREE.InstancedMesh; offset: THREE.Matrix4 }[] = [];
  function install(pine: THREE.Group) {
    const bounds = new THREE.Box3().setFromObject(pine);
    const center = bounds.getCenter(new THREE.Vector3());
    const unit = 1 / (bounds.max.y - bounds.min.y);
    pine.traverseVisible(child => {
      if (!(child instanceof THREE.Mesh)) return;
      const mesh = new THREE.InstancedMesh(child.geometry, child.material, limit);
      mesh.count = 0;
      mesh.name = `Fir: ${child.material.name || child.name}`;
      mesh.frustumCulled = false;
      group.add(mesh);
      const offset = new THREE.Matrix4().makeScale(unit,unit,unit)
        .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z)).multiply(child.matrixWorld);
      close.push({ mesh, offset });
    });
  }
  const choices = sites.map((site, index) => {
    cards.setMatrixAt(index, new THREE.Matrix4().makeTranslation(site.position));
    return { ...site, position: site.position.clone(), range: 0,
      sphere: new THREE.Sphere(new THREE.Vector3(), site.height * .59),
      tint: new THREE.Color(.62, .79, 1).multiplyScalar((.74 + .17 * Math.sin(site.angle)) *
        (1 - .62 * THREE.MathUtils.smoothstep(site.position.length(), 17, 34))),
    };
  });
  let initial = true;
  const camera = ctx.camera;
  const view = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const pose = new THREE.Matrix4(), placed = new THREE.Matrix4(), scale = new THREE.Vector3();
  if (pine) install(pine);
  const batches = [cards, ...close.map(part => part.mesh)];
  if (!pine && plaza(ctx)) afterOpening(ctx, async () => {
    if (!group.parent) return;
    const { loadGLB } = await import('../core/gltf');
    const tree = await loadGLB(ctx.base + 'models/pine.glb', 120000);
    if (!tree || !group.parent) return;
    install(tree.scene);
    for (const part of close) {
      part.mesh.setColorAt(0, choices[0].tint);
      batches.push(part.mesh);
    }
  });
  for (const mesh of batches) mesh.setColorAt(0, choices[0].tint);
  const nearest = (first: typeof choices[number], second: typeof choices[number]) => first.range - second.range;
  return () => {
    if (initial) {
      choices.forEach((item, index) => {
        cards.getMatrixAt(index, pose);
        item.position.setFromMatrixPosition(pose);
        item.sphere.center.copy(item.position).y += item.height / 2;
      });
      initial = false;
    }
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const mesh of batches) mesh.count = 0;
    for (const item of choices) item.range = camera.position.distanceTo(item.sphere.center);
    choices.sort(nearest);
    for (const {position, width, height, angle, sphere, range, tint} of choices) {
      if (range > 55 || !frustum.intersectsSphere(sphere)) continue;
      scale.set(width, 1, width).multiplyScalar(height);
      if (close.length && close[0].mesh.count < limit && (!sprite || range < 14)) {
        pose.makeRotationY(angle).scale(scale).setPosition(position);
        for (const {mesh, offset} of close) {
          mesh.setMatrixAt(mesh.count, placed.multiplyMatrices(pose, offset));
          mesh.setColorAt(mesh.count++, tint);
        }
      } else if (sprite) {
        const yaw = Math.atan2(camera.position.x - position.x, camera.position.z - position.z);
        cards.setMatrixAt(cards.count, pose.makeRotationY(yaw).scale(scale).setPosition(position));
        cards.setColorAt(cards.count++, tint);
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.count) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  };
}
