import { mkdirSync, existsSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const raw = 'assets-src/MO-model', destination = 'public/textures/MO-model';
mkdirSync(raw, {recursive:true});
mkdirSync(destination, {recursive:true});
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
async function paint(path) {
  const root = (await io.read(path)).getRoot();
  const [texture] = root.listTextures();
  return sharp(texture.getImage());
}

const detail = `${destination}/cashmere.webp`;
if (existsSync(`${raw}/cashmere.png`)) {
  await sharp(`${raw}/cashmere.png`).resize(512,512).greyscale().webp({quality:89}).toFile(detail);
}
const weave = await sharp(detail).greyscale().raw().toBuffer();
const average = weave.reduce((sum,value) => sum + value,0)/weave.length;
for (const who of ['her','him']) {
  const base = `public/characters/${who}`;
  const face = await paint(`${base}/face.glb`);
  await face.png().toFile(`${raw}/${who}.png`);
  const cloth = await paint(`${base}/${who}.glb`);
  const {data,info} = await cloth.removeAlpha().raw().toBuffer({resolveWithObject:true});
  if (info.width !== 1024 || info.height !== 1024 || info.channels !== 3) throw Error('Unexpected winter atlas');
  for (let row=0; row<512; row++) for (let col=0; col<512; col++) {
    const gain = 1 + (weave[row*512+col]-average)/290;
    const offset = (row*1024+col)*3;
    for (let channel=offset; channel<offset+3; channel++) data[channel] = Math.min(255,Math.round(data[channel]*gain));
  }
  const result = await sharp(data,{raw:info}).webp({quality:87}).toFile(`${destination}/${who}.webp`);
  console.log(who, result.width, result.height, result.size, 'bytes');
}
