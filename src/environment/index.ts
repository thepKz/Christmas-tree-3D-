import * as THREE from 'three';
import { loadGLB } from '../core/gltf';
import { BASE_RADIUS, TRUNK_HEIGHT } from '../tree/profile';
import type { Ctx, SceneModule } from '../types';
import { disposeWorld, landscape } from './assets';
import { mist, parcelShadow, pineSites, smoke, snowfield } from './clearing';
import { cost, forest } from './forest';
import { logHouse, parcels } from './props';
import { sky } from './sky';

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
        material.emissive.set('#ffc373');
        material.emissiveIntensity = 4.8;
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

async function prop(ctx: Ctx, name: string, fallback: typeof logHouse, draws: number, triangles: number) {
  const model = await loadGLB(`${ctx.base}models/${name}.glb`);
  if (model) {
    const usage = cost(model.scene);
    if (usage.triangles > 0 && usage.triangles <= triangles && usage.draws <= draws) return model.scene;
    disposeWorld(model.scene, new Set());
  }
  return fallback(ctx);
}

export async function createEnvironment(ctx: Ctx): Promise<SceneModule> {
  const [maps, pine, cabin, gifts] = await Promise.all([
    landscape(ctx), loadGLB(`${ctx.base}models/pine.glb`),
    prop(ctx, 'cabin', logHouse, 6, 15000), prop(ctx, 'gifts', parcels, 8, 30000),
  ]);
  const group = new THREE.Group();
  const house = fit(cabin, 6.4);
  house.position.set(ctx.camera.aspect < .8 ? 5.5 : 8.6, -.04, -21);
  house.rotation.y = -.39;
  const presents = fit(gifts, BASE_RADIUS * 1.84, TRUNK_HEIGHT - .024);
  lightParcels(ctx, presents);
  const shadow = parcelShadow(presents);
  const sites = pineSites(ctx.quality.tier, house.position);
  const reflection = sky(ctx, group, maps);
  group.add(house, presents, smoke(ctx, maps, chimneyOutlet(house)), mist(ctx, maps),
    snowfield(ctx, maps, sites, house.position, shadow));
  await forest(ctx, group, sites, pine?.scene);

  const { scene } = ctx;
  const previous = { fog: scene.fog, environment: scene.environment, intensity: scene.environmentIntensity, map: ctx.envMap };
  const fog = new THREE.Fog('#344e71', 12, 55);
  scene.fog = fog;
  ctx.envMap = scene.environment = reflection.texture;
  scene.environmentIntensity = .59;
  return {
    name: 'environment', object: group,
    dispose() {
      if (scene.fog === fog) scene.fog = previous.fog;
      if (ctx.envMap === reflection.texture) ctx.envMap = previous.map;
      if (scene.environment === reflection.texture) {
        scene.environment = previous.environment;
        scene.environmentIntensity = previous.intensity;
      }
      group.removeFromParent();
      disposeWorld(group, new Set([...Object.values(maps), shadow]));
      reflection.dispose();
    },
  };
}
