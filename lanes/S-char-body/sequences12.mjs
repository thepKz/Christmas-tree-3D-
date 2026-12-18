import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

export async function sequences(page,output,menuTap) {
  const errors = [];
  page.on('console',message=>{ if (/shader error|not valid/i.test(message.text())) errors.push(message.text()); });
  for (const who of ['her','him']) {
    if (who==='him') await menuTap('[data-role=him]');
    await page.waitForFunction(name=>__ctx.player.character===name && __ctx.scene.getObjectByName('wardrobe:'+name+'-winter'),who);
    await page.screenshot({path:output+'/'+who+'-hud.png',scale:'css'});
    if (output.includes('/r14/')) {
      const { study } = await import('./lights14.mjs');
      await page.waitForFunction(name=>__ctx.scene.getObjectByName(name+'Body').material.uniforms.catchlight.value>.95,who);
      await study(page,output,who);
      if (output.includes('/r14/tier')) continue;
    }
    const result = await page.evaluate(async ({role,portrait})=>{
      const {scene,camera,renderer,player,uniforms,quality} = __ctx;
      const body = scene.getObjectByName(role+'Body');
      const actor = body.parent.parent;
      const silk = body.material.fragmentShader.includes('float cool = pow');
      const layers = [];
      actor.traverse(mesh=>{
        if (mesh.geometry === body.geometry) layers.push([mesh.name,mesh.material.defines.INK ?? 0,
          mesh.material.fragmentShader.includes('if (kind == 4) discard;')]);
      });
      const partner = scene.getObjectByName(role==='her'?'himBody':'herBody').parent.parent;
      const lens = camera.clone(), frame = document.createElement('canvas');
      frame.width=667;
      frame.height=375;
      lens.aspect=667/375;
      lens.fov=32;
      lens.zoom=1;
      lens.updateProjectionMatrix();
      const images = {}, log = [];
      const bones = ['hair_left_2','hair_side_left_2','scarf_back_2','coat_tail_left_2'].map(name=>body.skeleton.getBoneByName(name));
      const snap = (label,angle=2.62,close=false)=>{
        const focus = actor.position.clone();
        if (close) body.skeleton.getBoneByName('head').getWorldPosition(focus);
        focus.y+=close ? .092 : role==='her' ? 1.225 : 1.31;
        const yaw = close ? angle : actor.rotation.y+angle;
        lens.position.set(Math.sin(yaw),.02,Math.cos(yaw));
        if (close) lens.position.applyQuaternion(body.skeleton.getBoneByName('head').getWorldQuaternion(camera.quaternion.clone()));
        lens.position.multiplyScalar(close ? .69 : 2.12).add(focus);
        lens.lookAt(focus);
        const visible=partner.visible;
        partner.visible=false;
        const original = camera.clone();
        camera.copy(lens);
        renderer.setRenderTarget(null);
        renderer.clear();
        try { renderer.render(scene,camera); }
        finally { partner.visible=visible; camera.copy(original); }
        frame.getContext('2d').clearRect(0,0,667,375);
        frame.getContext('2d').drawImage(renderer.domElement,0,0,667,375);
        images[label]=frame.toDataURL('image/png').split(',')[1];
        log.push({label,tier:quality.tier,state:player.anim,height:actor.position.y,yaw:actor.rotation.y,wind:uniforms.uWind.value,
          joints:bones.map(bone=>bone.position.toArray().map(value=>Math.round(value*10000)/10))});
      };
      const tick = ()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const key = (code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      const until = async (condition,limit=120)=>{
        for(let count=0;count<limit;count++) {
          await tick();
          if (condition()) return;
        }
        throw Error(JSON.stringify([role,player.anim,actor.rotation.y,log.at(-1)]));
      };
      const sample = async (label,step,angle=2.62)=>{
        for (let index=0;index<3;index++) {
          if(index) for(let count=0;count<step;count++) await tick();
          snap(label+index,angle);
        }
      };
      for(const angle of [0,30,60,90]) {
        await tick();
        if (portrait) await until(()=>body.material.uniforms.catchlight.value>.95);
        snap('face'+angle,angle*Math.PI/180,true);
      }
      key('KeyW',true);
      await until(()=>player.anim==='walk');
      await tick();
      await sample('walk',5);
      key('ShiftLeft',true);
      await until(()=>player.anim==='run');
      await sample('run',5);
      const start = actor.rotation.y;
      key('KeyW',false);
      const pivot = portrait ? 'KeyQ' : 'KeyS';
      key(pivot,true);
      for (const [index,target] of [0,1.18,3.131].entries()) {
        if(target) await until(()=>Math.abs(actor.rotation.y-start)>=target);
        snap('turn'+index,2.88+start-actor.rotation.y);
      }
      key(pivot,false);
      key('ShiftLeft',false);
      key('Space',true);
      await until(()=>player.anim==='start' || player.anim==='air');
      key('Space',false);
      snap('jump0');
      await until(()=>player.anim==='air' && player.velocity.y<.5);
      snap('jump1');
      await until(()=>player.anim==='land');
      snap('jump2');
      if (portrait) {
        document.querySelector('[data-role=home]').click();
        await until(()=>player.anim==='idle');
      }
      const wind=uniforms.uWind;
      const descriptor=Object.getOwnPropertyDescriptor(wind,'value');
      let force=0;
      Object.defineProperty(wind,'value',{get:()=>force,set:()=>{},configurable:true});
      try {
        for(const [index,value] of [0,1,0].entries()) {
          force=value;
          for(let count=0;count<24;count++) await tick();
          snap('gust'+index,Math.PI);
        }
      } finally { Object.defineProperty(wind,'value',descriptor); }
      return {images,log,tier:quality.tier,silk,layers,masked:body.material.defines.HAIR_LOCKS!==1 && body.material.fragmentShader.includes('.a < .44'),
        layout:body.material.defines.HAIR_LOCKS,
        body:body.geometry.index.count/3,outfit:scene.getObjectByName('wardrobe:'+role+'-winter').geometry.index.count/3};
    },{role:who,portrait:/[/]r1[4-8][/]/.test(output)});
    const {images,...summary} = result;
    for(const [name,image] of Object.entries(images)) writeFileSync(output+'/'+who+'-'+name+'.png',Buffer.from(image,'base64'));
    writeFileSync(output+'/'+who+'.json',JSON.stringify(summary,null,2));
    const turn = summary.log.filter(row=>row.label.startsWith('turn'));
    console.log(who,summary.tier,summary.body,summary.outfit,summary.masked,summary.log.map(row=>row.state).join(' '),
      'turn',Math.abs(turn[2].yaw-turn[0].yaw)*180/Math.PI);
    assert.equal(summary.masked,!/[/]r1[5-8][/]/.test(output));
    if (/[/]r1[78][/]/.test(output)) assert.equal(summary.layout,1);
    assert(summary.log.every(row=>row.tier===summary.tier));
    if (output.endsWith('/r13/game') || output.endsWith('/r14/game')) {
      assert(summary.silk);
      assert(summary.layers.every(([,ink,skip])=>!ink || skip));
    }
    assert(Math.abs(turn[2].yaw-turn[0].yaw)>3.13);
    assert.deepEqual(summary.log.slice(4,10).map(row=>row.state),['walk','walk','walk','run','run','run']);
  }
  assert.deepEqual(errors,[]);
}
