import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

export async function study(page,output,who) {
  const {images,log} = await page.evaluate(role=>{
    const {scene,camera,renderer} = __ctx;
    const body = scene.getObjectByName(role+'Body'), root = body.parent;
    const head = body.skeleton.getBoneByName('head');
    const rotation = head.getWorldQuaternion(camera.quaternion.clone());
    const centre = head.getWorldPosition(camera.position.clone());
    centre.y += .092;
    const light = body.material.uniforms;
    const original = camera.clone(), clear = renderer.getClearColor(light.glow.value.clone());
    const alpha = renderer.getClearAlpha(), target = renderer.getRenderTarget();
    const frame = document.createElement('canvas');
    frame.width = 667;
    frame.height = 375;
    const context = frame.getContext('2d',{willReadFrequently:true});
    const images = {}, log = [], restore = [];
    const source = body.material.fragmentShader;
    let rig;
    const relight = ()=>{
      const [moon,colour,watts,offset] = rig;
      const local = camera.position.clone().fromArray(offset);
      const strength = .16*watts/(1+local.lengthSq());
      const bias = Math.min(3,strength*3.6)/Math.max(.12,moon);
      const key = light.headLight.value.set(-.54,.71,.63).normalize().addScaledVector(local.normalize(),bias).normalize();
      light.glow.value.set(colour).multiplyScalar(strength);
      light.keyColor.value.set('#bdd6ff').lerp(clear.clone().set(colour),bias/(1+bias));
      light.warmDir.value.copy(local).applyQuaternion(rotation);
      light.lightDir.value.copy(key).applyQuaternion(rotation);
      light.faceLight.value.set(Math.atan2(Math.abs(key.x),key.z)/Math.PI,Number(key.x<0));
    };
    root.traverse(mesh=>{
      if (mesh.material?.uniforms?.lightDir!==light.lightDir) return;
      const originalHook = mesh.onBeforeRender;
      mesh.onBeforeRender = function(...args) { originalHook.apply(this,args); relight(); };
      restore.push(()=>{ mesh.onBeforeRender=originalHook; });
    });
    function render() {
      renderer.clear();
      renderer.render(root,camera);
      context.drawImage(renderer.domElement,0,0,667,375);
    }
    function capture(label,angle,distance,drop=0) {
      const radians = angle*Math.PI/180, focus = centre.clone();
      focus.y-=drop;
      camera.fov = 40;
      camera.zoom = 1;
      camera.aspect = 667/375;
      camera.position.set(Math.sin(radians),.018,Math.cos(radians)).applyQuaternion(rotation).multiplyScalar(distance).add(focus);
      camera.lookAt(focus);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      const previous = {...renderer.info.render};
      render();
      images[label]=frame.toDataURL().split(',')[1];
      const {autoReset,render:stats} = renderer.info;
      const calls = stats.calls-(autoReset ? 0 : previous.calls);
      const triangles = stats.triangles-(autoReset ? 0 : previous.triangles);
      const entry = {label,calls,triangles,play:light.play.value,glow:light.glow.value.getHexString()};
      log.push(entry);
      if (role!=='him' || label.startsWith('studio')) return;
      const rgb = context.getImageData(0,0,667,375).data;
      body.material.fragmentShader=source.replace('#include <colorspace_fragment>',
        '#include <colorspace_fragment>\n if (kind == 4) gl_FragColor = vec4(0.,1.,0.,1.);');
      body.material.needsUpdate=true;
      render();
      body.material.fragmentShader=source;
      body.material.needsUpdate=true;
      const mask=context.getImageData(0,0,667,375).data;
      const pixels=[];
      for (let index=0;index<mask.length;index+=4) {
        if (mask[index+1]>249 && mask[index]<6 && mask[index+2]<6) pixels.push(Array.from(rgb.subarray(index,index+3)));
      }
      entry.count=pixels.length;
      const percentile=(channel,quantile)=>pixels.map(pixel=>pixel[channel]).sort((left,right)=>left-right)[Math.floor(pixels.length*quantile)];
      entry.median=[0,1,2].map(channel=>percentile(channel,.5));
      entry.p95=[0,1,2].map(channel=>percentile(channel,.95));
    }
    try {
      renderer.setRenderTarget(null);
      renderer.setClearColor('#3b5071',1);
      rig=[1.28,'#ffe5d2',2,[-.85,.65,1.2]];
      for (const angle of [0,30,45,60,75,90,135,180,-45,-60,-75,-90]) {
        const long = role==='her' && (angle===135 || angle===180);
        capture('studio'+angle,angle,long ? 1.16 : .55,long ? .21 : 0);
      }
      if (role==='him') {
        for(const [label,sourceLight] of Object.entries({moon:[1.28,'#ffffff',0,[0,1,0]],
          lamp:[.46,'#ffce95',4.45,[.64,.55,.68]],fire:[.09,'#ff862d',1.2,[.36,-.56,.44]]})) {
          rig=sourceLight;
          capture(label+'-close',60,.55);
          for(const angle of [0,60,150]) capture(label+angle,angle,4.76,.65);
        }
      }
    } finally {
      for(const reset of restore) reset();
      renderer.setClearColor(clear,alpha);
      renderer.setRenderTarget(target);
      camera.copy(original);
      body.material.fragmentShader=source;
    }
    return {images,log};
  },who);
  for(const [name,image] of Object.entries(images)) writeFileSync(`${output}/${who}-${name}.png`,Buffer.from(image,'base64'));
  writeFileSync(`${output}/${who}-study.json`,JSON.stringify(log,null,2));
  console.log(who,'studio draws',log[0].calls,'triangles',log[0].triangles);
  for(const row of log.filter(row=>row.count!==undefined)) {
    console.log(row.label,row.count,row.median.join('/'),row.p95.join('/'),row.play.toFixed(2),row.glow);
    assert(row.count>70);
    if (!output.endsWith('/before')) {
      const [red,green,blue]=row.median;
      assert(Math.max(red,green)<40 && blue<55 && blue>Math.max(red,green)+3,row.label+' ink');
      assert(row.p95[2]>row.p95[0]+5,row.label+' sheen');
    }
  }
}
