export const frames = { polaroid: 'Polaroid', gold: 'Noel', globe: 'Cầu tuyết', plain: 'Ảnh gốc' };
export type Frame = keyof typeof frames;
type Brush = CanvasRenderingContext2D;
const turn = 2 * Math.PI;
const caption = 'Giáng sinh của hai ta';

function glint(paint: Brush, east: number, south: number, size: number) {
  paint.save();
  paint.translate(east, south);
  paint.fillStyle = '#fff7cb';
  paint.beginPath();
  paint.moveTo(0, -size);
  for (let arm = 0; arm < 4; arm++) {
    paint.quadraticCurveTo(0, 0, size, 0);
    paint.rotate(turn / 4);
  }
  paint.fill();
  paint.restore();
}

function polaroid(paint: Brush, width: number, height: number, script: string) {
  const paper = paint.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#e8d7b4');
  paper.addColorStop(.36, '#fffbec');
  paper.addColorStop(1, '#f6e6c8');
  paint.fillStyle = paper;
  paint.beginPath();
  paint.rect(0, 0, width, height);
  paint.rect(12, 12, width - 24, height - 59);
  paint.fill('evenodd');
  paint.strokeStyle = '#50241282';
  paint.lineWidth = 1;
  paint.strokeRect(12, 12, width - 24, height - 59);
  paint.fillStyle = '#732232';
  paint.font = '400 25px ' + script;
  const metrics = paint.measureText(caption);
  const offset = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  paint.fillText(caption, 18, height - 23 + offset, width - 155);
}

function gold(paint: Brush, width: number, height: number, holly: HTMLImageElement) {
  const metal = paint.createLinearGradient(0, 0, width, height);
  ['#8f4d15','#ffea9b','#b66b1c','#fffdda','#c78c39','#fff7be','#af6124'].forEach((tone, index) => metal.addColorStop(index / 6, tone));
  paint.strokeStyle = metal;
  paint.shadowColor = '#2f0916';
  paint.shadowBlur = 4;
  paint.lineWidth = 2.2;
  paint.strokeRect(8, 8, width - 16, height - 16);
  paint.lineWidth = .85;
  paint.strokeRect(13, 13, width - 26, height - 26);
  for (const side of [-1, 1]) for (const edge of [-1, 1]) {
    paint.save();
    paint.translate(side === 1 ? 1 : width - 1, edge === 1 ? 1 : height - 1);
    paint.scale(side, edge);
    const span = Math.min(192, width * .41);
    if (holly.naturalWidth) paint.drawImage(holly, 0, 0, span, span * holly.naturalHeight / holly.naturalWidth);
    glint(paint, span * .30, span * .17, 6);
    glint(paint, span * .14, span * .39, 4);
    paint.restore();
  }
  paint.shadowColor = '#ffb835';
  for (const edge of [11, height - 11]) for (const offset of [-22, 0, 22]) {
    glint(paint, width / 2 + offset, edge, offset ? 4 : 11);
  }
}

function globe(paint: Brush, width: number, height: number) {
  const radius = 177;
  paint.translate(width / 2, height / 2);
  const ice = paint.createRadialGradient(0, 0, 0, 0, 0, radius * 1.24);
  ice.addColorStop(.52, '#66fff800');
  ice.addColorStop(.766, '#96f5ff3f');
  ice.addColorStop(.8, '#cdffffa8');
  ice.addColorStop(.81, '#233655e0');
  ice.addColorStop(1, '#061029ec');
  paint.fillStyle = ice;
  paint.fillRect(-width / 2, -height / 2, width, height);
  for (let index = 1; index <= 190; index++) {
    const east = (index * .618034 % 1 - .5) * width;
    const south = Math.sin(index * 67.7) * height * .5;
    if (Math.hypot(east, south) < radius * .82) continue;
    paint.fillStyle = index % 3 ? '#c7e5ff82' : '#fff6db';
    paint.beginPath();
    paint.arc(east, south, .4 + (index % 7) * .21, 0, turn);
    paint.fill();
    if (index % 9 === 0) glint(paint, east, south, 4 + index % 6);
  }
  paint.lineCap = 'round';
  for (const [inset, start, end, weight] of [[0,0,turn,1.8],[6,0,turn,.5],[13,3.72,4.16,6],[13,4.24,4.32,3],[11,.26,.98,2]]) {
    paint.strokeStyle = '#e4ffffda';
    paint.lineWidth = weight;
    paint.beginPath();
    paint.arc(0, 0, radius - inset, start, end);
    paint.stroke();
  }
  glint(paint, -136, -104, 11);
  glint(paint, 141, 106, 8);
}

function stamp(paint: Brush, date: string, sans: string, width: number, height: number, frame: Frame) {
  paint.translate(width - (frame === 'gold' ? 105 : 74), height - (frame === 'polaroid' ? 24 : 41));
  paint.rotate(-.055);
  paint.fillStyle = '#81233a';
  paint.strokeStyle = '#fff1cd';
  paint.lineWidth = 2;
  paint.beginPath();
  paint.roundRect(-54, -13, 108, 26, 6);
  paint.fill();
  paint.stroke();
  paint.setLineDash([2, 2]);
  paint.lineWidth = .65;
  paint.strokeStyle = '#edbc77';
  paint.strokeRect(-50, -9.5, 100, 19);
  paint.font = '500 12px ' + sans;
  paint.textAlign = 'center';
  paint.fillStyle = '#fff4da';
  paint.fillText(date, 0, 4.3, 77);
  for (const side of [-43, 43]) glint(paint, side, 0, 4);
}

export function printLayer(canvas: HTMLCanvasElement, base: string, refresh: () => void) {
  const holly = new Image();
  const style = getComputedStyle(document.documentElement);
  const script = style.getPropertyValue('--script');
  const sans = style.getPropertyValue('--sans');
  holly.onload = refresh;
  holly.src = base + 'ui/yuletide.webp';
  void Promise.allSettled([document.fonts.load('400 25px ' + script, caption), document.fonts.load('500 12px ' + sans, '0123456789')]).then(refresh);
  return (source: HTMLCanvasElement, frame: Frame, date: string) => {
    const scale = Math.min(1, 2048 / Math.max(source.width, source.height));
    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    const paint = canvas.getContext('2d')!;
    const unit = Math.min(canvas.width, canvas.height) / 375;
    const width = canvas.width / unit, height = canvas.height / unit;
    paint.scale(unit, unit);
    paint.save();
    if (frame === 'polaroid') polaroid(paint, width, height, script);
    if (frame === 'gold') gold(paint, width, height, holly);
    if (frame === 'globe') globe(paint, width, height);
    paint.restore();
    if (date) stamp(paint, date, sans, width, height, frame);
  };
}

export function download(source: HTMLCanvasElement, layer: HTMLCanvasElement, filename: string) {
  return new Promise<void>((resolve, reject) => {
    const print = document.createElement('canvas');
    print.width = layer.width;
    print.height = layer.height;
    const paint = print.getContext('2d')!;
    paint.drawImage(source, 0, 0, print.width, print.height);
    paint.drawImage(layer, 0, 0);
    print.toBlob(blob => {
      if (!blob) { reject(); return; }
      const link = document.createElement('a');
      link.download = filename;
      link.href = URL.createObjectURL(blob);
      try { link.click(); resolve(); }
      catch (error) { reject(error); }
      finally { window.setTimeout(() => URL.revokeObjectURL(link.href), 30000); }
    }, 'image/png');
  });
}
