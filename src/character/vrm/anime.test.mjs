import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { Mesh, PlaneGeometry, Vector3 } from 'three';
import { context, parseVrm, totals } from '../../../tools/vrm/runtime.mjs';
import { portraitMap, toonRamps } from './animeMaps.ts';

const { fitsVrmBudget } = await import('./index.ts');

test('portrait masks: opposite cheeks, clear lips, distinct fringes and coloured ramps', () => {
  const coat = portraitMap(true).image.data;
  const hoodie = portraitMap(false).image.data;
  const offset = (column, row) => (row * 192 + column) * 2;
  assert.ok(coat[offset(55, 90)] > coat[offset(137, 90)]);
  assert.equal(coat[offset(96, 122) + 1], 0);
  assert.equal(hoodie[offset(96, 44) + 1], 255);
  assert.notDeepEqual(hoodie, coat);
  const ramp = toonRamps().image.data;
  for (const start of [0, 256, 512]) {
    assert.ok(ramp[start] < ramp[start + 252]);
    assert.notEqual(ramp[start], ramp[start + 2]);
  }
});

for (const who of ['her', 'him']) {
  test('screen-space ink and close/far VRoid budget: ' + who, async () => {
    const file = await readFile(new URL('../../../public/characters/vrm/' + who + '.vrm', import.meta.url));
    for (const tier of [0, 1, 2]) {
      const ctx = context(tier);
      ctx.renderer = { getDrawingBufferSize: size => size.set(667, 375) };
      ctx.camera.position.z = 11;
      const rig = await parseVrm(new Uint8Array(file).buffer, who, ctx);
      assert.equal(totals(rig.root).calls, tier === 0 ? 3 : 5);
      const [cloth, bodyInk] = rig.root.getObjectByName('Body').material;
      const [face, jaw] = rig.root.getObjectByName('Face').material;
      const head = rig.root.getObjectByName('J_Bip_C_Head');
      const chest = rig.root.getObjectByName('J_Bip_C_UpperChest') ?? rig.bones.spine;
      function sample(distance) {
        ctx.camera.position.copy(rig.bones.head.getWorldPosition(new Vector3())).z += distance;
        rig.update(1 / 30);
        return totals(rig.root);
      }
      assert.ok(fitsVrmBudget(rig));
      assert.equal(face.uniforms.portraitFrame.value, head.matrixWorld);
      assert.equal(face.uniforms.celRamp.value, cloth.uniforms.celRamp.value);
      assert.match(jaw.vertexShader, /gl_Position.xy \+= inkStep/);
      assert.match(jaw.fragmentShader, /discard;/);
      if (who === 'him') assert.equal(bodyInk.uniforms.hemSwing, cloth.uniforms.hemSwing);
      const close = sample(1);
      assert.equal(close.calls, 5);
      assert.ok(close.triangles > 25000 && close.triangles + 2 <= 46000);
      const thick = jaw.uniforms.inkStep.value.y;
      assert.equal(sample(7.99).calls, 5);
      assert.ok(jaw.uniforms.inkStep.value.y < thick);
      assert.equal(sample(8.01).calls, tier === 0 ? 3 : 5);
      assert.deepEqual(sample(2), close);
      const wings = [new Mesh(new PlaneGeometry()), new Mesh(new PlaneGeometry())];
      for (const wing of wings) wing.name = 'wardrobe:gold';
      chest.add(...wings);
      assert.equal(totals(rig.root).calls, 6);
      assert.ok(bodyInk.visible && !jaw.visible);
      chest.remove(...wings);
      assert.deepEqual(totals(rig.root), close);
      let released = false;
      face.uniforms.portraitMap.value.addEventListener('dispose', () => { released = true; });
      rig.dispose();
      assert.ok(released);
    }
  });
}
