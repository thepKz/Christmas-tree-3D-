import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , phase='new', sample='2'] = process.argv;
const tier = Number(sample), close = tier !== 1;
const folder = process.env.FACE_CAPTURE || 'assets-src/T-char-face/t10/';
const root = resolve(phase === 'now' ? folder+'dist-now' : 'dist');
const origin = 'http://127.0.0.1:5190';
const output = folder+phase+tier;
const browser = await chromium.launch({executablePath:process.env.QA_CHROME});
mkdirSync(output,{recursive:true});
try {
  const page = await browser.newPage({viewport:{width:667,height:375}, deviceScaleFactor:1, locale:'vi-VN', serviceWorkers:'block'});
  const press = button => button.click();
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = resolve(root,decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!file.startsWith(root+sep) || !existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  page.on('console', msg=>{ if (/shader error|not valid/i.test(msg.text())) errors.push(msg.text()); });
  await page.goto(origin+'/?debug=perf'+'&tier='+tier,{waitUntil:'domcontentloaded'});
  await page.locator('html[data-ready="1"]').waitFor({timeout:90000});
  if (await page.locator('[data-j]').isVisible()) await page.keyboard.press('Control+Shift+d');
  await press(page.locator('.gs-envelope'));
  await page.locator('.gift-story[data-phase="explore"]').waitFor({state:'attached'});
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  if (await skip.count()) await press(skip);
  await press(page.locator('.gs-walk'));
  await page.waitForFunction(()=>__ctx.player?.active);
  console.log('GL on entry', await page.evaluate(()=>__ctx.renderer.getContext().getError()));
  console.log(browser.version(),await page.evaluate(()=>[innerWidth,innerHeight,__ctx.quality.tier]));
  assert.equal(await page.evaluate(()=>__ctx.quality.tier),tier);
  async function menuTap(selector) {
    const button = page.locator(selector);
    const menu = page.locator('.winter-menu[aria-expanded=false]');
    if (!await button.isVisible() && await menu.isVisible()) await press(menu);
    await press(button);
  }
  const view=async close=>page.evaluate(portrait=>{
    const {quality,scene,player,camera}=__ctx;
    const body=scene.getObjectByName(player.character+'Body');
    const actor=body.parent.parent, offset=camera.position.clone().sub(actor.position);
    const head=body.skeleton.getBoneByName('head');
    const forward=head.getWorldDirection(camera.position.clone());
    const heading=portrait?Math.atan2(forward.x,forward.z):actor.rotation.y;
    const angle=Math.atan2(offset.x,offset.z)-heading;
    return {tier:quality.tier, angle:Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI,
      fov:camera.fov, distance:Math.hypot(offset.x,offset.z),tris:body.geometry.index.count/3};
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
    await page.waitForFunction(name=>__ctx.player.character===name && __ctx.scene.getObjectByName('wardrobe:'+name+'-winter'),who);
    const mode=close?'close':'follow';
    console.log('GL before camera', await page.evaluate(()=>__ctx.renderer.getContext().getError()));
    if (close) {
      await page.setViewportSize({width:755,height:889});
      await page.evaluate(()=>__ctx.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:-480})));
      await page.waitForFunction(()=>__ctx.camera.fov===43);
      await page.waitForTimeout(1500);
    }
    await page.evaluate(role=>{
      const {scene}=__ctx;
      const actor=scene.getObjectByName(role+'Body').parent.parent;
      const lamps=[], moons=[];
      scene.traverseVisible(obj=>{
        if(obj.isPointLight) lamps.push(obj);
        if(obj.isDirectionalLight) moons.push(obj);
      });
      if (!lamps.length || !moons.length) throw Error('light rig missing');
      const lamp=lamps[0], moon=moons.at(-1);
      const meshes=['Face','eye_over'].map(key=>actor.getObjectByName(key));
      const original=scene.onBeforeRender, after=scene.onAfterRender;
      const head=meshes[0].skeleton.getBoneByName('head');
      const {camera}=__ctx;
      const position=camera.position.clone(), rotation=camera.quaternion.clone();
      const pivot=camera.position.clone();
      let aligned=false;
      window.light='moon';
      scene.onBeforeRender=function(...args) {
        original.apply(this,args);
        if (window.turn!=null && args[2]===camera) {
          position.copy(camera.position);
          rotation.copy(camera.quaternion);
          head.getWorldQuaternion(camera.quaternion);
          camera.rotateY(-window.turn*Math.PI/180);
          head.localToWorld(pivot.set(0,.083,.045));
          camera.position.set(0,0,.774).applyQuaternion(camera.quaternion).add(pivot);
          camera.updateMatrixWorld();
          window.portraitDistance=camera.position.distanceTo(pivot);
          aligned=true;
        }
        const warm=window.light==='lamp';
        moon.intensity=warm ? .46 : 1.28;
        moon.color.set('#bdd6ff');
        lamp.color.set('#ffce95');
        lamp.position.copy(actor.position).add(lamp.position.clone().set(.89,2.04,.78));
        lamp.intensity=warm?4.45:0;
        lamp.updateMatrixWorld();
        if (!window.pose) return;
        for(const mesh of meshes) {
          const weights=mesh.morphTargetInfluences;
          weights.fill(0);
          for(const name of window.pose==='blink'?['blinkLeft','blinkRight']:[window.pose]) {
            const slot=mesh.morphTargetDictionary[name];
            if (slot!==undefined) weights[slot]=1;
          }
          mesh.material.uniforms.catchlight.value=Number(window.pose!=='blink');
        }
      };
      scene.onAfterRender=function(...args) {
        if (aligned && args[2]===camera) {
          camera.position.copy(position);
          camera.quaternion.copy(rotation);
          camera.updateMatrixWorld();
          aligned=false;
        }
        after.apply(this,args);
      };
      window.unhook=()=>{scene.onBeforeRender=original; scene.onAfterRender=after; window.pose=window.turn=null;};
    },who);
    const snap=async (label,light,degrees,pose)=>{
      const turn=close && process.env.FACE_CAPTURE ? degrees : null;
      await page.evaluate(([light,pose,turn])=>{
        window.light=light; window.pose=pose; window.turn=turn;
      },[light,pose,turn]);
      await page.waitForTimeout(130);
      for(let retry=0;retry<4;retry++) {
        await orbit(-degrees,close);
        try {
          await page.waitForFunction(({role,pose,degrees,close})=>{
            const {camera,scene}=__ctx;
            const body=scene.getObjectByName(role+'Body');
            const facing=body.skeleton.getBoneByName('head').getWorldDirection(camera.position.clone());
            const offset=camera.position.clone().sub(body.parent.parent.position);
            const angle=(Math.atan2(offset.x,offset.z)-Math.atan2(facing.x,facing.z))*180/Math.PI;
            return (!close || Math.abs(facing.y)<.16 && Math.abs((angle+degrees+540)%360-180)<5) &&
              (pose || body.material.uniforms.catchlight.value>.99);
          },{role:who,pose,degrees,close},{timeout:3600});
          break;
        } catch(error) {
          if(error.name!=='TimeoutError' || retry===3) throw error;
        }
      }
      const info=await view(close);
      const check=await page.evaluate(role=>{
        const {camera,scene,renderer}=__ctx;
        const body=scene.getObjectByName(role+'Body'), uniforms=body.material.uniforms;
        const point=body.skeleton.getBoneByName('head').localToWorld(camera.position.clone().set(0,.082,.05)).project(camera);
        return {gl:renderer.getContext().getError(),portraitDistance:window.portraitDistance,
          key:uniforms.headLight.value.toArray().map(value=>+value.toFixed(3)),
          center:[Math.round((1+point.x)*innerWidth/2),Math.round((1-point.y)*innerHeight/2)],
          eyes:body.skeleton.getBoneByName('leftEye').rotation.toArray().slice(0,2)};
      },who);
      console.log(who,mode,label,JSON.stringify({...info,...check,turn}));
      assert.equal(check.gl,0);
      assert.equal(info.tier,tier);
      if (turn!==null) assert(info.fov===43 && Math.abs(check.portraitDistance-.774)<1e-5);
      else assert(close ? info.fov===43 && Math.abs(info.distance-.82)<.025 : info.fov>58);
      await page.screenshot({path:output+'/'+who+'-'+label+'.png',scale:'css'});
      if (phase==='new' && tier===2 && light==='moon' && !pose && process.env.FACE_CAPTURE) {
        const dress = visible=>page.evaluate(([role,visible])=>{
          __ctx.scene.getObjectByName(role+'Body').visible=visible;
        },[who,visible]);
        await dress(false);
        await page.waitForTimeout(90);
        await page.screenshot({path:output+'/'+who+'-head'+degrees+'.png',scale:'css'});
        await dress(true);
      }
    };
    for(const degrees of [0,30,60,90,...(close?[]:[180])]) {
      await snap('moon'+degrees,'moon',degrees);
      if(phase==='draft') continue;
      await snap('lamp'+degrees,'lamp',degrees);
      if(!degrees && tier===2 && phase==='new') {
        for(const pose of ['neutral','smile','blink','shy','surprised']) await snap(pose,'moon',degrees,pose);
        await page.evaluate(()=>{window.pose=null;});
      }
    }
    await page.evaluate(()=>window.unhook());
    if(close) {
      await page.evaluate(()=>__ctx.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:360})));
      await page.waitForFunction(()=>__ctx.camera.fov>58);
      await page.setViewportSize({width:667,height:375});
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Page/shader errors:',errors.length);
} finally {
  await browser.close();
}
