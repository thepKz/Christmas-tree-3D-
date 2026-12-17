import assert from 'node:assert/strict';
import { enter, hud, run, shot, startWalk } from '../../tests/e2e/harness.mjs';
import { production } from '../../tests/e2e/production.mjs';

const tap = (page, selector) => page.locator(selector).tap();
const next = '.noel-talk[open] .noel-next';
const exit = '.noel-ride[open] button';
const together = page => page.locator('.gs-room[data-together]').waitFor({state:'attached'});

async function board(page) {
  await hud(page, '[data-role=home]');
  await page.waitForTimeout(650);
  await page.keyboard.down('a');
  await page.keyboard.down('w');
  await page.waitForFunction(() => __ctx.player.position.x < -3.27);
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  await tap(page, '.winter-prompt[data-kind=santa]');
  for (const label of ['Tiếp','Tiếp','Nhận quà','Lên xe']) {
    await page.locator('.noel-talk[open]').getByText(label, {exact:true}).tap();
  }
  await page.locator(exit).waitFor();
}

async function journey(open, data, url) {
  const her = await open(667,375), him = await open(667,375);
  const both = action => Promise.all([her,him].map(action));
  await both(async page => {
    page.setDefaultTimeout(15000);
    await page.goto(url, {waitUntil:'domcontentloaded',timeout:45000});
    await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
    await enter(page, {mobile:true});
    await startWalk(page);
    await page.waitForFunction(() => !!__ctx.scene.getObjectByName('Xe trượt tuyết'));
  });
  if (await him.evaluate(() => __ctx.player.character !== 'him')) await hud(him,'[data-role=him]');
  await both(together);
  data.frames = {};
  async function record(name, riding, gifts) {
    await her.waitForTimeout(350);
    const frames = data.frames[name] = await both(page => page.evaluate(() => {
      const { scene, uniforms, player, world } = __ctx;
      const flying = !!document.querySelector('.noel-ride[open]');
      const round = value => +value.toFixed(3);
      const coach = scene.getObjectByName('Xe trượt tuyết');
      return { role:player.character, riding:flying,
        age:flying ? round(uniforms.uTime.value-scene.getObjectByName('Ánh sao').material.uniforms.birth.value) : null,
        wagon:coach.position.toArray().map(round), items:scene.getObjectByName('santa').userData.inventory.length,
        blocks:world.colliders.filter(item => item.tag==='santa').length,
        poses:['her','him'].map(role => {
          const body = scene.getObjectByName('character').getObjectByName(role);
          const height = bone => round(body.getObjectByName(bone).matrixWorld.elements[13]);
          return {role,up:round(body.matrixWorld.elements[5]),head:height('head'),foot:height('leftFoot')};
        }) };
    }));
    console.log(name, JSON.stringify(frames));
    await both((page,index) => shot(page,'y5-'+name+(index ? '-him' : '')));
    assert.deepEqual(frames.map(frame => frame.role),['her','him']);
    assert.deepEqual(frames.map(frame => frame.riding),riding);
    assert.deepEqual(frames.map(frame => frame.items),gifts);
    for (const frame of frames) {
      assert.equal(frame.blocks,frame.riding ? 0 : 12);
      if (!frame.riding) assert(frame.poses.every(pose => pose.up > .99 && pose.head > pose.foot));
    }
    if (riding.every(Boolean)) assert(Math.abs(frames[0].age-frames[1].age) < .5);
  }
  await board(her);
  const invitation = him.locator('.noel-talk[open]').getByText('Lên xe',{exact:true});
  await invitation.waitFor({timeout:4500});
  await him.waitForTimeout(3000);
  await invitation.tap();
  await record('late',[true,true],[1,0]);
  for (const second of [22,32,37]) {
    await her.waitForFunction(age => __ctx.uniforms.uTime.value >=
      __ctx.scene.getObjectByName('Ánh sao').material.uniforms.birth.value+age, second, {timeout:45000});
    await record('at'+second,[true,true],[1,0]);
  }
  await him.context().setOffline(true);
  await him.waitForFunction(() => !navigator.onLine);
  await record('offline',[true,true],[1,0]);
  await tap(him,exit);
  await record('early',[true,false],[1,0]);
  await tap(her,exit);
  await record('home',[false,false],[1,0]);
  data.checks.push('late join, offline, independent exits');
  await him.context().setOffline(false);
  await both(together);
  await board(him);
  await her.locator(next).waitFor({timeout:4500});
  await record('reverse',[false,true],[1,1]);
  await tap(him,exit);
  await her.locator(next).waitFor({state:'hidden',timeout:4500});
  await record('withdraw',[false,false],[1,1]);
  data.checks.push('reverse invitation withdrawn');
  await both(page => hud(page,'[data-role=home]'));
  await tap(her,'.qs-together');
  await tap(her,'.qs-arc [data-action=more]');
  await tap(her,'.qs-menu [data-action=carry]');
  await tap(him,'.qs-yes');
  await both(page => page.locator('.qs-stop').waitFor());
  await her.waitForTimeout(1250);
  await record('carry',[false,false],[1,1]);
  await tap(her,'.qs-stop');
  await both(page => page.locator('.qs-together').waitFor());
  await record('released',[false,false],[1,1]);
  data.checks.push('carry and release');
}

await production((url,args) => run({ 'r7-y5': (open,data) => journey(open,data,url) }, {twoBrowsers:true,args}));
