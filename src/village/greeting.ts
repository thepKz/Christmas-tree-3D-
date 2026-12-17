import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Neighbour } from './villagerMotion';

const greetings = ['Giáng sinh an lành!', 'Chào hai bạn!', 'Đêm nay đẹp quá!', 'Nhớ giữ ấm nhé!'];

function phrases(config: Ctx['config']) {
  const list = (config as Ctx['config'] & { villageGreetings?: unknown }).villageGreetings;
  if (!Array.isArray(list)) return greetings;
  const unique = new Set<string>();
  for (const entry of list) {
    if (typeof entry!=='string') continue;
    const line = entry.trim().normalize('NFC');
    if (line && line.length<=26 && !/[\u00b7\u2014\r\n]/.test(line)) unique.add(line);
    if (unique.size===8) break;
  }
  return unique.size>=2 ? [...unique] : greetings;
}

export function greeting(ctx: Ctx) {
  const lines = phrases(ctx.config);
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 96*lines.length;
  const brush = canvas.getContext?.('2d');
  const words = new THREE.CanvasTexture(canvas);
  let ready = false, disposed = false;
  if (brush?.measureText) {
    const family = getComputedStyle(document.documentElement).getPropertyValue('--sans');
    const font = '500 36px '+family;
    function paint() {
      if (disposed || !brush) return;
      brush.font = font;
      brush.textAlign = 'center';
      brush.fillStyle = '#ffffff';
      for (let index=0;index<lines.length;index++) {
        const metrics = brush.measureText(lines[index]);
        const middle = (metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5;
        brush.fillText(lines[index],240,index*96+48+middle,428);
      }
      words.needsUpdate = true;
      ready = true;
    }
    if (document.fonts) void document.fonts.load(font,lines.join('')).then(paint,paint);
    else paint();
  }
  const size = new THREE.Vector2();
  const uniform = new THREE.Vector4(0,0,0,lines.length);
  const marker = new THREE.Matrix4();
  const projected = new THREE.Vector3();
  let speaker: Neighbour | undefined;
  let started = -10, cursor = -1, armed = true;
  function update(actors: Neighbour[], count: number, camera: THREE.PerspectiveCamera, contact: THREE.InstancedMesh) {
    const feet = ctx.player?.active ? ctx.player.position : undefined;
    if (!feet || !ready) {
      speaker = undefined;
      armed = true;
      return;
    }
    const now = ctx.uniforms.uTime.value;
    const height = ctx.canvas?.clientHeight || 375;
    const span = Math.min(.8,400/(height*camera.aspect),1.16/camera.aspect);
    size.set(span,span*camera.aspect*.25);
    let closest: Neighbour | undefined, range = Infinity, onScreen = false;
    for (let index=0;index<count;index++) {
      const actor = actors[index];
      if (actor.part==='rider') continue;
      projected.copy(actor.feet);
      projected.y += actor.scale*1.96;
      projected.project(camera);
      if (Math.abs(projected.x)>1-size.x*.5 || projected.y>1-size.y || projected.y<-.9 || Math.abs(projected.z)>1) continue;
      const distance = actor.feet.distanceToSquared(feet);
      if (distance<range) { closest = actor; range = distance; }
      if (actor===speaker && distance<36) onScreen = true;
    }
    if (range>4.5**2) armed = true;
    if (closest && range<3.05**2 && armed && now-started>5) {
      speaker = closest;
      started = now;
      cursor = (cursor+1)%lines.length;
      onScreen = true;
      armed = false;
    }
    const elapsed = now-started;
    if (!onScreen || !speaker || elapsed>=2.6 || elapsed<0) return;
    const alpha = Math.min(1,elapsed*8,(2.6-elapsed)*5);
    uniform.set(size.x,size.y,alpha,lines.length);
    marker.setPosition(speaker.feet);
    marker.elements[13] += speaker.scale*1.96;
    marker.elements[15] = 2+cursor;
    contact.setMatrixAt(contact.count++,marker);
  }
  return {update,uniforms:{words:{value:words},bubble:{value:uniform}},dispose() { disposed = true; }};
}
