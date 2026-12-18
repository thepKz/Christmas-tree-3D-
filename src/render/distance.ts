import * as THREE from 'three';
import { streetView, striding } from './mobileTier.ts';
import { PoseGroup } from './skinPalettes.ts';
import type { Ctx } from '../types';

const layer = 29;

function relief(ctx: Ctx, owner: THREE.Object3D, parts: THREE.Object3D[], center: THREE.Vector3,
    width: number, height: number, density: number) {
  const { scene, renderer } = ctx;
  const columns = width * density, rows = height * density;
  const atlas = new THREE.WebGLRenderTarget(columns*4,rows,{
    type:THREE.HalfFloatType, depthTexture:new THREE.DepthTexture(columns*4,rows),
    minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter,
  });
  const camera = new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,width+1);
  camera.layers.set(layer);
  const geometry = new THREE.BufferGeometry();
  geometry.setDrawRange(0,columns*rows*2);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(width,height)/2);
  const pixels = { value:0 }, stride = { value:1 };
  const paint = new THREE.ShaderMaterial({
    uniforms:{ image:{ value:atlas.texture }, distances:{ value:atlas.depthTexture }, pixels, stride,
      extent:{ value:new THREE.Vector3(width,height,width) } },
    vertexShader:`
      uniform highp sampler2D distances;
      uniform sampler2D image;
      uniform float pixels;
      uniform int stride;
      uniform vec3 extent;
      varying vec3 tint;
      void main() {
        ivec2 size = textureSize(distances,0);
        int width = size.x / 4;
        vec2 eye = -vec2(dot(modelViewMatrix[0].xyz,modelViewMatrix[3].xyz),dot(modelViewMatrix[2].xyz,modelViewMatrix[3].xyz));
        int row = gl_VertexID / (width/stride) * stride;
        int side = row < size.y ? (eye.y > 0. ? 0 : 2) : (eye.x > 0. ? 1 : 3);
        ivec2 texel = ivec2(gl_VertexID * stride % width + side*width, row % size.y);
        float depth = texelFetch(distances,texel,0).x;
        if (depth >= 1.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 1.; return; }
        vec2 sampleUV = (vec2(texel)+.5)/vec2(size)*vec2(4.,1.);
        vec2 local = fract(sampleUV) - .5;
        vec3 point = vec3(local.x,local.y,.5-depth)*extent;
        if (side == 1) point.xz = vec2(point.z,-point.x);
        if (side == 2) point.xz *= -1.;
        if (side == 3) point.xz = vec2(-point.z,point.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.);
        gl_PointSize = clamp(pixels/gl_Position.w,1.,5.);
        tint = texelFetch(image,texel,0).rgb;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main() { gl_FragColor = vec4(tint,1.); }
    `,
  });
  const proxy = new THREE.Points(geometry,paint);
  proxy.name = 'Snow globe';
  proxy.visible = false;
  proxy.position.copy(center);
  scene.add(proxy);
  let side = 0;
  function capture() {
    const target = renderer.getRenderTarget();
    const auto = scene.matrixWorldAutoUpdate;
    const lights: THREE.Object3D[] = [];
    scene.traverseVisible(node => { if (node instanceof THREE.Light) lights.push(node); });
    const selected = parts.concat(lights);
    const layers = selected.map(part => part.layers.mask);
    try {
      scene.matrixWorldAutoUpdate = false;
      for (const part of selected) part.layers.enable(layer);
      const angle = side*Math.PI/2;
      camera.position.set(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(1+width/2).add(center);
      camera.lookAt(center);
      atlas.viewport.set(side*columns,0,columns,rows);
      atlas.scissor.copy(atlas.viewport);
      atlas.scissorTest = true;
      renderer.setRenderTarget(atlas);
      if (side === 0) renderer.compile(proxy,ctx.camera,scene);
      renderer.clear();
      renderer.render(scene,camera);
      side++;
    } finally {
      renderer.setRenderTarget(target);
      selected.forEach((part,index) => { part.layers.mask = layers[index]; });
      scene.matrixWorldAutoUpdate = auto;
    }
  }
  const reset = () => { side = 0; };
  ctx.canvas.addEventListener('webglcontextrestored',reset);
  const release = () => {
    ctx.canvas.removeEventListener('webglcontextrestored',reset);
    owner.removeEventListener('removed',release);
    proxy.removeFromParent();
    geometry.dispose();
    paint.dispose();
    atlas.dispose();
  };
  owner.addEventListener('removed',release);
  return {
    proxy, capture,
    ready: () => side === 4 && proxy.parent === scene,
    show(hide: (nodes: THREE.Object3D[]) => void) {
      const spacing = .5*ctx.canvas.height*ctx.camera.projectionMatrix.elements[5]/density;
      const distance = center.distanceTo(ctx.camera.position);
      stride.value = distance > width/2 + 2*spacing ? 2 : 1;
      pixels.value = 1.45*spacing*stride.value;
      geometry.setDrawRange(0,columns*rows*2/(stride.value**2));
      proxy.visible = true;
      hide(parts);
    },
  };
}

export function distantSquare(ctx: Ctx) {
  const { scene, camera } = ctx;
  const useRelief = ctx.quality.tier === 0;
  let fir: ReturnType<typeof relief> | undefined, coach: ReturnType<typeof relief> | undefined;
  let pine: THREE.Object3D | null | undefined, santa: THREE.Object3D | undefined, wagon: THREE.Object3D | undefined;
  const detail: THREE.Object3D[] = [], sky: THREE.Object3D[] = [], hidden: THREE.Object3D[] = [];
  const view = new THREE.Vector3(), lastEye = new THREE.Vector3(Infinity,0,0);
  const ink: THREE.Material[] = [];
  let cast: THREE.Object3D | undefined;
  function omitDistantInk() {
    cast ??= scene.getObjectByName('character');
    if (!cast) return;
    for (const actor of cast.children) {
      if (!(actor instanceof PoseGroup) || !actor.visible) continue;
      if (actor.getWorldPosition(view).distanceToSquared(camera.position) < 3.2**2) continue;
      for (const mesh of actor.skins) {
        if (!Array.isArray(mesh.material)) continue;
        for (const pass of mesh.material) if (pass.visible && 'isOutline' in pass && pass.isOutline) {
          pass.visible = false;
          ink.push(pass);
        }
      }
    }
  }
  function hide(nodes: THREE.Object3D[]) {
    for (const node of nodes) if (node.layers.isEnabled(0)) {
      node.layers.disable(0);
      hidden.push(node);
    }
  }
  let movedAt = 0;
  let touchedUntil = 0;
  const touch = () => { touchedUntil = ctx.uniforms.uTime.value + 3; };
  function gather(tree: THREE.Object3D) {
    const lowSky = new Set(['Scintillation','Mây và khói','chimneys/steam','Woodsmoke']);
    if (useRelief) for (const name of ['Cánh cú đêm','Bụi vàng']) lowSky.add(name);
    const fine = new Set(['Moon shafts and ground mist','Diamond dust','Dappled snow under the tree','Braided cord']);
    if (useRelief) fine.add('halo');
    const extras = new Set(['mercury','keepsakes','satin','Braided cord','letterpress','tree/photo-hardware']);
    const parts = tree.children.filter(part => part.name !== 'Snow-laden tips');
    const streets = scene.getObjectByName('snow/streets');
    scene.traverse(node => {
      if (!(node instanceof THREE.Mesh || node instanceof THREE.Points) || !node.layers.isEnabled(0)) return;
      if (extras.has(node.name)) parts.push(node);
      if (lowSky.has(node.name) || lowSky.has(node.material.name)) sky.push(node);
      if (fine.has(node.name) || fine.has(node.material.name)) detail.push(node);
      if (node.material.name === 'Windblown powder' && streets) detail.push(node);
      if (node.name === 'Hơi tuyết và ánh nến') detail.push(node);
    });
    if (!useRelief) return;
    ctx.bus.addEventListener('tree:touch',touch);
    tree.addEventListener('removed',() => ctx.bus.removeEventListener('tree:touch',touch));
    return relief(ctx,tree,parts,new THREE.Vector3(0,4.6,0),7,10,44);
  }
  return (render: () => void) => {
    if (!ctx.player?.active || ctx.uniforms.uReveal.value < .99 || camera.position.y >= 5) return render();
    const overview = streetView(ctx);
    if (pine === undefined) {
      pine = scene.getObjectByName('Snow-laden tips')?.parent ?? null;
      if (pine) fir = gather(pine);
      santa = scene.getObjectByName('santa');
    }
    if (!pine?.parent || !pine.visible) return render();
    if (useRelief && !coach && santa?.visible && santa.children.length) {
      wagon ??= santa.getObjectByName('Xe trượt tuyết');
      if (wagon?.userData.parked) {
        wagon.updateWorldMatrix(true,false);
        const center = new THREE.Vector3(-.42,1.15,2.1).applyMatrix4(wagon.matrixWorld);
        const team: THREE.Object3D[] = [];
        wagon.traverseVisible(part => {
          if (part instanceof THREE.Line || (part instanceof THREE.Mesh && !part.material.transparent)) team.push(part);
        });
        if (team.length) coach = relief(ctx,santa,team,center,9,3,40);
      }
    }
    const parked = santa?.visible && wagon?.userData.parked && wagon.visible && wagon.parent?.visible;
    const reach = overview ? 1 : Math.max(1, .55 * camera.projectionMatrix.elements[5]);
    const radius = Math.hypot(camera.position.x,camera.position.z);
    const now = ctx.uniforms.uTime.value;
    if (lastEye.distanceToSquared(camera.position) > .025**2) {
      lastEye.copy(camera.position);
      movedAt = now;
    }
    const calm = now >= touchedUntil;
    const inspecting = !overview || (now - movedAt > .42 && !striding(ctx));
    if (calm && fir?.ready() && radius > (inspecting ? 13 : 7.5)*reach) fir.show(hide);
    if (parked && coach?.ready() && camera.position.distanceToSquared(coach.proxy.position) >
        ((inspecting ? 12 : 7)*reach)**2) coach.show(hide);
    if (overview && camera.getWorldDirection(view).y < .16 && camera.position.y < 4) hide(sky);
    if (overview && (fir?.proxy.visible || radius > 15)) hide(detail);
    if (useRelief && !inspecting && coach?.proxy.visible && wagon) hide(wagon.children);
    try {
      if (useRelief ? !inspecting : overview) omitDistantInk();
      render();
    } finally {
      for (const pass of ink) pass.visible = true;
      ink.length = 0;
      if (fir) fir.proxy.visible = false;
      if (coach) coach.proxy.visible = false;
      for (const node of hidden) node.layers.enable(0);
      hidden.length = 0;
    }
    if (calm && fir && !fir.ready()) fir.capture();
    else if (parked && coach && !coach.ready()) coach.capture();
  };
}
