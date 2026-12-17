import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { disposeWorld, randomSequence, texture } from './assets';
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

function boughs(tier: Tier) {
  const random = randomSequence(123);
  const levels = [7, 9, 12][tier];
  const branches = [7, 8, 9][tier];
  const segments = [1, 2, 2][tier];
  const positions = [];
  const coords = [];
  const colors = [];
  const indices = [];
  for (let layer = 0; layer < levels; layer++) {
    const progress = layer / levels;
    for (let branch = 0; branch < branches; branch++) {
      const angle = layer * 2.4 + (branch + random() * .45) * Math.PI * 2 / branches;
      const length = (.217 - .211 * progress) * (.86 + random() * .28);
      const base = .175 + progress * .77 + random() * .041;
      const droop = .127 - .272 * progress;
      const tint = .61 + .34 * random();
      const start = positions.length / 3;
      for (let row = 0; row <= segments; row++) {
        const reach = row / segments;
        const radius = length * reach;
        for (let rib = -1; rib <= 1; rib++) {
          const spread = rib * length * .61;
          const height = base - droop * reach + .034 * Math.sin(reach * 3.8) - Math.abs(spread) * .65;
          positions.push(radius * Math.cos(angle) - spread * Math.sin(angle), height,
            radius * Math.sin(angle) + spread * Math.cos(angle));
          coords.push(.5 + .5 * rib, reach);
          const brightness = tint * (.47 + .53 * reach);
          colors.push(brightness * .76, brightness * .9, brightness);
          if (row === 0 || rib === -1) continue;
          const corner = start + row * 3 + rib + 1;
          indices.push(corner - 4, corner - 3, corner, corner - 4, corner, corner - 1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function populate(group: THREE.Group, source: THREE.Object3D, sites: PineSite[]) {
  if (!sites.length) return;
  const bounds = new THREE.Box3().setFromObject(source);
  const height = bounds.max.y - bounds.min.y;
  const center = bounds.getCenter(new THREE.Vector3());
  const origin = new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z);
  source.traverseVisible(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const forest = new THREE.InstancedMesh(child.geometry, child.material, sites.length);
    const placement = new THREE.Matrix4();
    const transform = origin.clone().multiply(child.matrixWorld);
    const scale = new THREE.Vector3();
    const tint = new THREE.Color();
    for (const [index, site] of sites.entries()) {
      scale.set(site.width, 1, site.width).multiplyScalar(site.height / height);
      placement.makeRotationY(site.angle).scale(scale).setPosition(site.position).multiply(transform);
      forest.setMatrixAt(index, placement);
      const distance = THREE.MathUtils.smoothstep(site.position.length(), 17, 34);
      tint.setRGB(.62, .79, 1).multiplyScalar((.74 + .17 * Math.sin(site.angle)) * (1 - .62 * distance));
      forest.setColorAt(index, tint);
    }
    forest.name = `Fir: ${child.material.name || child.name}`;
    group.add(forest);
  });
}

export async function forest(ctx: Ctx, group: THREE.Group, sites: PineSite[], pine?: THREE.Group) {
  const tier = ctx.quality.tier;
  const budget = [57000, 84000, 159000][tier];
  const used = cost(group);
  const model = pine && cost(pine);
  if (pine && model?.triangles && used.draws + model.draws <= 25 && used.triangles + model.triangles * sites.length <= budget) {
    populate(group, pine, sites);
    return;
  }
  const map = await texture(ctx, 'bough');
  const far = new THREE.Group();
  const stem = new THREE.CylinderGeometry(.003, .018, .91, 5).translate(0, .455, 0);
  far.add(new THREE.Mesh(stem, new THREE.MeshLambertMaterial({ name: 'Bark', color: '#533f3c' })));
  const material = new THREE.MeshLambertMaterial({
    name: 'Frosted shoots', map, vertexColors: true, side: THREE.DoubleSide, alphaTest: .32,
  });
  far.add(new THREE.Mesh(boughs(tier), material));
  let nearCount = 0;
  if (pine && model) {
    const fallback = cost(far);
    const premium = model.triangles - fallback.triangles;
    const available = budget - used.triangles - sites.length * fallback.triangles;
    if (premium > 0 && used.draws + model.draws + fallback.draws <= 25) {
      nearCount = Math.max(0, Math.floor(available / premium));
    }
    if (nearCount) populate(group, pine, sites.slice(0, nearCount));
    else disposeWorld(pine, new Set());
  }
  populate(group, far, sites.slice(nearCount));
}
