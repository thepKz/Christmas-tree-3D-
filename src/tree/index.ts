import { textures as plazaTextures } from '../render/plaza.ts';
import { streetView } from '../render/mobileTier.ts';
import * as THREE from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { clipSurface } from '../render/ranges';
import { foldedSprig, needles } from './foliage';
import { grow } from './growth';
import { BASE_RADIUS, radiusAt, TREE_HEIGHT, TREE_SCALE, TRUNK_HEIGHT } from './profile';
import { firMaterial } from './shading';
import { treeSkirt } from './skirt';

function spring(ctx: Ctx, tree: THREE.Group) {
  const contacts = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0));
  const shedding = new THREE.Vector4(0, 0, 0, 0);
  const times = new Float64Array(4).fill(-1);
  const strengths = new Float32Array(4);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const local = new THREE.Vector3();
  let next = 0;
  function touch(event: Event) {
    const { point, strength } = (event as CustomEvent<BusEvents['tree:touch']>).detail;
    if (!(strength > 0) || reduced?.matches) return;
    tree.worldToLocal(local.copy(point));
    contacts[next].set(local.x, local.y, local.z, 0);
    strengths[next] = Math.min(strength, 1);
    times[next] = ctx.uniforms.uTime.value;
    next = (next + 1) % contacts.length;
  }
  ctx.bus.addEventListener('tree:touch', touch);
  return {
    uniforms: { uFirTouch: { value: contacts }, uFirShed: { value: shedding } },
    update() {
      for (let slot = 0; slot < contacts.length; slot++) {
        if (times[slot] < 0) continue;
        const age = ctx.uniforms.uTime.value - times[slot];
        const force = strengths[slot] * (1 - THREE.MathUtils.smoothstep(age, 0.38, 0.6));
        contacts[slot].w = force * Math.exp(-6.8 * age) * Math.sin(25 * age);
        shedding.setComponent(slot, force * THREE.MathUtils.smoothstep(age, 0, 0.09));
        if (age >= 0.6) times[slot] = -1;
      }
    },
    dispose: () => ctx.bus.removeEventListener('tree:touch', touch),
  };
}

function registerSkirt(world: Ctx['world']) {
  const radius = BASE_RADIUS + 0.14;
  const trunk = world.colliders.find(item => item.tag === 'tree' && item.kind === 'circle' && !item.x && !item.z);
  if (trunk?.kind === 'circle') {
    const previous = trunk.r;
    trunk.r = radius;
    return () => { trunk.r = previous; };
  }
  world.addCircle(0, 0, radius, TREE_HEIGHT, 'tree');
  const collider = world.colliders[world.colliders.length - 1];
  return () => {
    const index = world.colliders.indexOf(collider);
    if (index !== -1) world.colliders.splice(index, 1);
  };
}

export async function createTree(ctx: Ctx): Promise<SceneModule> {
  const tier = ctx.quality.tier;
  const loader = plazaTextures(ctx).setPath(`${ctx.base}textures/tree/`);
  const maps = ['bark.webp', 'bark-n.webp', 'fir.webp', 'balsam.webp', 'velvet.webp']
    .map(file => loader.loadAsync(file));
  const snowMap = loader.loadAsync('rime.webp').catch(() => null);
  const { wood, snow, sprays, shoots, tufts, lining, mantle } = grow(tier, ctx.config.memories.length);
  const [bark, normal, atlas, balsam, velvet] = await Promise.all(maps);
  const rime = await snowMap;
  bark.colorSpace = atlas.colorSpace = balsam.colorSpace = velvet.colorSpace = THREE.SRGBColorSpace;
  for (const map of [bark, normal, balsam]) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  atlas.anisotropy = [1, 2, 4][tier];
  if (rime) {
    rime.colorSpace = THREE.SRGBColorSpace;
    rime.anisotropy = atlas.anisotropy;
  }
  const tree = new THREE.Group();
  tree.scale.setScalar(TREE_SCALE);
  const motion = spring(ctx, tree);
  const timber = firMaterial(ctx, motion.uniforms, {
    map: bark, normalMap: normal, normalScale: new THREE.Vector2(0.73, 0.73),
  });
  const powder = firMaterial(ctx, motion.uniforms, { color: '#e3eefb', roughness: 0.96 });
  powder.defines = { ...powder.defines, FIR_SNOW: 1 };
  const foliage = { side: THREE.DoubleSide, envMapIntensity: ctx.scene.environmentIntensity * 0.26 } as const;
  const leaves = firMaterial(ctx, motion.uniforms, { ...foliage, map: atlas, alphaTest: 0.335 });
  const tips = firMaterial(ctx, motion.uniforms, foliage);
  const lace = firMaterial(ctx, motion.uniforms, { ...foliage, map: rime ?? atlas, alphaTest: 0.32 });
  lace.defines = { ...lace.defines, FIR_NEEDLES: 1, FIR_MANTLE: 1 };
  const closeUp = mantle.mesh(foldedSprig(tier, false, !!rime), lace);
  closeUp.name = 'Snow-laden tips';
  const heart = firMaterial(ctx, motion.uniforms, { map: balsam, envMapIntensity: 0.035 });
  leaves.defines = { ...leaves.defines, FIR_NEEDLES: 1 };
  tips.defines = { ...tips.defines, FIR_NEEDLES: 1 };
  heart.defines = { ...heart.defines, FIR_HEART: 1 };
  const skirt = treeSkirt(ctx, velvet);
  skirt.scale.set(0.76, 0.62, 0.76);
  const filaments = tufts.mesh(needles(tier), tips);
  const mainSprays = sprays.mesh(foldedSprig(tier, false), leaves);
  const fineSprays = shoots.mesh(foldedSprig(tier, true), leaves);
  const meshes = [
    new THREE.Mesh(wood.geometry(), timber),
    new THREE.Mesh(snow.geometry(), powder),
    filaments,
    mainSprays,
    fineSprays,
    new THREE.Mesh(lining.geometry(), heart),
    skirt,
    closeUp,
  ];
  clipSurface(meshes[0], .15);
  clipSurface(meshes[1], .15);
  tree.add(...meshes);
  const unregister = registerSkirt(ctx.world);
  return {
    name: 'tree', object: tree,
    update() {
      motion.update();
      const eye = ctx.camera?.position;
      if (!eye) return;
      const height = THREE.MathUtils.clamp(eye.y, TRUNK_HEIGHT, TREE_HEIGHT);
      const distance = Math.hypot(eye.x, eye.z) - radiusAt(height);
      closeUp.visible = distance < 7.6 && Math.abs(eye.y - height) < 6.5;
      const wide = streetView(ctx);
      fineSprays.visible = tier !== 1 || !wide || distance < 12;
      filaments.visible = distance < (wide ? 5.5 : 9.5) && Math.abs(eye.y - height) < 9;
    },
    dispose() {
      unregister();
      motion.dispose();
      for (const mesh of meshes) {
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        mesh.geometry.dispose();
      }
      lace.dispose();
      rime?.dispose();
      for (const material of [timber, powder, leaves, tips, heart, skirt.material]) material.dispose();
      for (const texture of [bark, normal, atlas, balsam, velvet]) texture.dispose();
    },
  };
}
