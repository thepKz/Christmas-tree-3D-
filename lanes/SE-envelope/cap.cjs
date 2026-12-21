const {chromium}=require(require.resolve('playwright',{paths:['C:/Users/Admin/Desktop/JOB/christmas-tree/lanes/G-story']}));
const [,, out, w, h, port]=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const p=await (await b.newContext({viewport:{width:+w,height:+h},recordVideo:out.includes('after')&&w==='844'?{dir:out+'/vid',size:{width:+w,height:+h}}:undefined})).newPage();
 await p.addInitScript(()=>{window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});});
 await p.goto(`http://localhost:${port}/?debug=1`);
 await p.waitForSelector('.gs-start:not([disabled])',{timeout:60000});
 await p.waitForFunction(()=>document.documentElement.dataset.ready==='1',null,{timeout:90000});await p.waitForTimeout(1500);
 const pw=await p.$('.gs-lock input'); 
 if(pw&&await pw.isVisible()){console.log('PASSCODE REQUIRED');}
 const t0=await p.evaluate(()=>performance.now());
 await p.click('.gs-start');
 const shots=[];
 for(let i=0;i<40;i++){await p.screenshot({path:`${out}/f${String(i).padStart(2,'0')}-${w}.jpg`,type:'jpeg',quality:60});await p.waitForTimeout(60);}
 console.log(JSON.stringify(await p.evaluate(t=>window.__lt.map(([s,d])=>[s-Math.round(t),d]),t0)));
 await b.close();
})();
