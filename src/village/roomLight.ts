import * as THREE from 'three';
import type { Ctx } from '../types';
import { Batch } from './batch';

export function photographs(ctx: Ctx, anchors: THREE.Object3D[], first: number) {
  const sources = ctx.config.memories.map(item => item.type === 'image' ? item.src : item.poster).filter(Boolean);
  let stopped = false;
  if (sources.length) anchors.forEach((node,index) => {
    const source = sources[(first+index) % sources.length];
    const width = Number(node.userData.width) || .72, height = Number(node.userData.height) || .48;
    const loader = new THREE.ImageLoader();
    void loader.loadAsync(ctx.base+'gift/'+source).then(image => {
      if (stopped) return;
      const crop = Math.min(image.width/width,image.height/height);
      const canvas = document.createElement('canvas');
      canvas.width = [256,384,512][ctx.quality.tier];
      canvas.height = Math.round(canvas.width*height/width);
      const paint = canvas.getContext('2d');
      if (!paint) return;
      paint.drawImage(image,(image.width-width*crop)/2,(image.height-height*crop)/2,
        width*crop,height*crop,0,0,canvas.width,canvas.height);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 2;
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}));
      photo.name = 'memory-print';
      node.add(photo);
    }).catch(() => {});
  });
  return () => { stopped = true; };
}

export function windowView(ctx: Ctx, root: THREE.Group, exit: THREE.Vector3) {
  const size = [384,512,768][ctx.quality.tier];
  const view = new THREE.WebGLRenderTarget(size,size,{
    type:ctx.quality.tier === 0 ? THREE.UnsignedByteType : THREE.HalfFloatType,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(21,21),new THREE.MeshBasicMaterial({
    map:view.texture, fog:false, color:0xd2e1ff,
  }));
  backdrop.rotation.y = Math.PI;
  backdrop.position.copy(root.worldToLocal(exit.clone())).add(new THREE.Vector3(-2.75,4.2,11));
  backdrop.name = 'winter-window';
  root.add(backdrop);
  const {renderer,scene} = ctx;
  function capture(frameWindow?: (camera: THREE.PerspectiveCamera) => void) {
    const camera = new THREE.PerspectiveCamera(58,1,.1,300);
    camera.position.copy(exit).setY(0).setLength(14).setY(1.55);
    camera.lookAt(0,4.1,0);
    frameWindow?.(camera);
    const previous = renderer.getRenderTarget();
    const actors = scene.getObjectByName('character');
    const shown = actors?.visible;
    try {
      if (actors) actors.visible = false;
      renderer.setRenderTarget(view);
      renderer.render(scene,camera);
    } finally {
      if (actors) actors.visible = !!shown;
      renderer.setRenderTarget(previous);
    }
  }
  return {capture,dispose:() => view.dispose()};
}

export function contactShadows(root: THREE.Group, model: THREE.Object3D) {
  const batch = new Batch();
  const inverse = root.matrixWorld.clone().invert();
  const origin = new THREE.Vector3(), size = new THREE.Vector3();
  batch.frame.makeRotationX(-Math.PI/2);
  model.traverse(node => {
    if (!node.name.startsWith('col_')) return;
    const footprint = new THREE.Box3().setFromObject(node,true).applyMatrix4(inverse);
    footprint.getSize(size);
    if (footprint.isEmpty() || Math.max(size.x,size.z)>4) return;
    footprint.getCenter(origin);
    batch.panel(origin.x,-origin.z,.035,size.x+.6,size.z+.6,0xffffff,0);
  });
  const shade = new THREE.Mesh(batch.build(),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader: `varying vec2 offset;
      void main() {
        offset = uv*2.-1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 offset;
      void main() {
        vec2 radius = offset*offset;
        float shade = 1.-smoothstep(.01,1.,dot(radius,radius));
        gl_FragColor = vec4(.025,.007,.013,shade*.52);
      }`,
  }));
  shade.name = 'contact-shadows';
  root.add(shade);
}

function bankCoals(anchor: THREE.Object3D) {
  const local = anchor.matrixWorld.clone().invert();
  const vertex = new THREE.Vector3();
  anchor.parent?.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !['ember_emissive','lamp_emissive'].includes(node.name)) return;
    const transform = local.clone().multiply(node.matrixWorld);
    const inverse = transform.clone().invert();
    const position = node.geometry.attributes.position;
    for (let index=0; index<position.count; index++) {
      vertex.fromBufferAttribute(position,index).applyMatrix4(transform);
      if (vertex.lengthSq() > .66**2 || vertex.y > .4 || vertex.y < -.04) continue;
      vertex.y = vertex.y*.22-.018;
      vertex.applyMatrix4(inverse);
      position.setXYZ(index,vertex.x,vertex.y,vertex.z);
    }
    position.needsUpdate = true;
  });
}

export function fireplace(ctx: Ctx, anchor: THREE.Object3D, time: THREE.IUniform<number>, mantel?: THREE.Object3D) {
  const fire = new THREE.PointLight(0xff862d,1.2,3.8,1.45);
  fire.position.set(0,.18,.46);
  if (mantel) fire.position.applyQuaternion(mantel.quaternion);
  const batch = new Batch();
  batch.panel(0,0,0,1,1,0xffffff,0);
  for (let index=1; index<=[8,17,29][ctx.quality.tier]; index++) batch.panel(0,0,0,1,1,0xffffff,index);
  const flames = {value:null as THREE.Texture | null};
  const ready = {value:false};
  let disposed = false;
  void new THREE.TextureLoader().loadAsync(ctx.base+'textures/village/embers.webp').then(texture => {
    if (disposed) return texture.dispose();
    texture.colorSpace = THREE.SRGBColorSpace;
    flames.value = texture;
    ready.value = true;
    if (mantel) bankCoals(anchor);
  }).catch(() => {});
  const sparks = new THREE.Mesh(batch.build(),new THREE.ShaderMaterial({
    uniforms: {uTime:time,flames,ready}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 paint;
      uniform float uTime;
      varying vec2 point;
      varying float fade;
      void main() {
        point = uv;
        float seed = paint.w;
        if (seed < .5) {
          fade = -1.;
          vec3 sheet = vec3((uv.x-.5)*.94,uv.y*(.56+.035*sin(4.3*uTime))-.045,.091);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(sheet,1.);
        } else {
          float noise = fract(seed*.61803), age = fract(uTime*(.67+.61*noise)+seed*.382);
          float phase = 5.1*uTime+seed*11.7;
          vec3 ember = vec3((noise-.5)*.77+.07*sin(phase*.57),age*.64,.11);
          vec4 center = modelViewMatrix*vec4(ember,1.);
          center.xy += (uv-.5)*vec2(.014,.033)*(1.-.5*age);
          fade = sin(age*3.14159);
          gl_Position = projectionMatrix*center;
        }
      }`,
    fragmentShader: `
      varying vec2 point;
      varying float fade;
      uniform float uTime;
      uniform sampler2D flames;
      uniform bool ready;
      void main() {
        if (fade < 0.) {
          vec2 st = point;
          st.x += .018*point.y*sin(16.*point.y-6.2*uTime+point.x*13.);
          st.y *= 1.+.104*sin(5.3*uTime+point.x*23.)+.06*cos(7.9*uTime-point.x*31.);
          float edge = smoothstep(0.,.065,min(point.x,1.-point.x))*smoothstep(0.,.083,point.y);
          vec3 colour = texture2D(flames,st).rgb*vec3(4.8,3.4,1.6);
          if (!ready) {
            float ripple = sin(st.x*43.+st.y*2.)*.105+cos(st.x*17.-uTime)*.083;
            colour = vec3(3.2,.84,.086)*(1.-smoothstep(.02,.52,st.y+ripple));
          }
          gl_FragColor = vec4(colour,edge);
        } else {
          float spark = 1.-smoothstep(.05,1.,length(point*2.-1.));
          gl_FragColor = vec4(3.2,.88,.09,spark*fade);
        }
      }`,
  }));
  if (mantel) sparks.quaternion.copy(mantel.quaternion);
  sparks.name = 'hearth-sparks';
  anchor.add(fire,sparks);
  return {
    update() {
      const phase = time.value;
      fire.intensity = 1.2 + .14*Math.sin(phase*6.1) + .09*Math.cos(phase*12.7);
    },
    dispose() { disposed = true; flames.value?.dispose(); },
  };
}
