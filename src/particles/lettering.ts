import * as THREE from 'three';

function rowsFor(brush: CanvasRenderingContext2D, name: string) {
  if (!name.includes(' ') || brush.measureText(name).width < 800) return [name];
  const middle = Math.floor(name.length / 2);
  const before = name.lastIndexOf(' ', middle);
  const after = name.indexOf(' ', middle);
  const split = after < 0 || (before >= 0 && middle - before <= after - middle) ? before : after;
  return [name.slice(0, split), name.slice(split + 1)];
}

export function sampleName(input: string, font: string, target: THREE.BufferAttribute, layout: THREE.Vector2) {
  const name = input.normalize('NFC').replace(/[\s\u00b7\u2014]+/gu, ' ').trim() || 'Em';
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  layout.set(0, 0);
  if (!brush) return;
  brush.font = font;
  const lines = rowsFor(brush, name).map(text => ({ text, metrics: brush.measureText(text) }));
  const span = Math.max(...lines.map(({ metrics }) => metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight));
  const ascent = Math.max(...lines.map(({ metrics }) => metrics.actualBoundingBoxAscent));
  const descent = Math.max(...lines.map(({ metrics }) => metrics.actualBoundingBoxDescent));
  const lineHeight = ascent + descent + 24;
  const scale = Math.min(1024 / (span + 12), 512 / (lineHeight * lines.length));
  const width = canvas.width = Math.ceil((span + 12) * scale);
  const height = canvas.height = Math.ceil(lineHeight * lines.length * scale);
  brush.font = font;
  brush.fillStyle = '#fff';
  brush.scale(scale, scale);
  lines.forEach(({ text, metrics }, index) => {
    const left = (width / scale + metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2;
    brush.fillText(text, left, 12 + ascent + lineHeight * index);
  });

  const pixels = brush.getImageData(0, 0, width, height).data;
  const ink = new Uint32Array(width * height);
  let length = 0;
  for (let column = 0; column < width; column++) {
    for (let row = 0; row < height; row++) {
      const offset = row * width + column;
      if (pixels[4 * offset + 3] > 90) ink[length++] = offset;
    }
  }
  if (!length) return;
  for (let index = 0; index < target.count; index++) {
    const offset = ink[Math.floor((index + Math.random()) * length / target.count)];
    const horizontal = (offset % width + Math.random() - width / 2) / width;
    const vertical = (height / 2 - Math.floor(offset / width) - Math.random()) / width;
    target.setXYZ(index, horizontal, vertical, (Math.random() - 0.5) * 0.018);
  }
  layout.set(height / width, Math.sqrt(length / target.count) / width);
  target.needsUpdate = true;
}
