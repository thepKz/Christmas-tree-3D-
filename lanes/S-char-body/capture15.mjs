import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

function silhouettes(role) {
  const {scene,camera}=__ctx;
  const body=scene.getObjectByName(role+'Body');
  const {index,attributes:{_surface,position}}=body.geometry;
  const center=body.skeleton.getBoneByName('head').getWorldPosition(camera.position.clone());
  const inverse=body.skeleton.getBoneByName('head').getWorldQuaternion(camera.quaternion.clone()).invert();
  const points=Array.from({length:position.count},(_,slot)=>_surface.getX(slot)===4 ?
    body.getVertexPosition(slot,camera.position.clone()).applyMatrix4(body.matrixWorld).sub(center).applyQuaternion(inverse) : null);
  const canvas=document.createElement('canvas');
  canvas.width=600;
  canvas.height=role==='her'?960:600;
  const ctx=canvas.getContext('2d');
  return [0,90,180].map(angle=>{
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,600,canvas.height);
    const flat=points.map(point=>point && [angle===90 ? -point.z : angle===0 ? point.x : -point.x, -point.y]);
    const limits=[0,1].map(axis=>{
      const values=flat.filter(Boolean).map(pair=>pair[axis]);
      return [Math.min(...values),Math.max(...values)];
    });
    const scale=Math.min(...limits.map(([low,high],axis)=>((axis ? canvas.height : canvas.width)-48)/(high-low)));
    const pixels=flat.map(pair=>pair && pair.map((value,axis)=>
      (axis ? canvas.height : canvas.width)*.5+scale*(value-(limits[axis][0]+limits[axis][1])*.5)));
    ctx.fillStyle=ctx.strokeStyle='#000';
    ctx.lineWidth=.9;
    for (let offset=0;offset<index.count;offset+=3) {
      const first=pixels[index.getX(offset)];
      if (!first) continue;
      ctx.beginPath();
      ctx.moveTo(...first);
      ctx.lineTo(...pixels[index.getX(offset+1)]);
      ctx.lineTo(...pixels[index.getX(offset+2)]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return canvas.toDataURL().split(',')[1];
  });
}

export async function capture(page,output,menuTap,tier) {
  if (process.argv.includes('motion')) {
    for (const action of ['hug','kiss']) {
      await page.locator('.qs-together').waitFor({state:'visible'});
      await page.locator('.qs-together').click();
      if (action==='kiss') await page.locator('.qs-arc [data-action=more]').click();
      await page.locator('[data-action='+action+']:visible').first().click();
      await page.locator('.qs-stop').waitFor({state:'visible'});
      const start=await page.evaluate(()=>__ctx.uniforms.uTime.value);
      for (const [sample,delta] of [1.08,2.01,2.85].entries()) {
        await page.waitForFunction(time=>__ctx.uniforms.uTime.value>=time,start+delta);
        await page.screenshot({path:output+'/'+action+sample+'.png',scale:'css'});
      }
      await page.locator('.qs-stop').click();
    }
    const { sequences }=await import('./sequences12.mjs');
    await sequences(page,output,menuTap);
    return;
  }
  const errors=[];
  page.on('console',event=>{ if (/shader error|not valid/i.test(event.text())) errors.push(event.text()); });
  const view=async close=>page.evaluate(portrait=>{
    const {quality,scene,player,camera}=__ctx;
    const body=scene.getObjectByName(player.character+'Body');
    const actor=body.parent.parent, offset=camera.position.clone().sub(actor.position);
    const head=body.skeleton.getBoneByName('head');
    const forward=head.getWorldDirection(camera.position.clone());
    const heading=portrait?Math.atan2(forward.x,forward.z):actor.rotation.y;
    const angle=Math.atan2(offset.x,offset.z)-heading;
    return {tier:quality.tier, angle:Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI,
      pitch:Math.asin(forward.y)*180/Math.PI,fov:camera.fov, distance:Math.hypot(offset.x,offset.z),tris:body.geometry.index.count/3};
  },close);
  const orbit=async (degrees,close)=>{
    for (let retry=0;retry<9;retry++) {
      const {angle}=await view(close);
      const delta=(degrees-angle+540)%360-180;
      if (Math.abs(delta)<1.4) return;
      await page.evaluate(offset=>{
        const canvas=__ctx.renderer.domElement;
        const send=(name,clientX)=>canvas.dispatchEvent(new PointerEvent(name,{pointerId:700,clientX,clientY:201,button:0}));
        send('pointerdown',405);
        send('pointermove',405-offset);
        send('pointerup',405-offset);
      },delta*Math.PI/180/.0054);
      await page.evaluate(async()=>{
        const stamp=__ctx.uniforms.uTime.value;
        while (__ctx.uniforms.uTime.value-stamp<.40) await new Promise(requestAnimationFrame);
      });
    }
  };
  for (const who of ['her','him']) {
    if (who==='him') await menuTap('[data-role=him]');
    await page.waitForFunction(name=>__ctx.player.character===name &&
      __ctx.scene.getObjectByName('wardrobe:'+name+'-winter') &&
      __ctx.scene.getObjectByName(name+'Body')?.skeleton?.getBoneByName('head'),who);
    for (const close of [false,true]) {
      const mode=close?'close':'follow';
      await page.setViewportSize(close?{width:755,height:889}:{width:667,height:375});
      await page.waitForTimeout(350);
      if (!close) {
        const started=await page.evaluate(()=>__ctx.uniforms.uTime.value);
        await page.waitForFunction(start=>__ctx.uniforms.uTime.value>start+.8 && __ctx.camera.fov>59,started);
      }
      if (close) {
        await page.evaluate(()=>__ctx.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:-480})));
        await page.waitForFunction(()=>__ctx.camera.fov===43,null,{timeout:6500});
        await page.waitForTimeout(1300);
      }
      for (const degrees of [0,30,60,90,180]) {
        let info;
        for (let attempt=0;attempt<12;attempt++) {
          await orbit(-degrees,close);
          if(close) await page.waitForFunction(name=>__ctx.scene.getObjectByName(name+'Body').material.uniforms.catchlight.value>.94,who);
          info=await view(close);
          if (Math.abs((info.angle+degrees+540)%360-180)<1.5 && Math.abs(info.pitch)<7 &&
            (close ? Math.abs(info.distance-.82)<.01 : info.fov>59)) break;
          await page.waitForTimeout(420);
        }
        console.log(who, mode, degrees, JSON.stringify(info));
        assert.equal(info.tier,tier);
        assert(Math.abs((info.angle+degrees+540)%360-180)<6);
        assert(close ? info.fov===43 && Math.abs(info.distance-.82)<.025 : info.fov>58);
        await page.screenshot({path:output+'/'+who+'-'+mode+degrees+'.png',scale:'css'});
        if (close && !degrees && !process.argv.includes('before')) {
          const masks=await page.evaluate(silhouettes,who);
          masks.forEach((data,index)=>writeFileSync(output+'/'+who+'-mask'+index+'.png',Buffer.from(data,'base64')));
        }
      }
    }
    await page.evaluate(()=>__ctx.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:360})));
    await page.waitForFunction(()=>__ctx.camera.fov>58,null,{timeout:6500});
    await page.setViewportSize({width:667,height:375});
  }
  assert.deepEqual(errors,[]);
}
