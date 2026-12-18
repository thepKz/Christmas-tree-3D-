import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Group, Scene, Vector3 } from 'three';
import { context, parseVrm, totals } from '../../tools/vrm/runtime.mjs';
import { PoseGroup, shareSkinPalettes } from '../render/skinPalettes.ts';

const cast = await import('./couple.ts');
const { stage } = await import('./stage.ts');
const { skeleton } = await import('../character/rig.ts');
const { passenger } = await import('../santa/passengers.ts');
const point = (root, bone) => root.getObjectByName(bone).getWorldPosition(new Vector3());

for (const tier of [0, 1, 2]) {
  test('finale: live VRoid pose, blink, lighting and hand contact on tier ' + tier, async run => {
    const ctx = context(tier);
    ctx.scene = new Scene();
    ctx.camera.aspect = 844 / 390;
    ctx.camera.position.set(0, 4, 15);
    ctx.renderer = { getDrawingBufferSize: size => size.set(844, 390) };
    const group = new Group();
    group.name = 'character';
    group.visible = false;
    ctx.scene.add(group);
    const pair = [];
    for (const name of ['her', 'him']) {
      const body = new PoseGroup();
      body.name = name;
      body.rotation.y = name === 'her' ? Math.PI : -Math.PI;
      body.position.set(1, 0, 7);
      group.add(body);
      const bytes = await readFile(new URL('../../public/characters/vrm/' + name + '.vrm', import.meta.url));
      const rig = await parseVrm(new Uint8Array(bytes).buffer, name, ctx);
      run.after(() => rig.dispose());
      if (!tier) shareSkinPalettes(rig.root, body);
      body.add(rig.root);
      body.updateMatrixWorld(true);
      body.held = tier === 0;
      const face = rig.root.getObjectByName('Face');
      const hand = 'J_Bip_' + (name === 'her' ? 'R_' : 'L_');
      pair.push({ body, rig, face, hand, original: body.rotation.clone() });
    }
    const film = stage(ctx, new Vector3(0, 0, -1), cast);
    function frame(time) {
      ctx.uniforms.uTime.value = time;
      film.update(time, false);
      ctx.scene.updateMatrixWorld(true);
    }
    if (tier === 1) {
      const { body, rig } = pair[0];
      const placeholder = skeleton(true).hips;
      body.remove(rig.root).add(placeholder);
      frame(10);
      body.remove(placeholder).add(rig.root);
    }
    frame(12);
    const wide = totals(group);
    let gap = 0, closest = Infinity;
    const blinks = new Set();
    for (let tick = 450; tick < 675; tick++) {
      frame(tick / 30);
      const palms = pair.map(({ body, face, hand }) => {
        assert.ok(body.visible && !body.held);
        assert.ok(face.material[1].visible && face.material[1].uniforms.inkStep.value.y > 0);
        if (face.morphTargetInfluences[13] > .99) blinks.add(body.name);
        for (const side of ['L', 'R']) {
          const prefix = 'J_Bip_' + side + '_';
          const arm = point(body, prefix + 'LowerArm').sub(point(body, prefix + 'UpperArm'));
          assert.ok(-arm.normalize().y > Math.sin(25 * Math.PI / 180), body.name + ' T-pose at ' + tick);
        }
        return point(body, hand + 'Hand').lerp(point(body, hand + 'Middle1'), .5);
      });
      const distance = palms[0].distanceTo(palms[1]);
      gap = Math.max(gap, distance);
      closest = Math.min(closest, distance);
    }
    run.diagnostic(JSON.stringify({ tier, wide, close: totals(group), closest, gap }));
    assert.deepEqual(blinks, new Set(['her', 'him']));
    assert.ok(closest > .01 && gap < .075);
    film.dispose();
    assert.equal(group.visible, false);
    const wagon = new Group();
    ctx.scene.add(wagon);
    for (const { body, rig, original } of pair) {
      assert.deepEqual(body.rotation.toArray(), original.toArray());
      assert.deepEqual(body.position.toArray(), [1, 0, 7]);
      assert.equal(body.held, tier === 0);
      assert.deepEqual(rig.expression.toArray(), [0, 0, 0, 0]);
      const rider = passenger(body, wagon, body.name === 'her' ? -1 : 1);
      rider.show(37);
      assert.ok(Math.abs(point(body, 'J_Bip_L_LowerLeg').y - point(body, 'J_Bip_L_UpperLeg').y) < .05);
      rider.dispose();
      assert.equal(body.held, tier === 0);
      assert.deepEqual(body.position.toArray(), [1, 0, 7]);
    }
  });
}
