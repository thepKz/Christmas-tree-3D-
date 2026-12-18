import { DataTexture, LinearFilter, MathUtils, RGFormat } from 'three';

function linear(map: DataTexture) {
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function toonRamps() {
  const rows = [
    [195, 117, 113, .42, .056],
    [133, 87, 131, .47, .045],
    [73, 59, 123, .52, .068],
  ];
  const pixels = new Uint8Array(64 * rows.length * 4);
  rows.forEach(([red, green, blue, threshold, width], row) => {
    for (let column = 0; column < 64; column++) {
      const light = column / 63;
      const lit = MathUtils.smoothstep(light, threshold - width, threshold + width);
      const intensity = .83 + light * .17;
      const offset = (row * 64 + column) * 4;
      pixels[offset] = intensity * MathUtils.lerp(red, 255, lit);
      pixels[offset + 1] = intensity * MathUtils.lerp(green, 248, lit);
      pixels[offset + 2] = intensity * MathUtils.lerp(blue, 244, lit);
      pixels[offset + 3] = 255;
    }
  });
  return linear(new DataTexture(pixels, 64, rows.length));
}

const fringeHim = [
  [20, 0], [25, 45], [34, 89], [35, 32], [47, 77], [51, 45], [57, 49], [60, 70], [65, 50], [75, 46],
  [88, 78], [82, 94], [94, 79], [105, 92], [99, 76], [111, 54], [110, 85], [120, 63], [120, 78],
  [125, 56], [134, 43], [138, 75], [144, 60], [144, 75], [151, 42], [160, 87], [167, 45], [166, 0],
];
const fringeHer = [
  [25, 0], [18, 56], [34, 106], [33, 53], [43, 101], [45, 42], [52, 92], [51, 48], [62, 7], [75, 63],
  [62, 77], [77, 64], [82, 67], [76, 86], [92, 77], [106, 90], [101, 79], [112, 90], [109, 71],
  [125, 46], [128, 8], [141, 52], [147, 97], [150, 42], [157, 105], [173, 56], [166, 0],
];

export function portraitMap(coat: boolean) {
  const fringe = coat ? fringeHim : fringeHer;
  const width = 192, height = 144;
  const data = new Uint8Array(width * height * 2);
  for (let row = 0; row < height; row++) {
    const scan = row + .5;
    const crossings: number[] = [];
    for (let index = 1; index < fringe.length; index++) {
      const [left, top] = fringe[index - 1], [right, bottom] = fringe[index];
      if ((top > scan) !== (bottom > scan)) crossings.push(MathUtils.lerp(left, right, (scan - top) / (bottom - top)));
    }
    crossings.sort((first, second) => first - second);
    const vertical = scan / (2 * height);
    const cheek = MathUtils.smoothstep(vertical, .292, .326) - MathUtils.smoothstep(vertical, .326, .38);
    const jaw = MathUtils.smoothstep(vertical, .345, .425);
    const ridge = .012 * cheek - .024 * jaw;
    for (let column = 0; column < width; column++) {
      const offset = (row * width + column) * 2;
      const horizontal = (column + .5) / (2 * width) - .25;
      const distance = horizontal * (1 + .45 * jaw) - ridge;
      data[offset] = MathUtils.clamp(.53 - 2.48 * distance, 0, 1) * 255;
    }
    for (let index = 0; index < crossings.length; index += 2) {
      for (let column = Math.floor(crossings[index]); column < crossings[index + 1]; column++) {
        const covered = Math.min(column + 1, crossings[index + 1]) - Math.max(column, crossings[index]);
        data[(row * width + column) * 2 + 1] = 255 * covered;
      }
    }
  }
  return linear(new DataTexture(data, width, height, RGFormat));
}
