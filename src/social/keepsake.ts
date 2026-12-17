import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { skyLayers } from '../sky/layers';
import { starSigns } from '../sky/stars';
import type { Ctx } from '../types';
import { cleanText } from '../../server/social-rules';

export function dedication(config: { gifts?: unknown }, id: string) {
  const lines = Array.isArray(config.gifts) ? config.gifts.map(item =>
    cleanText(typeof item === 'string' ? item : item?.line ?? item?.text, 60)).filter(Boolean) : [];
  const seed = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return lines.length ? lines[seed % lines.length] : 'Tặng người thương cả ánh trăng đêm Noel.';
}

export function parcel(ctx: Ctx, parent: THREE.Group) {
  const tier = ctx.quality.tier;
  const box = new THREE.Group();
  box.name = 'Ánh trăng đêm Noel';
  parent.add(box);
  const wrap = new THREE.MeshStandardMaterial({ color: 0xa21c37, roughness: .58, emissive: 0x510818 });
  let alive = true;
  const map = new THREE.TextureLoader().load(ctx.base + 'textures/social/wrap.webp', image => {
    if (!alive) return;
    image.colorSpace = THREE.SRGBColorSpace;
    wrap.map = wrap.emissiveMap = image;
    wrap.color.set(0xffffff);
    wrap.emissive.set(0xdbc0ad);
    wrap.needsUpdate = true;
  });
  const silk = new THREE.MeshStandardMaterial({ color: 0xffdb8c, emissive: 0xa35021, metalness: .39, roughness: .28 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.6, 2.35, .84) });
  const lid = new THREE.Group();
  box.add(lid);
  function part(group: THREE.Group, material: THREE.Material, pieces: THREE.BufferGeometry[]) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    pieces.forEach(piece => piece.dispose());
    group.add(mesh);
    return mesh;
  }
  function slab(width: number, height: number, depth: number, rise = 0) {
    return new RoundedBoxGeometry(width, height, depth, tier === 2 ? 2 : 1, .006).translate(0, rise, 0);
  }
  const walls = [slab(.291, .013, .241, -.074)];
  for (const sign of [-1, 1]) {
    walls.push(slab(.291, .16, .011).translate(0, 0, .115 * sign), slab(.011, .16, .225).translate(.14 * sign, 0, 0));
  }
  part(box, wrap, walls);
  part(lid, wrap, [slab(.31, .057, .26)]);
  const bands = [slab(.295, .009, .245, -.07)];
  for (const sign of [-1, 1]) {
    bands.push(slab(.042, .161, .005).translate(0, 0, .121 * sign), slab(.005, .161, .042).translate(.146 * sign, 0, 0));
    bands.push(slab(.291, .005, .012, .08).translate(0, 0, .115 * sign), slab(.012, .005, .223, .08).translate(.14 * sign, 0, 0));
  }
  part(box, silk, bands);
  const trim: THREE.BufferGeometry[] = [slab(.043, .061, .264), slab(.314, .062, .043), slab(.313, .009, .263, -.022), slab(.046, .039, .045, .047)];
  for (const sign of [-1, 1]) {
    const loop = new THREE.TorusGeometry(.045, .008, tier ? 8 : 5, tier ? 32 : 16).toNonIndexed();
    trim.push(loop.scale(1.06, .52, 1.7).rotateZ(sign * .37).rotateY(.32).translate(sign * .051, .066, -sign * .018));
    trim.push(slab(.033, .005, .117).rotateY(sign * .74).translate(sign * .041, .034, .05));
  }
  part(lid, silk, trim);
  const star = part(box, light, [slab(.011, .128, .012), slab(.086, .012, .012),
    slab(.011, .071, .01).rotateZ(.78), slab(.01, .071, .01).rotateZ(-.78)]);
  const rays = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.009), light, [9, 16, 24][tier]);
  rays.frustumCulled = false;
  box.add(rays);
  const stamp = new THREE.Object3D();
  return {
    box,
    update(position: THREE.Vector3, yaw: number, time: number, still: boolean) {
      const open = THREE.MathUtils.smootherstep(time, 2.5, still ? 2.51 : 3.56);
      box.position.copy(position);
      box.rotation.set(.14, yaw, 0, 'YXZ');
      box.scale.setScalar(still ? 1 : THREE.MathUtils.smootherstep(time, .05, .69));
      lid.position.set(0, .105 + open * .085, -open * .221);
      lid.rotation.x = -1.81 * open;
      star.position.set(0, .046 + open * .191, .04);
      star.rotation.z = still ? 0 : time * .76;
      star.scale.setScalar(open * (still ? 1 : .9 + .15 * Math.sin(5 * time)));
      rays.visible = open > 0;
      for (let index = 0; index < rays.count; index++) {
        const age = (index * .621 + (still ? 0 : time * .55)) % 1;
        const angle = index * 2.4;
        stamp.position.set(Math.cos(angle) * (.091 + age * .135), .08 + age * .376, .026 + .07 * Math.sin(angle));
        stamp.scale.set(.77, 1.87, .78).multiplyScalar(Math.sin(Math.PI * age) * open);
        stamp.updateMatrix();
        rays.setMatrixAt(index, stamp.matrix);
      }
      rays.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      alive = false;
      box.removeFromParent();
      box.traverse(node => { if (node instanceof THREE.Mesh) node.geometry.dispose(); });
      rays.dispose();
      for (const asset of [wrap, silk, light, map]) asset.dispose();
    },
  };
}

export function shower(ctx: Ctx, parent: THREE.Group) {
  const layers = skyLayers(ctx);
  const signs = starSigns(ctx, layers, new THREE.Vector3(1, 0, 0));
  const trail = layers.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  trail.name = 'Sao băng trên tuyết';
  trail.material.depthTest = false;
  trail.renderOrder = 12;
  parent.add(layers.group);
  let last = -1;
  return {
    update(elapsed: number) {
      layers.group.visible = elapsed >= .9;
      if (!layers.group.visible) { last = -1; return; }
      const now = ctx.uniforms.uTime.value;
      const cycle = Math.floor((elapsed - .9) / [4.6, 3.8, 3.25][layers.tier]);
      if (cycle !== last) {
        signs.start('explore', now - 4.5);
        last = cycle;
      }
      layers.pixels.value = ctx.canvas.height;
      signs.update(now, true, false, -1);
    },
    dispose() { layers.group.removeFromParent(); layers.dispose(); },
  };
}
