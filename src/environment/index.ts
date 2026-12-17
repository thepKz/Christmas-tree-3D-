import { afterOpening, openPlaza, plaza } from '../render/plaza.ts';
import * as THREE from 'three';
import { loadGLB } from '../core/gltf';
import { enamel } from '../render/enamel';
import { BASE_RADIUS, TRUNK_HEIGHT } from '../tree/profile';
import type { Ctx, SceneModule } from '../types';
import { disposeWorld, landscape, texture } from './assets';
import { mist, parcelShadow, pineSites, smoke, snowfield } from './clearing';
import { cost, forest } from './forest';
import { candlelight, logHouse, parcels } from './props';
import { sky } from './sky';
import { dressStreets } from './streets';
import { weather } from './weather';

function fit(model: THREE.Group, width: number, clearance = Infinity) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = Math.min(width / Math.max(size.x, size.z), clearance / size.y);
  const placement = new THREE.Group();
  model.position.sub(center.setY(bounds.min.y));
  placement.scale.setScalar(scale);
  if (Number.isFinite(clearance) && size.z * scale < BASE_RADIUS) {
    placement.position.set(-.19, 0, .4 + size.z * scale * .5);
    placement.rotation.y = -.21;
  }
  placement.add(model);
  return placement;
}

function chimneyOutlet(house: THREE.Group) {
  const top = new THREE.Box3();
  const capHeight = new THREE.Box3().setFromObject(house).max.y - .06;
  const vertex = new THREE.Vector3();
  house.updateMatrixWorld();
  house.traverseVisible(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const positions = child.geometry.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      vertex.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld);
      if (vertex.y >= capHeight) top.expandByPoint(vertex);
    }
    for (const material of [child.material].flat()) {
      if (/window_emissive/i.test(material.name) && material instanceof THREE.MeshStandardMaterial) {
        material.emissive.set('#ffdb9c');
        material.emissiveIntensity = 6.8;
      }
    }
  });
  return top.getCenter(new THREE.Vector3());
}

function lightParcels(ctx: Ctx, presents: THREE.Group) {
  presents.traverseVisible(child => {
    if (!(child instanceof THREE.Mesh)) return;
    for (const material of [child.material].flat()) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      material.onBeforeCompile = shader => {
        shader.uniforms.uReveal = ctx.uniforms.uReveal;
        shader.fragmentShader = `uniform float uReveal;\n${shader.fragmentShader}`.replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.82,.44,.145) * uReveal;
        `);
      };
    }
  });
}

async function detail(ctx: Ctx, name: string, draws: number, triangles: number) {
  const model = await loadGLB(ctx.base + 'models/' + name + '.glb', plaza(ctx) ? 120000 : 12000);
  if (model) {
    const usage = cost(model.scene);
    if (usage.triangles > 0 && usage.triangles <= triangles && usage.draws <= draws) return model.scene;
    disposeWorld(model.scene, new Set());
  }
}

async function prop(ctx: Ctx, name: string, fallback: typeof logHouse, draws: number, triangles: number) {
  return await detail(ctx, name, draws, triangles) ?? fallback(ctx);
}

export async function createEnvironment(ctx: Ctx): Promise<SceneModule> {
  await openPlaza(ctx);
  const quick = plaza(ctx);
  const [maps, pine, cabin, gifts, atlas] = await Promise.all([
    landscape(ctx), quick ? null : loadGLB(`${ctx.base}models/pine.glb`),
    quick ? logHouse(ctx) : prop(ctx, 'cabin', logHouse, 6, 15000),
    quick ? parcels(ctx) : prop(ctx, 'gifts', parcels, 8, 30000),
    texture(ctx, 'pack', false, true).catch(() => null),
  ]);
  const group = new THREE.Group();
  candlelight(ctx, cabin);
  const framing = THREE.MathUtils.smoothstep(ctx.camera.aspect, .52, 1.34);
  const house = fit(cabin, THREE.MathUtils.lerp(4.7, 6.4, framing));
  house.position.set(THREE.MathUtils.lerp(-4.08, 1.8, framing), -.04, -21);
  house.rotation.y = THREE.MathUtils.lerp(.08, -.16, framing);
  const presents = fit(gifts, BASE_RADIUS * 1.84, TRUNK_HEIGHT - .024);
  lightParcels(ctx, presents);
  const shadow = parcelShadow(presents);
  const sites = pineSites(ctx.quality.tier, house.position);
  const { reflection, direction, light } = sky(ctx, group, maps);
  const plume = smoke(ctx, maps, chimneyOutlet(house));
  function batch(root: THREE.Group) {
    const parts: THREE.Mesh[] = [];
    root.traverseVisible(child => {
      if (child instanceof THREE.Mesh && child.geometry.index && child.material instanceof THREE.MeshStandardMaterial)
        parts.push(child);
    });
    if (parts.length > 1 && parts.every(part => part.parent === parts[0].parent)) {
      const packed = enamel(parts);
      packed.frustumCulled = true;
      parts[0].parent!.add(packed);
    }
  }
  batch(gifts);
  batch(cabin);
  plume.scale.setScalar(THREE.MathUtils.lerp(.74, 1, framing));
  group.add(house, presents, plume, mist(ctx, maps, direction),
    snowfield(ctx, maps, sites, house, shadow));
  const updateForest = await forest(ctx, group, sites, pine?.scene);
  let disposed = false;
  if (quick) afterOpening(ctx, async () => {
    for (const target of [presents, house]) {
      if (disposed) return;
      const lodge = target === house;
      const model = lodge ? await detail(ctx, 'cabin', 6, 15000) : await detail(ctx, 'gifts', 8, 30000);
      if (!model) continue;
      if (disposed) { disposeWorld(model, new Set()); return; }
      if (lodge) candlelight(ctx, model);
      const next = lodge ? fit(model, THREE.MathUtils.lerp(4.7, 6.4, framing))
        : fit(model, BASE_RADIUS * 1.84, TRUNK_HEIGHT - .024);
      if (!lodge) lightParcels(ctx, next);
      disposeWorld(target, new Set());
      target.clear();
      target.scale.copy(next.scale);
      if (!lodge) {
        target.position.copy(next.position);
        target.rotation.copy(next.rotation);
      }
      target.add(model);
      if (lodge) plume.position.copy(chimneyOutlet(target));
      batch(model);
    }
  });
  const restoreStreets = dressStreets(ctx, atlas);
  const cycle = weather(ctx, group, light);

  const { scene } = ctx;
  const previous = { fog: scene.fog, environment: scene.environment, intensity: scene.environmentIntensity, map: ctx.envMap };
  const fog = new THREE.Fog('#1b3762', 12, 50);
  scene.fog = fog;
  ctx.envMap = scene.environment = reflection.texture;
  scene.environmentIntensity = .59;
  return {
    name: 'environment', object: group,
    update() {
      cycle.update();
      updateForest();
    },
    dispose() {
      disposed = true;
      cycle.dispose();
      if (scene.fog === fog) scene.fog = previous.fog;
      if (ctx.envMap === reflection.texture) ctx.envMap = previous.map;
      if (scene.environment === reflection.texture) {
        scene.environment = previous.environment;
        scene.environmentIntensity = previous.intensity;
      }
      restoreStreets();
      group.removeFromParent();
      disposeWorld(group, new Set([...Object.values(maps), shadow]));
      reflection.dispose();
    },
  };
}
