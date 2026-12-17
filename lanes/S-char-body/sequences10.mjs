import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function sequences(page,output,menuTap) {
  await page.waitForFunction(()=>__ctx.scene.getObjectByName('wardrobe:her-winter'));
  await page.evaluate(()=>{
    const {scene,camera,renderer} = __ctx;
    const frame = document.createElement('canvas');
    frame.width=667;
    frame.height=375;
    window.capture = (who,angle,high,range,pair=false)=>{
      const actor = scene.getObjectByName(who+'Body').parent.parent;
      const partner = scene.getObjectByName(who==='her'?'himBody':'herBody').parent.parent;
      const lens = camera.clone();
      const focus = actor.position.clone();
      if (pair) focus.lerp(partner.position,.5);
      focus.y += high;
      lens.aspect=667/375;
      lens.fov=32;
      lens.zoom=1;
      lens.updateProjectionMatrix();
      const yaw = actor.rotation.y + angle*Math.PI/180;
      lens.position.set(Math.sin(yaw),.022,Math.cos(yaw)).multiplyScalar(range).add(focus);
      lens.lookAt(focus);
      const visible = partner.visible;
      if (!pair) partner.visible=false;
      try { renderer.render(scene,lens); }
      finally { partner.visible=visible; }
      frame.getContext('2d').drawImage(renderer.domElement,0,0,667,375);
      return frame.toDataURL('image/png').split(',')[1];
    };
  });
  const save = (name,frames)=>{
    for (const [index,frame] of frames.entries()) writeFileSync(`${output}/${name}-${index}.png`,Buffer.from(frame,'base64'));
  };
  const shot = async who=>{
    await page.waitForFunction(role=>__ctx.player.character===role,who);
    await page.screenshot({path:`${output}/${who}-hud.png`,scale:'css'});
    const sequence = await page.evaluate(async role=>{
      const {scene,player} = __ctx;
      const skeleton = scene.getObjectByName(role+'Body').skeleton;
      const record = [], frames=[];
      const snap = ()=>{
        frames.push(window.capture(role,131,role==='her' ? 1.11 : 1.17,2.77));
        const positions = ['coat_tail_left_2','scarf_back_2','hair_left_2'].map(name=>skeleton.getBoneByName(name).position.toArray().map(value=>+value.toFixed(5)));
        record.push([player.anim,player.position.z,...positions]);
      };
      const tick = ()=>new Promise(resolve=>requestAnimationFrame(resolve));
      snap();
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));
      for (let index=0;index<22;index++) {
        await tick();
        if (index===5 || index===18) snap();
      }
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));
      for (let index=0;index<36;index++) await tick();
      snap();
      return {record,frames};
    },who);
    save(who+'-walk',sequence.frames);
    console.log(who,JSON.stringify(sequence.record));
    assert(sequence.record.some(([state])=>state==='walk'));
  };
  await shot('him');
  await menuTap('[data-role=home]');
  await menuTap('[data-role=her]');
  await shot('her');
  await menuTap('[data-role=home]');
  for (const who of ['her','him']) {
    if (who==='him') await menuTap('[data-role=him]');
    const result = await page.evaluate(async role=>{
      const {scene} = __ctx;
      const skel = scene.getObjectByName(role+'Body').skeleton;
      const joint = name=>skel.getBoneByName(name);
      const head = joint('head'), left = joint('leftHand'), right = joint('rightHand');
      const images = {}, log=[];
      const height = role==='her' ? 1.356 : 1.435;
      const rotation = {scarf:role==='her'?14:-26,tree:49,warm:35,partner:-17};
      const capture = key=>window.capture(role,rotation[key],height,key==='partner'?2.58:1.74,key==='partner');
      const origin = performance.now();
      let active, last;
      while (performance.now()-origin<85000 && (active || Object.keys(images).length<4)) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const now = performance.now();
        const leftY = left.matrixWorld.elements[13], rightY = right.matrixWorld.elements[13];
        const kind = rightY>height-.32 && leftY<height-.35 ? 'scarf' :
          rightY>height-.22 && leftY>height-.22 && head.rotation.x>.13 ? 'warm' :
          head.rotation.x<-.12 ? 'tree' : head.rotation.y>.25 ? 'partner' : null;
        if (kind && !images[kind] && !active) {
          active = kind;
          images[kind] = [capture(kind)];
          last = now;
        } else if (active && now-last>(images[active].length===1 ? 350 : 1020)) {
          images[active].push(capture(active));
          last = now;
          if (images[active].length===3) active=null;
        } else continue;
        log.push([kind,Math.round(now-origin),...[leftY,rightY,head.rotation.x,head.rotation.y].map(value=>+value.toFixed(3))]);
      }
      return {images,log};
    },who);
    console.log(who,JSON.stringify(result.log));
    for (const [name,frames] of Object.entries(result.images)) save(who+'-'+name,frames);
    assert.deepEqual(Object.keys(result.images).sort(),['partner','scarf','tree','warm']);
  }
}
