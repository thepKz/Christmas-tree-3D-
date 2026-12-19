import { fileURLToPath } from 'node:url';
import { Vector3 } from 'three';
import sharp from 'sharp';

const width = 844, height = 390, scale = 3;
const cols = width*scale, rows = height*scale;
const light = new Vector3(-.45,.83,.43).normalize();
const clamp = value=>Math.max(0,Math.min(255,value));

export function surface(mesh,camera,depth,pixels) {
  const geometry = mesh.geometry;
  const {uv,position} = geometry.attributes;
  const indices = geometry.index.array;
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const map = material.map?.image;
  const vertex = index => mesh.getVertexPosition(index,new Vector3()).applyMatrix4(mesh.matrixWorld);
  const vertices = Array.from({length:position.count},(_,index)=>vertex(index));
  const screens = vertices.map(world=>{
    const point = world.clone().project(camera);
    point.x = (1+point.x)*cols*.5;
    point.y = (1-point.y)*rows*.5;
    return point;
  });
  const normal = new Vector3(), edge = new Vector3();
  for (let offset=0;offset<indices.length;offset+=3) {
    const first = indices[offset], second = indices[offset+1], third = indices[offset+2];
    const one = screens[first], two = screens[second], three = screens[third];
    const left = Math.max(0,Math.ceil(Math.min(one.x,two.x,three.x)));
    const right = Math.min(cols-1,Math.floor(Math.max(one.x,two.x,three.x)));
    const top = Math.max(0,Math.ceil(Math.min(one.y,two.y,three.y)));
    const bottom = Math.min(rows-1,Math.floor(Math.max(one.y,two.y,three.y)));
    const across = two.x-one.x, up = two.y-one.y, side = three.x-one.x, down = three.y-one.y;
    const area = across*down-side*up;
    if (Math.abs(area)<1e-6) continue;
    normal.subVectors(vertices[second],vertices[first]).cross(edge.subVectors(vertices[third],vertices[first])).normalize();
    const brightness = .81 + .26*normal.dot(light) + .15*(1-Math.abs(normal.z));
    for (let row=top;row<=bottom;row++) for (let col=left;col<=right;col++) {
      const beta = ((col-one.x)*down-(row-one.y)*side)/area;
      const gamma = ((row-one.y)*across-(col-one.x)*up)/area;
      const alpha = 1-beta-gamma;
      if (Math.min(alpha,beta,gamma)<-1e-6) continue;
      const index = row*cols+col;
      const distance = alpha*one.z+beta*two.z+gamma*three.z;
      if (distance >= depth[index] || distance < -1) continue;
      let color = [192,39,50];
      if (map?.data && uv) {
        const texel = (axis,size) => Math.min(size-1,Math.max(0,Math.floor(size*(
          alpha*uv.getComponent(first,axis)+beta*uv.getComponent(second,axis)+gamma*uv.getComponent(third,axis)))));
        const start = 4*(texel(0,map.width)+map.width*texel(1,map.height));
        if (map.data[start+3]<100) continue;
        color = map.data.subarray(start,start+3);
      }
      depth[index] = distance;
      for(let channel=0;channel<3;channel++) pixels[4*index+channel] = clamp(color[channel]*brightness);
      pixels[4*index+3] = 255;
    }
  }
}

export function frame({scene,camera,player,uniforms},label) {
  const depth = new Float64Array(cols*rows).fill(1), pixels = Buffer.alloc(rows*cols*4);
  const cast = scene.getObjectByName('character');
  cast.traverseVisible(mesh=>{if(mesh.isSkinnedMesh) surface(mesh,camera,depth,pixels);});
  const floor = (east,north) => {
    const pixel = new Vector3(east,0,north).project(camera);
    return [(1+pixel.x)*width*.5,(1-pixel.y)*height*.5];
  };
  const grid = [], shadows = [];
  const center = Math.floor(player.position.z);
  for (let index=-9;index<=9;index++) {
    grid.push('<path d="M'+floor(index,center-24)+' L'+floor(index,center+2)+'"/>');
    if(index<=2) grid.push('<path d="M'+floor(-10,center+index)+' L'+floor(10,center+index)+'"/>');
  }
  for(const role of ['her','him']) {
    const body = cast.getObjectByName(role);
    if(!body.visible) continue;
    const [east,north] = floor(body.position.x,body.position.z);
    shadows.push('<ellipse cx="'+east+'" cy="'+north+'" rx="43" ry="11" fill="url(#shade)"/>');
  }
  const speed = Math.hypot(player.velocity.x,player.velocity.z).toFixed(2);
  const stamp = uniforms.uTime.value.toFixed(3);
  const yaw = Math.round(player.yaw*180/Math.PI);
  const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="844" height="390">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#09152c"/><stop offset=".5" stop-color="#2d4967"/><stop offset="1" stop-color="#101f36"/></linearGradient>
    <radialGradient id="shade"><stop stop-color="#020715" stop-opacity=".85"/><stop offset="1" stop-color="#020715" stop-opacity="0"/></radialGradient></defs>
    <rect width="844" height="390" fill="url(#sky)"/>
    <g fill="none" stroke="#adcce6" stroke-width=".65" opacity=".22">${grid.join('')}</g>${shadows.join('')}
    <g font-family="Arial" fill="#fff2d7"><text x="28" y="43" font-size="23" font-weight="bold">${label}</text>
    <text x="28" y="66" fill="#efcc96" font-size="15">${stamp} s</text>
    <text x="816" y="43" text-anchor="end" font-size="19">${speed} m/s　${yaw}°</text>
    <text x="816" y="66" text-anchor="end" font-size="15" fill="#cbdcec">Độ cao ${player.position.y.toFixed(2)} m</text>
    <text x="28" y="365" font-size="13" fill="#aec9db">VRM / CPU　844 × 390</text></g>
    <rect x=".5" y=".5" width="843" height="389" fill="none" stroke="#526780"/></svg>`);
  return sharp(pixels,{raw:{width:cols,height:rows,channels:4}}).resize(width,height).png().toBuffer()
    .then(input=>sharp(backdrop).composite([{input}]).png().toBuffer());
}

export async function save(frames,filename='feel-844.png') {
  const shots = await Promise.all(frames);
  const output = fileURLToPath(new URL(filename,import.meta.url));
  await sharp({create:{width:2*width,height:2*height,channels:3,background:'#0b1930'}})
    .composite(shots.map((input,index)=>({input,left:index%2*width,top:Math.floor(index/2)*height})))
    .png().toFile(output);
}
