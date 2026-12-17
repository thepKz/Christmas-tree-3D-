import * as THREE from 'three';
import type { Ctx, MemoryItem } from '../types';
import { frameSize, ivoryCard, metalwork, printSurface } from './frame';

const digits = [
  'M9 2C3 -1 -2 18 5 18C11 18 13 0 8 1L5 3', 'M1 7Q6 4 8 1L6 18',
  'M1 6C6 -3 15 0 8 9L0 18Q6 16 11 17', 'M1 4Q5 1 11 1L5 9C15 6 10 22 0 17',
  'M7 1L0 13L12 11M10 6L8 18', 'M12 1L4 2L2 9C15 1 10 22 0 17',
  'M10 1C3 3 -3 19 5 18C12 17 13 5 2 10', 'M1 3L12 1Q5 11 4 18M2 10L10 9',
  'M7 9C-2 4 9 -2 11 2C14 7 -1 10 1 16C3 22 16 14 7 9', 'M10 8C0 17 0 2 8 1Q15 1 4 18',
];

export function clean(text = '') {
  return text.replace(/\s*[\u00b7\u2014]\s*/g, ', ').trim();
}

function inscription(brush: CanvasRenderingContext2D, label: string, size: ReturnType<typeof frameSize>) {
  const { width, height } = brush.canvas;
  const scale = height / size.outerHeight;
  brush.translate(width * .5, height - .032 * scale);
  brush.rotate(-.035);
  brush.fillStyle = brush.strokeStyle = '#53302c';
  if (!/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(label)) {
    brush.font = `italic ${.032 * scale}px 'Segoe Print', 'Bradley Hand', cursive`;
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

function glaze(ctx: Ctx, poster: THREE.Texture) {
  const material = new THREE.MeshStandardMaterial({
    color: 0, emissive: 0xffffff, emissiveMap: poster, emissiveIntensity: .98,
    envMap: ctx.envMap, envMapIntensity: .38, roughness: .23, fog: false, toneMapped: false,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uReveal = ctx.uniforms.uReveal;
    shader.fragmentShader = 'uniform float uReveal;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       vec2 lip = min(vEmissiveMapUv, 1.0 - vEmissiveMapUv);
       totalEmissiveRadiance *= mix(0.72, 1.0, smoothstep(0.0, 0.018, min(lip.x, lip.y)));
       totalEmissiveRadiance *= mix(0.16, 1.0, smoothstep(0.05, 0.86, uReveal));`,
    );
  };
  return material;
}

export async function makePrints(ctx: Ctx) {
  const { tier } = ctx.quality;
  const cap = [512, 768, 1024][tier];
  const loader = new THREE.ImageLoader();
  const load = (url: string) => loader.loadAsync(ctx.base + url).catch(() => null);
  const items = ctx.config.memories;
  const [atlas, relief, ivory, sources] = await Promise.all([
    load('textures/memories/atelier.webp'), load('textures/memories/relief.webp'), load('textures/memories/ivory.webp'),
    Promise.all(items.map(item => {
      const file = item.type === 'video' ? item.poster : item.src;
      return file ? load('gift/' + file) : null;
    })),
  ]);
  const map = atlas && new THREE.Texture(atlas);
  const finish = relief && new THREE.Texture(relief);
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
  }
  if (finish) finish.needsUpdate = true;
  const metal = new THREE.MeshStandardMaterial({
    map, color: map ? 0xffffff : 0xebc783, envMap: ctx.envMap, vertexColors: true, side: THREE.DoubleSide,
    bumpMap: finish, bumpScale: .00053, roughnessMap: finish, metalnessMap: finish,
    roughness: finish ? 1 : .4, metalness: finish ? 1 : .68,
  });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const frames = items.map((item, index) => {
    const source = sources[index];
    const aspect = source ? source.width / source.height : 1.5;
    const video = item.type === 'video';
    const size = frameSize(aspect, !video && index % 2 === 1);
    const poster = thumbnail(source, cap);
    const photo = new THREE.Mesh(printSurface(size, tier), glaze(ctx, poster));
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(size.outerWidth + .035, size.outerHeight + .035), invisible);
    frame.name = `memory-${index}`;
    frame.userData.memoryIndex = index;
    const hardware = new THREE.Mesh(metalwork(size, tier, video), metal);
    frame.add(hardware, photo);
    const card = size.paper ? new THREE.Mesh(ivoryCard(size, tier), paperStock(item, ivory, size, cap)) : null;
    if (card) frame.add(card);
    return {
      frame, size, aspect, photo, poster,
      dispose() {
        poster.dispose();
        photo.material.dispose();
        card?.material.map?.dispose();
        card?.material.dispose();
        card?.geometry.dispose();
        hardware.geometry.dispose();
        photo.geometry.dispose();
        frame.geometry.dispose();
      },
    };
  });
  return {
    frames,
    dispose() {
      frames.forEach(print => print.dispose());
      map?.dispose();
      finish?.dispose();
      invisible.dispose();
      metal.dispose();
    },
  };
}

export type Print = Awaited<ReturnType<typeof makePrints>>['frames'][number];
