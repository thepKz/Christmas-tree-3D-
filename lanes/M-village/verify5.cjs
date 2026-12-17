const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const output = process.env.SHOTS || 'lanes/M-village/shots';
const dist = path.resolve('dist');
async function visit(browser,width,height,tier) {
  const mobile = width < 1000;
  const page = await browser.newPage({ viewport:{width,height}, hasTouch:mobile, isMobile:mobile, deviceScaleFactor:width===667?2:1, serviceWorkers:'block' });
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(/\[boot\]|GL_INVALID|WebGLProgram:|CONTEXT_LOST|\[gltf\] failed/.test(msg.text()))errors.push(msg.text().slice(0,300))});
  page.setDefaultTimeout(12000);
  await page.route('**/*',async route=>{
    const url = new URL(route.request().url());
    if(url.origin !== 'http://127.0.0.1:7845') return route.abort();
    const file = path.resolve(dist,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)) return route.fulfill({status:404,body:''});
    const contentType = file.endsWith('.glb') ? 'model/gltf-binary' : undefined;
    if(route.request().method()==='HEAD') return route.fulfill({contentType,body:''});
    return route.fulfill({path:file,contentType});
  });
  const snap = async name=>{
    await page.mouse.move(0,0);
    return page.screenshot({type:'jpeg',quality:91,path:`${output}/${width}-${name}.jpg`});
  };
  try {
    await page.goto('http://127.0.0.1:7845/?debug=1&tier='+tier,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='1',null,{timeout:50000});
    console.log('ready',await page.evaluate(()=>{
      const ctx=window.__ctx, gl=ctx.renderer.getContext();
      window.houseEvents=[];
      window.gpuSamples=[];
      const get=gl.getQueryParameter.bind(gl);
      gl.getQueryParameter=(query,parameter)=>{
        const value=get(query,parameter);
        if (parameter===gl.QUERY_RESULT && typeof value==='number') gpuSamples.push(value/1e6);
        return value;
      };
      for(const event of ['world:enter','world:exit']) ctx.bus.addEventListener(event,evt=>houseEvents.push(event+evt.detail.house));
      return [ctx.quality.tier,ctx.config.memories.length,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),!!ctx.config.passcode];
    }),errors);
    await page.locator('.gs-start').click();
    if(mobile) await page.getByRole('button',{name:'Để sau'}).click({timeout:20000});
    if(width===667) {
      await page.locator('.gs-walk').waitFor();
      await page.waitForTimeout(380);
      await snap('tier'+tier+'-houses');
      const result=await page.evaluate(async()=>{
        const {scene,camera,renderer,quality}=__ctx;
        const visible=scene.getObjectByName('village').children.filter(node=>node.visible && node.name.startsWith('house_'));
        const houses=visible.map(node=>[node.name,node.count]);
        const angle=camera.position.toArray().map(value=>+value.toFixed(2));
        gpuSamples.length=0;
        for(let index=0;index<100;index++) await new Promise(resolve=>requestAnimationFrame(resolve));
        const samples=gpuSamples.slice().sort((first,second)=>first-second);
        return {angle,houses,tier:quality.tier,dpr:renderer.getPixelRatio(),scale:quality.scale,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
          gpuSamples:samples.length,gpuMedian:samples[Math.floor(samples.length*.5)],gpuP95:samples[Math.floor(samples.length*.95)]};
      });
      console.log('PLAZA',JSON.stringify(result));
      assert.ok(result.houses.filter(([name])=>name.endsWith('/glb')).length>=4 && result.houses.every(([name])=>name.includes('/glb')));
      assert.deepEqual(errors,[]);
      return;
    }
    await page.locator('.gs-walk').click({timeout:22000});
    await page.waitForFunction(()=>__ctx.player?.active);
    await page.evaluate(()=>{
      window.exterior=[...__ctx.world.colliders];
      window.terrain=__ctx.world.groundHeight;
    });
    if(!mobile) await page.locator('.walk-switch [data-role=him]').click();
    const inspect = async (house,inside)=>{
      const result=await page.evaluate(({house,inside})=>{
        const ctx=window.__ctx;
        const prompt=document.querySelector('.village-door');
        const box=prompt.getBoundingClientRect();
        const overlaps=[...document.querySelectorAll('button,.walk-zone,.walk-keys')].filter(node=>{
          if (node===prompt) return false;
          const rect=node.getBoundingClientRect();
          return rect.width && rect.height && rect.left<box.right && rect.right>box.left && rect.top<box.bottom && rect.bottom>box.top;
        }).map(node=>node.className);
        const onScreen=box.left>innerWidth*.54 && box.right<=innerWidth && box.top>innerHeight*.5 && box.bottom<=innerHeight;
        const free=ctx.world.resolve(ctx.player.position.x,ctx.player.position.z,ctx.player.position.y,.276);
        return {house,inside,overlaps,onScreen,label:prompt.ariaLabel,empty:!prompt.innerText.trim(),
          delta:Math.hypot(free.x-ctx.player.position.x,free.z-ctx.player.position.z),
          box:[box.x,box.y,box.width,box.height]};
      },{house,inside});
      assert.ok(!result.overlaps.length && result.onScreen && result.empty && result.delta<.001,JSON.stringify(result));
      assert.ok(result.label.startsWith(inside?'Ra ':'Vào '));
      return result.box;
    };
    const measure=house=>page.evaluate(async house=>{
      const {scene,world,renderer,camera,player,quality}=window.__ctx;
      const root=scene.getObjectByName('interior_'+house);
      const totals={calls:0,triangles:0,prints:0,hearth:false};
      root.traverseVisible(node=>{
        if(!node.isMesh) return;
        totals.calls++;
        totals.triangles+=(node.geometry.index?.count ?? node.geometry.attributes.position.count)/3*(node.isInstancedMesh?node.count:1);
        if(node.name==='memory-print') totals.prints++;
        if(node.name==='hearth-sparks') totals.hearth=!!node.material.uniforms.flames.value?.image;
      });
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const samples=[];
      gpuSamples.length=0;
      let previous=await frame();
      for(let index=0;index<90;index++) {
        const now=await frame();
        samples.push(now-previous);
        previous=now;
      }
      const mean=samples.reduce((sum,value)=>sum+value,0)/samples.length;
      samples.sort((a,b)=>a-b);
      const lead=scene.getObjectByName('character').getObjectByName(player.character);
      const gpu=gpuSamples.slice().sort((first,second)=>first-second);
      return {width:innerWidth,house,tier:quality.tier,scale:quality.scale,avatar:player.character,visible:lead.visible,
        gpuCount:gpu.length,gpuMedian:gpu[Math.floor(gpu.length*.5)],gpuP95:gpu[Math.floor(gpu.length*.95)],
        glb:!root.getObjectByName('handmade'),colliders:world.colliders.length,...totals,frame:renderer.info.render,
        fps:+(1000/mean).toFixed(1),mean:+mean.toFixed(2),p95:+samples[85].toFixed(2),slow:samples.filter(value=>value>50).length,
        fov:camera.fov,error:renderer.getContext().getError()};
    },house);
    const stress=async (house,inward)=>{
      await orbit(inward+Math.PI,1.03);
      if(mobile) await page.locator('.walk-jump').tap(); else await page.keyboard.press('Space');
      const bounds=await page.evaluate(async house=>{
        const {player,camera,scene}=window.__ctx;
        const root=scene.getObjectByName('interior_'+house);
        const height=root.getObjectByName('spawn_in').getWorldPosition(root.position.clone()).y;
        let apex=0,eye=0;
        const end=performance.now()+750;
        while(performance.now()<end) {
          await new Promise(resolve=>requestAnimationFrame(resolve));
          apex=Math.max(apex,player.position.y-height);
          eye=Math.max(eye,camera.position.y-height);
        }
        return {apex:+apex.toFixed(3),eye:+eye.toFixed(3)};
      },house);
      assert.ok(bounds.apex>.5 && bounds.eye<=2.281,JSON.stringify(bounds));
      return bounds;
    };
    const orbit = async (yaw,pitch=.177)=>{
      const delta = await page.evaluate(({yaw,pitch})=>{
        const {camera} = __ctx;
        const view=camera.getWorldDirection(camera.position.clone());
        const angle=Math.atan2(view.x,view.z)-yaw;
        return [Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))/.0054),Math.round((-Math.asin(view.y)-pitch)/.0045)];
      },{yaw,pitch});
      const startX=Math.round(width*.57),startY=Math.round(height*.39);
      await page.mouse.move(startX,startY);
      await page.mouse.down();
      await page.mouse.move(startX+delta[0],startY+delta[1],{steps:4});
      await page.mouse.up();
      await page.waitForTimeout(390);
    };
    const interact = async inside=>{
      const prompt=page.locator('.village-door');
      await prompt.waitFor();
      if(mobile) await prompt.tap(); else await page.keyboard.press('e');
      await page.waitForFunction(inside=>document.querySelector('.village-curtain').hidden && __ctx.scene.getObjectByName('village').visible!==inside,inside);
      await page.waitForTimeout(190);
    };
    for (const [house,east,south,bearing] of [['01',6.14,17.83,19],['04',18.07,-6.22,109],['07',-5.90,-17.12,199]]) {
      const yaw=bearing*Math.PI/180;
      const inward=Math.round(yaw/(Math.PI/2))*Math.PI/2;
      await page.evaluate(({east,south,yaw})=>{
        const {player,world}=__ctx;
        const across=east-.72*Math.sin(yaw),along=south-.72*Math.cos(yaw);
        player.position.set(across,world.groundHeight(across,along),along);
        player.velocity.setScalar(0);
      },{east,south,yaw});
      await page.waitForTimeout(270);
      await orbit(yaw);
      await page.keyboard.down('w');
      await page.waitForFunction(()=>!document.querySelector('.village-door').hidden,null,{timeout:3000});
      await page.keyboard.up('w');
      await page.waitForTimeout(280);
      const porch=await inspect(house,false);
      await snap(house+'-porch');
      await interact(true);
      await page.waitForFunction(house=>__ctx.scene.getObjectByName('interior_'+house)?.getObjectsByProperty('name','memory-print').length===2,house);
      await snap(house+'-entry');
      await orbit(inward+1.15,.095);
      await snap(house+'-side');
      const stats=await measure(house);
      console.log('MEASURE',JSON.stringify(stats));
      assert.ok(stats.glb && stats.prints===2 && stats.hearth && stats.frame.points===0 && stats.error===0 && stats.visible && stats.fov===60);
      assert.ok(stats.calls<=40 && stats.triangles<=200000);
      await orbit(inward,house==='04' ? .21 : .095);
      await snap(house+'-room');
      if (!mobile) {
        const [across,deep,angle] = house==='01'?[0,-.58,0]:house==='04'?[-1.41,.03,1.055]:[-.35,-.66,1.093];
        const offset=async (across,deep)=>page.evaluate(({house,across,deep})=>{
          const {scene,player}=window.__ctx;
          const room=scene.getObjectByName('interior_'+house);
          const here=room.getObjectByName('spawn_in').getWorldPosition(room.position.clone());
          if(across!==null) room.localToWorld(here.set(across,0,deep));
          player.position.copy(here);
          player.velocity.setScalar(0);
        },{house,across,deep});
        await page.mouse.move(width*.62,height*.45);
        await page.mouse.wheel(0,-1360);
        await offset(across,deep);
        await page.waitForTimeout(340);
        await orbit(inward+angle,.264);
        await snap(house+'-fire');
        await offset(null,null);
        await page.mouse.move(width*.62,height*.45);
        await page.mouse.wheel(0,1260);
        await page.waitForTimeout(400);
      }
      await orbit(inward+Math.PI,.09);
      await snap(house+'-door');
      const bounds=await stress(house,inward);
      await orbit(inward+Math.PI,.085);
      await page.keyboard.down('w');
      await page.waitForFunction(()=>!document.querySelector('.village-door').hidden,null,{timeout:3000});
      await page.keyboard.up('w');
      await page.waitForTimeout(260);
      const threshold=await inspect(house,true);
      await snap(house+'-threshold');
      await interact(false);
      const result=await page.evaluate(()=>{
        const {world,camera,scene,player}=__ctx;
        const restored=world.groundHeight===terrain && world.colliders.length===exterior.length && world.colliders.every((node,index)=>node===exterior[index]);
        return {restored,fov:camera.fov,events:houseEvents.slice(-2),visible:scene.getObjectByName('village').visible,position:player.position.toArray().map(value=>+value.toFixed(2))};
      });
      console.log('CHECK',JSON.stringify({width,house,porch,threshold,...bounds,...result}));
      assert.deepEqual(result.events,['world:enterhouse_'+house,'world:exithouse_'+house]);
      assert.ok(result.restored && result.visible && result.fov===43);
      await snap(house+'-exit');
    }
    assert.deepEqual(errors,[]);
  } catch (error) {
    console.log(errors,await page.evaluate(()=>[document.body.innerText.slice(-120),window.__ctx?.player?.position,window.__ctx?.camera.position]));

    throw error;
  } finally { await page.close(); }
}
module.exports=async browser=>{
  await visit(browser,667,375,1);
  await visit(browser,667,375,0);
  await visit(browser,844,390,1);
  await visit(browser,1366,768,2);
};

if(require.main===module) {
  const {chromium}=require('playwright');
  (async()=>{
    const browser=await chromium.launch({executablePath:process.env.PW_EXE,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
    try { await module.exports(browser); } finally { await browser.close(); }
  })().catch(error=>{console.error(error);process.exitCode=1;});
}
