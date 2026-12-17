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
  function capture() {
    const camera = new THREE.PerspectiveCamera(58,1,.1,300);
    camera.position.copy(exit).setY(0).setLength(14).setY(1.55);
    camera.lookAt(0,4.1,0);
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

export function fireplace(ctx: Ctx, anchor: THREE.Object3D, time: THREE.IUniform<number>) {
  const fire = new THREE.PointLight(0xff8d38,3.4,3.8,1.45);
  fire.position.y = .21;
  const batch = new Batch();
  for (let index=0; index<[15,24,36][ctx.quality.tier]; index++) {
    batch.panel(0,0,0,1,1,0xffffff,index);
  }
  const sparks = new THREE.Mesh(batch.build(),new THREE.ShaderMaterial({
    uniforms: {uTime:time}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 paint;
      uniform float uTime;
      varying vec2 point;
      varying float ember, fade;
      void main() {
        float seed = paint.w, noise = fract(seed*.61803);
        float age = fract(uTime*(.67+.61*noise)+seed*.382);
        float phase = 5.1*uTime+seed*11.7;
        point = vec2(uv.x*2.-1.,uv.y);
        ember = step(7.,seed);
        vec2 pos;
        if (ember < .5) {
          float height = .24+.12*noise+.08*sin(phase)+.07*cos(phase*.48);
          pos = vec2((seed-3.)*.102+point.x*.135,point.y*height);
          pos.x += point.y*point.y*(.052*sin(phase)+.037*cos(phase*1.6));
          fade = .82;
        } else {
          pos = (uv-.5)*vec2(.018,.039)*(1.-.5*age);
          pos += vec2((noise-.5)*.77+.07*sin(phase*.57),age*.69);
          fade = sin(age*3.14159);
        }
        vec4 center = modelViewMatrix[3];
        center.xy += pos;
        gl_Position = projectionMatrix*center;
      }`,
    fragmentShader: `
      varying vec2 point;
      varying float ember, fade;
      void main() {
        float rim = abs(point.x)/max(.02,1.-point.y);
        float body = (1.-smoothstep(.05,1.,rim))*(1.-smoothstep(.18,1.,point.y));
        vec3 colour = mix(vec3(3.7,.44,.028),vec3(4.8,2.2,.51),body);
        float dotLight = 1.-smoothstep(.05,1.,length(vec2(point.x,point.y*2.-1.)));
        gl_FragColor = vec4(colour,mix(body,dotLight,ember)*fade);
      }`,
  }));
  sparks.name = 'hearth-sparks';
  anchor.add(fire,sparks);
  return () => {
    const phase = time.value;
    fire.intensity = 3.4 + .28*Math.sin(phase*6.1) + .19*Math.cos(phase*12.7);
  };
}
