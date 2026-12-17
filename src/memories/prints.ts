import { plaza } from '../render/plaza';
import * as THREE from 'three';
import type { Ctx, MemoryItem } from '../types';
import { frameSize, ivoryCard, metalwork, plateRegion, printSurface } from './frame';

const digits = [
  'M9 2C3 -1 -2 18 5 18C11 18 13 0 8 1L5 3', 'M1 7Q6 4 8 1L6 18',
  'M1 6C6 -3 15 0 8 9L0 18Q6 16 11 17', 'M1 4Q5 1 11 1L5 9C15 6 10 22 0 17',
  'M7 1L0 13L12 11M10 6L8 18', 'M12 1L4 2L2 9C15 1 10 22 0 17',
  'M10 1C3 3 -3 19 5 18C12 17 13 5 2 10', 'M1 3L12 1Q5 11 4 18M2 10L10 9',
  'M7 9C-2 4 9 -2 11 2C14 7 -1 10 1 16C3 22 16 14 7 9', 'M10 8C0 17 0 2 8 1Q15 1 4 18',
];

export function clean(text = '') {
  return text.normalize('NFC').replace(/\s*[\u00b7\u2014]\s*/g, ', ').trim();
}

function inscription(brush: CanvasRenderingContext2D, label: string, size: ReturnType<typeof frameSize>) {
  if (!label) return;
  const { width, height } = brush.canvas;
  const scale = height / size.outerHeight;
  brush.translate(width * .5, height - .032 * scale);
  brush.rotate(-.035);
  brush.fillStyle = brush.strokeStyle = '#53302c';
  if (!/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(label)) {
    brush.font = captionFont(.032 * scale);
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillText(label, 0, 0, width * .84);
    return;
  }
  const unit = Math.min(.00135 * scale, width * .78 / (label.length * 14));
  brush.scale(unit, unit);
  brush.transform(1, 0, -.14, 1, 0, 0);
  brush.lineCap = brush.lineJoin = 'round';
  brush.lineWidth = 1.48;
  brush.translate(2 - label.length * 7, -9);
  for (let index = 0; index < label.length; index++) {
    const digit = digits[Number(label[index])];
    brush.save();
    brush.translate(14 * index, Math.sin(3.6 * index) * .8);
    brush.rotate(.065 * Math.cos(1.9 * index));
    if (digit) brush.stroke(new Path2D(digit));
    else brush.fillRect(4, 15, 2.7, 2.8);
    brush.restore();
  }
}

function captionFont(size: number) {
  const family = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'serif';
  return `italic 600 ${size}px ${family}`;
}

function paperStock(item: MemoryItem, stock: HTMLImageElement | null, size: ReturnType<typeof frameSize>, cap: number) {
  const canvas = document.createElement('canvas');
  const factor = Math.min(768, cap) / Math.max(size.outerWidth, size.outerHeight);
  canvas.width = Math.round(size.outerWidth * factor);
  canvas.height = Math.round(size.outerHeight * factor);
  const brush = canvas.getContext('2d')!;
  brush.fillStyle = '#fff2d7';
  brush.fillRect(0, 0, canvas.width, canvas.height);
  if (stock) brush.drawImage(stock, 0, 0, canvas.width, canvas.height);
  inscription(brush, clean(item.date || item.place), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .00045, roughness: .82, side: THREE.DoubleSide,
    emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .26,
  });
}

function thumbnail(source: HTMLImageElement | null, cap: number) {
  const canvas = document.createElement('canvas');
  if (source) {
    const scale = Math.min(1, cap / Math.max(source.width, source.height));
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const brush = canvas.getContext('2d')!;
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(source, 0, 0, canvas.width, canvas.height);
  } else {
    canvas.width = 360;
    canvas.height = 240;
    const brush = canvas.getContext('2d')!;
    brush.fillStyle = '#123d32';
    brush.fillRect(0, 0, 360, 240);
    brush.textAlign = 'center';
    brush.fillStyle = '#ebc783';
    brush.font = 'italic 36px Georgia, serif';
    brush.fillText('Kỷ niệm', 180, 126);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function engrave(source: HTMLImageElement | null, labels: string[], relief: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const brush = canvas.getContext('2d')!;
  if (source) brush.drawImage(source, 0, 0, 1024, 1024);
  else {
    brush.fillStyle = relief ? '#785cbe' : '#ebc783';
    brush.fillRect(0, 0, 1024, 1024);
  }
  labels.forEach((label, row) => {
    const [left, bottom, width, height] = plateRegion(row, labels.length);
    brush.save();
    brush.translate(left * 1024, (1 - bottom - height) * 1024);
    brush.scale(width * 1024 / 480, height * 1024 / 64);
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = 'bold 42px Georgia, serif';
    brush.lineWidth = 2;
    const words = /^[0-9./-]+$/.test(label) ? label.split('').join('\u2009') : label;
    for (const offset of [2, 0]) {
      brush.fillStyle = brush.strokeStyle = relief ? (offset ? '#ef65c9' : '#249364') : (offset ? '#fff3ba' : '#40201a');
      brush.strokeRect(4, 4 + offset, 472, 54);
      brush.fillText(words, 240, 34 + offset, 382);
    }
    brush.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  if (!relief) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function gild(ctx: Ctx, material: THREE.MeshStandardMaterial, paper: boolean, motion: THREE.IUniform<number>,
  walker: THREE.IUniform<THREE.Vector2>) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uReveal = ctx.uniforms.uReveal;
    shader.uniforms.uTime = ctx.uniforms.uTime;
    shader.uniforms.uMotion = motion;
    shader.uniforms.uWalker = walker;
    shader.vertexShader = 'uniform vec2 uWalker; varying float vNear;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       vec2 walkOffset = (modelMatrix * vec4(transformed, 1.)).xz - uWalker;
       vNear = 1. - smoothstep(.64, 15., dot(walkOffset, walkOffset));`,
    );
    if (!paper) {
      shader.vertexShader = 'attribute float gilt; varying float vGilt;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vGilt = gilt;',
      );
    }
    const border = paper ?
      `vec2 distToEdge = min(vMapUv, 1.0 - vMapUv);
       float edge = min(distToEdge.x, distToEdge.y);
       float gilding = .87 * (1.0 - smoothstep(0.0, max(.012, .85 * fwidth(edge)), edge));
       gilding += .7 * vNear * (1. - smoothstep(0., .052, edge));` :
      `float gilding = vGilt * vGilt;
       totalEmissiveRadiance += lightUp * diffuseColor.rgb * mix(.48, .14, metalnessFactor);`;
    shader.fragmentShader = `uniform float uReveal, uTime, uMotion;
      varying float vNear;
      ${paper ? '' : 'varying float vGilt;'}
      ` + shader.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float lightUp = smoothstep(.12, .92, uReveal);
       ${border}
       float grazing = 1.0 - abs(dot(normal, normalize(vViewPosition)));
       float breath = 1.0 + uMotion * .09 * sin(1.6 * uTime);
       totalEmissiveRadiance += vec3(1., .51, .21) * lightUp * vNear * (${paper ? '.18' : '.025'} + gilding * breath * 4.2);
       totalEmissiveRadiance += vec3(2.65, 1.43, .49) * lightUp * breath * gilding * (.86 + .5 * grazing);`,
    );
  };
}

function glaze(ctx: Ctx, poster: THREE.Texture, sweep: THREE.IUniform<number>) {
  const material = new THREE.MeshStandardMaterial({
    color: 0, emissive: 0xffffff, emissiveMap: poster, emissiveIntensity: 1.2,
    envMap: ctx.envMap, envMapIntensity: .38, roughness: .23, fog: false, toneMapped: false,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uReveal = ctx.uniforms.uReveal;
    shader.uniforms.uSweep = sweep;
    shader.vertexShader = 'varying float vIncidence;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec3 eye = -normalize(modelViewMatrix[3].xyz);
       vIncidence = dot(eye, normalize(modelViewMatrix[0].xyz)) + .25 * dot(eye, normalize(modelViewMatrix[1].xyz));`,
    );
    shader.fragmentShader = 'uniform float uReveal, uSweep; varying float vIncidence;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       vec2 lip = min(vEmissiveMapUv, 1.0 - vEmissiveMapUv);
       float edge = min(lip.x, lip.y);
       float lit = smoothstep(.05, .86, uReveal);
       totalEmissiveRadiance *= mix(.74, 1.0, smoothstep(0.0, .018, edge)) * mix(.16, 1.0, lit);
       totalEmissiveRadiance += lit * vec3(.038, .026, .016);
       float band = dot(vEmissiveMapUv - .5, vec2(1.0, -.39)) - 1.5 * vIncidence;
       float gleam = .095 * (1.0 - smoothstep(0.0, .135, abs(band)));
       gleam += .14 * (1.0 - smoothstep(0.0, .012 + fwidth(band), abs(band + .08)));
       totalEmissiveRadiance += lit * uSweep * gleam * mix(vec3(.84,.93,1.0), vec3(1.0,.81,.63), vEmissiveMapUv.y);`,
    );
  };
  return material;
}

export async function makePrints(ctx: Ctx) {
  const { tier } = ctx.quality;
  const cap = [512, 768, 1024][tier];
  const loader = new THREE.ImageLoader();
  const load = (url: string) => {
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), plaza(ctx) ? 90000 : 10000); });
    return Promise.race([loader.loadAsync(ctx.base + url), timeout]).catch(() => null).finally(() => clearTimeout(timer));
  };
  const items = ctx.config.memories;
  const places = items.map(item => clean(item.date || item.place)).filter(label => /\p{L}/u.test(label)).join(' ');
  const [atlas, relief, ivory, sources] = await Promise.all([
    load('textures/memories/atelier.webp'), load('textures/memories/relief.webp'), load('textures/memories/ivory.webp'),
    Promise.all(items.map(item => {
      const file = item.type === 'video' ? item.poster : item.src;
      return file ? load('gift/' + file) : null;
    })),
    places && document.fonts && Promise.race([document.fonts.load(captionFont(32), places).catch(() => null),
      new Promise(resolve => setTimeout(resolve, 1200))]),
  ]);
  let photoNumber = 0;
  const paper = items.map((item, index) => item.type === 'image' && !!sources[index] && photoNumber++ % 2 === 0);
  const labels = items.flatMap((item, index) => paper[index] ? [] : [clean(item.date || item.place || ctx.config.initials)]);
  const map = engrave(atlas, labels, false);
  const finish = engrave(relief, labels, true);
  const metal = new THREE.MeshStandardMaterial({
    map, envMap: ctx.envMap, vertexColors: true, side: THREE.DoubleSide,
    bumpMap: finish, bumpScale: .00053, roughnessMap: finish, metalnessMap: finish, roughness: 1, metalness: 1,
  });
  const motion = { value: 0 };
  const sweep = { value: 0 };
  const walker = { value: new THREE.Vector2(128, 128) };
  gild(ctx, metal, false, motion, walker);
  let row = 0;
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  function develop(index: number, source: HTMLImageElement | null, shared?: THREE.CanvasTexture) {
    const item = items[index];
    const poster = shared ?? thumbnail(source, cap);
    const aspect = source ? source.width / source.height : poster.image.width / poster.image.height;
    const video = item.type === 'video';
    const size = frameSize(aspect, !!shared || paper[index]);
    const photo = new THREE.Mesh(printSurface(size, tier), glaze(ctx, poster, sweep));
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(size.outerWidth + .035, size.outerHeight + .035), invisible);
    frame.name = shared ? `attic-print-${index}` : `memory-${index}`;
    frame.userData.memoryIndex = index;
    const label = size.paper ? undefined : plateRegion(row++, labels.length);
    const hardware = new THREE.Mesh(metalwork(size, tier === 2 ? 2 : 0, video, label), metal);
    frame.add(hardware, photo);
    const card = size.paper ? new THREE.Mesh(ivoryCard(size, tier), paperStock(item, ivory, size, shared ? cap / 2 : cap)) : null;
    if (card) {
      if (shared) card.material.emissive.set(0xffe6c3).multiplyScalar(1.3);
      gild(ctx, card.material, true, motion, walker);
      frame.add(card);
    }
    return {
      index, frame, size, aspect, photo, poster, hardware, card,
      available: !!item.src && !!(shared || video || source),
      dispose() {
        if (!shared) poster.dispose();
        photo.material.dispose();
        card?.material.map?.dispose();
        card?.material.dispose();
        card?.geometry.dispose();
        hardware.geometry.dispose();
        photo.geometry.dispose();
        frame.geometry.dispose();
      },
    };
  }
  const frames = sources.map((source, index) => develop(index, source));
  return {
    frames, motion, sweep, metal, walker,
    polaroid(index: number) { return develop(index, null, frames[index].poster); },
    dispose() {
      frames.forEach(print => print.dispose());
      map.dispose();
      finish.dispose();
      invisible.dispose();
      metal.dispose();
    },
  };
}

export type Print = Awaited<ReturnType<typeof makePrints>>['frames'][number];
