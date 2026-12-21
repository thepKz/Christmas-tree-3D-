const sharp=require('sharp');const fs=require('fs');
const [,,dir,w]=process.argv;const fl=fs.readdirSync(dir).filter(f=>f.endsWith(`-${w}.jpg`)).sort().filter((_,i)=>i%2===0).slice(0,25);
(async()=>{const tw=240,th=Math.round(tw*(w==='844'?390/844:9/16));const cols=5;
const comps=await Promise.all(fl.map(async(f,i)=>({input:await sharp(dir+'/'+f).resize(tw,th).toBuffer(),left:(i%cols)*tw,top:Math.floor(i/cols)*th})));
await sharp({create:{width:cols*tw,height:Math.ceil(fl.length/cols)*th,channels:3,background:'#000'}}).composite(comps).jpeg().toFile(dir+`/sheet-${w}.jpg`);})();
