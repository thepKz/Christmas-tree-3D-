import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function pairs(page,output,menuTap) {
  assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight,__ctx.quality.tier]),[667,375,1]);
  const ready = page.locator('.wardrobe[open] .wardrobe-apply:enabled');
  for (const style of ['snow','lantern','star']) {
    for (const who of ['her','him']) {
      if (await page.evaluate(()=>__ctx.player.character)!==who) await menuTap(`[data-role="${who}"]`);
      await page.waitForFunction(role=>__ctx.player.character===role &&
        __ctx.scene.getObjectByName(role+'Body')?.skeleton,who);
      await menuTap('.wardrobe-trigger');
      await page.locator(`[data-slot="outfit"][data-value="${style}"]`).tap();
      await ready.waitFor();
      await page.waitForFunction(label=>__ctx.scene.getObjectByName(label),'wardrobe:'+who+'-'+style);
      if (who==='him') {
        await page.evaluate(async()=>{
          for (let frame=0;frame<8;frame++) await new Promise(requestAnimationFrame);
        });
        await page.screenshot({path:`${output}/${style}-ui.png`,scale:'css'});
      }
      await ready.tap();
    }
    await page.screenshot({path:`${output}/${style}-hud.png`,scale:'css'});
    await page.waitForFunction(style=>['her','him'].every(role=>{
      const {scene,camera} = __ctx;
      const body = scene.getObjectByName(role+'Body');
      if (!scene.getObjectByName(`wardrobe:${role}-${style}`)?.visible) return false;
      const level = name=>body.skeleton.getBoneByName(name).getWorldPosition(camera.position.clone()).y;
      return Math.max(level('leftHand'),level('rightHand'))<level('hips')+.03;
    }),style);
    const frames = await page.evaluate(()=>{
      const {renderer,scene,camera} = __ctx;
      const actors = ['her','him'].map(role=>scene.getObjectByName(role+'Body').parent.parent);
      const poses = actors.map(actor=>({position:actor.position.clone(),rotation:actor.rotation.clone()}));
      const origin = poses[0].position.clone().lerp(poses[1].position,.5);
      const lens = camera.clone();
      const canvas = document.createElement('canvas');
      canvas.width = 667;
      canvas.height = 375;
      lens.aspect = canvas.width/canvas.height;
      lens.fov = 32;
      lens.zoom = 1;
      lens.updateProjectionMatrix();
      const frames = {};
      try {
        for (const [name,angle,distance] of [['0',0,3.57],['45',45,3.57],['180',180,3.57],['detail',18,1.68]]) {
          const yaw = poses[1].rotation.y+angle*Math.PI/180;
          actors.forEach((actor,index)=>{
            const offset = (index-.5)*1.22;
            actor.position.copy(origin);
            actor.position.x += Math.cos(yaw)*offset;
            actor.position.z -= Math.sin(yaw)*offset;
            actor.rotation.y = poses[1].rotation.y;
          });
          const focus = name==='detail' ? actors[1].position.clone() : origin.clone();
          focus.y += name==='detail'?1.127:.9;
          lens.position.set(Math.sin(yaw),.025,Math.cos(yaw)).multiplyScalar(distance).add(focus);
          lens.lookAt(focus);
          renderer.clear();
          renderer.render(scene,lens);
          canvas.getContext('2d').drawImage(renderer.domElement,0,0,667,375);
          frames[name] = canvas.toDataURL('image/png').split(',')[1];
        }
      } finally {
        actors.forEach((actor,index)=>{
          actor.position.copy(poses[index].position);
          actor.rotation.copy(poses[index].rotation);
          actor.updateMatrixWorld(true);
        });
      }
      return frames;
    });
    for (const [name,data] of Object.entries(frames)) writeFileSync(`${output}/${style}-${name}.png`,Buffer.from(data,'base64'));
    assert.equal(await page.evaluate(()=>__ctx.quality.tier),1);
    console.log(style,'both equipped; HUD, UI, 0, 45, 180, detail');
  }
}
