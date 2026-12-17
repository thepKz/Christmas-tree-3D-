import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Character } from '../character/rig';
import type { Look } from './style';

export function framing(who: Character, look: Look | undefined, aspect: number) {
  const height = who==='her' ? 1.70 : 1.80;
  const wings = look && look.wings!=='none';
  const headroom = look?.head==='halo' ? .19 : look?.head==='crown' ? .10 : .05;
  const top = wings ? height+.53 : height+headroom;
  const extent = Math.max(top/.78/2,(wings ? 1.31 : .57)/aspect);
  return { extent, center: top*.5-.02*extent };
}

export function turntable(ctx: Ctx, canvas: HTMLCanvasElement, signal: AbortSignal) {
  const renderer = ctx.renderer, tier = ctx.quality.tier;
  const stage = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1,1,1,-1,.05,12);
  const key = new THREE.DirectionalLight(0xffedd0,1.65);
  key.position.set(-2,3,2);
  stage.add(key,new THREE.HemisphereLight(0xcce4ff,0x684d7b,1.34));
  stage.background = new THREE.Color('#0b1930');
  let backdrop: THREE.Texture | undefined;
  signal.addEventListener('abort',() => backdrop?.dispose());
  const copies = new Map<THREE.Mesh,THREE.Mesh>();
  const scissor = new THREE.Vector4(), viewport = new THREE.Vector4();
  const center = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const context = canvas.getContext('2d');
  let yaw = -.24, pointer: number | undefined, last = 0, held = false, drawn = -1;
  function stop() { pointer = undefined; }
  function clear() {
    for (const copy of copies.values()) copy.removeFromParent();
    copies.clear();
    yaw = -.24;
    held = false;
    drawn = -1;
    stop();
  }
  canvas.onpointerdown = event => {
    if (pointer !== undefined) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    last = event.clientX;
    held = true;
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== pointer) return;
    yaw -= (event.clientX-last)*.016;
    last = event.clientX;
  };
  canvas.onpointercancel = canvas.onpointerup = canvas.onlostpointercapture = event => {
    if (event.pointerId === pointer) stop();
  };
  window.addEventListener('blur',stop,{signal});
  document.addEventListener('visibilitychange',stop,{signal});
  canvas.onkeydown = event => {
    if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    held = true;
    yaw += event.key === 'ArrowLeft' ? .35 : -.35;
  };
  return { clear, draw(root: THREE.Object3D, who: Character, look: Look | undefined, reduced: boolean) {
    const now = ctx.uniforms.uTime.value;
    if (!context || now-drawn < 1/[16,24,30][tier] || !canvas.clientHeight || !canvas.clientWidth) return;
    if (!backdrop) {
      backdrop = new THREE.TextureLoader().load(ctx.base+'wardrobe/solstice.webp',texture => {
        if (!signal.aborted) stage.background = texture;
      });
      backdrop.colorSpace = THREE.SRGBColorSpace;
    }
    if (!held && !reduced && drawn>=0) yaw += Math.min(.1,now-drawn)*.24;
    drawn = now;
    const aspect = canvas.clientWidth/canvas.clientHeight;
    const height = Math.min(renderer.domElement.height,renderer.domElement.width/aspect,
      canvas.clientHeight*1.8,[320,480,720][tier]);
    const width = Math.floor(height*aspect);
    if (canvas.width!==width || canvas.height!==Math.floor(height)) {
      canvas.width = width;
      canvas.height = Math.floor(height);
    }
    root.updateWorldMatrix(true,true);
    for (const copy of copies.values()) copy.visible = false;
    root.traverseVisible(node => {
      if (!(node instanceof THREE.Mesh)) return;
      let copy = copies.get(node);
      if (!copy) {
        copy = node instanceof THREE.SkinnedMesh ? new THREE.SkinnedMesh(node.geometry,node.material)
          : new THREE.Mesh(node.geometry,node.material);
        if (copy instanceof THREE.SkinnedMesh && node instanceof THREE.SkinnedMesh) copy.bind(node.skeleton,node.bindMatrix);
        copy.frustumCulled = false;
        copy.matrixAutoUpdate = false;
        copies.set(node,copy);
        stage.add(copy);
      }
      copy.visible = true;
      copy.matrix.copy(node.matrixWorld);
      copy.matrixWorldNeedsUpdate = true;
      copy.geometry = node.geometry;
      copy.material = node.material;
      copy.morphTargetInfluences = node.morphTargetInfluences;
      copy.renderOrder = node.renderOrder;
    });
    for (const [node,copy] of copies) if (!copy.visible) { copy.removeFromParent(); copies.delete(node); }
    const frame = framing(who,look,aspect);
    const extent = frame.extent;
    camera.left = -extent*aspect;
    camera.right = extent*aspect;
    camera.top = extent;
    camera.bottom = -extent;
    camera.updateProjectionMatrix();
    const actor = root.parent ?? root;
    actor.getWorldPosition(center).y += frame.center;
    actor.getWorldQuaternion(rotation);
    camera.position.set(4*Math.sin(yaw),.19,4*Math.cos(yaw)).applyQuaternion(rotation).add(center);
    camera.lookAt(center);
    const ratio = renderer.getPixelRatio(), clipped = renderer.getScissorTest();
    renderer.getScissor(scissor);
    renderer.getViewport(viewport);
    try {
      renderer.setScissorTest(true);
      renderer.setScissor(0,0,width/ratio,canvas.height/ratio);
      renderer.setViewport(0,0,width/ratio,canvas.height/ratio);
      renderer.render(stage,camera);
      context.drawImage(renderer.domElement,0,renderer.domElement.height-canvas.height,width,canvas.height,0,0,width,canvas.height);
    } finally {
      renderer.setScissorTest(clipped);
      renderer.setScissor(scissor);
      renderer.setViewport(viewport);
    }
  } };
}
