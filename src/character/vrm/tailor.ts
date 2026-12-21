import { BufferGeometry, Color, Float32BufferAttribute, Uint16BufferAttribute, Vector3 } from 'three';
import type { Look } from '../../wardrobe/style';

const { sin, cos, PI } = Math;
const turn = 2 * PI;
const wool = 0, beret = 1, wrap = 2, enamel = 3, metal = 4, light = 5;
const champagne = 0xffcb79;
type Vertex = [across: number, height: number, depth: number, shade: number, stitch: number];

export function tailor(origin: Vector3, scale: number, coat: boolean, hat: Look['head'], scarf: Look['scarf']) {
  const points: number[] = [], colors: number[] = [], pattern: number[] = [], indices: number[] = [];
  const joints: number[] = [], weights: number[] = [], seams: number[][] = [];
  let bone = 0;
  function shell(sides: number, rows: number, pigment: number, finish: number,
                 sample: (angle: number, row: number) => Vertex) {
    const color = new Color(pigment);
    let previous: number[] = [];
    for (let row = 0; row <= rows; row++) {
      const ring: number[] = [];
      for (let side = 0; side <= sides; side++) {
        const along = side / sides;
        const [across, height, depth, shade, stitch] = sample((along - .5) * turn, row);
        const start = ring[0] * 3;
        if (side === 1 && Math.abs(origin.x + across * scale - points[start]) < 1e-8 &&
            Math.abs(origin.y + height * scale - points[start + 1]) < 1e-8 &&
            Math.abs(origin.z + depth * scale - points[start + 2]) < 1e-8) {
          while (ring.length <= sides) ring.push(ring[0]);
          break;
        }
        ring.push(points.length / 3);
        points.push(origin.x + across * scale, origin.y + height * scale, origin.z + depth * scale);
        colors.push(color.r * shade, color.g * shade, color.b * shade);
        pattern.push(along, stitch, finish);
        joints.push(bone, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
      if (row) for (let side = 1; side <= sides; side++) {
        if (previous[side - 1] !== previous[side]) indices.push(previous[side - 1], previous[side], ring[side]);
        if (ring[side - 1] !== ring[side]) indices.push(previous[side - 1], ring[side], ring[side - 1]);
      }
      if (ring[0] !== ring[sides]) seams.push([ring[0], ring[sides]]);
      previous = ring;
    }
  }

  function bead(across: number, height: number, depth: number, radius: number, pigment = champagne, finish = metal) {
    shell(7, 4, pigment, finish, (angle, row) => {
      const latitude = (row - 2) * PI / 4;
      const span = radius * cos(latitude);
      return [across + span * sin(angle), height + radius * sin(latitude), depth + span * cos(angle), 1, row / 4];
    });
  }

  if (!coat) {
    if (hat === 'none') {
      const profile = [
        [100, 136, .28], [116, 136, .42], [119, 140, .65], [119, 153, .82], [118, 155, .34],
        [136, 157, .61], [144, 171, .9], [144, 188, 1], [137, 207, 1.06], [113, 225, 1],
        [72, 236, 1], [26, 240, .93], [0, 238, .7],
      ];
      shell(24, profile.length - 1, 0xcc1d36, beret, (angle, row) => {
        const [radius, height, shade] = profile[row];
        const fullness = row > 4 ? sin(PI * (row - 4) / 8) : 0;
        const radiusNow = radius * (1 + fullness * (.028 * cos(5 * angle + .3) - .018 * sin(3 * angle)));
        const across = sin(angle) * radiusNow;
        const depth = cos(angle) * radiusNow * 1.09;
        return [across - 17 * fullness, height + across * .105 + depth * .048 + 3 * fullness * sin(4 * angle),
          depth - 20 * fullness, shade, row / 12];
      });
      shell(7, 3, 0x9d1530, wool, (angle, row) => {
        const radius = [6, 5, 4, 0][row];
        return [radius * sin(angle) - row * 2, [236, 245, 254, 255][row], radius * cos(angle), 1, row / 8];
      });
    }
    const clip = [[-26, 0], [-25, 4], [-21, 6], [-11, 6.5], [8, 7], [21, 8], [26, 5], [27, 0]];
    shell(9, clip.length - 1, 0xff779d, enamel, (angle, row) => {
      const [offset, radius] = clip[row];
      const arc = .685 + offset / 113;
      const bulge = cos(angle) * radius;
      return [sin(arc) * (111 + .65 * bulge), 104 + .32 * offset - sin(angle) * radius,
        cos(arc) * (125 + .65 * bulge), .68 + .44 * cos(angle), offset / 54 + .5];
    });
    bead(91, 111, 83, 4);
  }

  if (hat === 'halo') {
    for (const radius of [125, 146]) {
      shell(24, 5, radius === 125 ? 0xffc260 : 0xffe197, light, (angle, row) => {
        const cross = row * turn / 5;
        const span = radius + (radius === 125 ? 4 : 1.7) * cos(cross);
        return [span * sin(angle), 298 + 4 * sin(cross) + cos(angle) * 19 + (radius - 125) * .45,
          span * cos(angle), .75, row];
      });
    }
    for (const angle of [-PI / 2, 0, PI / 2, PI]) {
      shell(4, 2, 0xffd16d, light, (spin, row) => {
        const span = row === 1 ? 12 : 0;
        return [136 * sin(angle) + span * sin(spin), 302 + 19 * cos(angle) + (row - 1) * 24,
          136 * cos(angle) + span * cos(spin), 1, row];
      });
    }
  } else if (hat === 'crown') {
    const band = [[.92, 0, .38], [1, 0, 1.24], [1, 6, 1], [.99, 10, .42], [1, 16, 1], [1.04, 24, 1.1], [.96, 24, .8], [.92, 0, .38]];
    shell(28, band.length - 1, champagne, metal, (angle, row) => {
      const [span, height, shade] = band[row];
      const crest = row === 5 || row === 6 ? (1 + cos(angle * 7)) ** 3 * (5 + 2 * cos(angle)) : 0;
      return [sin(angle) * span * 105, 163 + 10 * cos(angle) + height + crest,
        cos(angle) * span * 119, shade, row];
    });
    for (const angle of [-turn / 7, 0, turn / 7]) {
      bead(sin(angle) * 107, 193 + 10 * cos(angle), cos(angle) * 122, angle ? 7 : 11, angle ? 0x5fdcc9 : 0xe02557);
    }
  } else if (hat === 'muffs' || hat === 'rose') {
    const pink = hat === 'rose';
    const fur = pink ? 0xf26a94 : 0xffe4b7;
    shell(6, 16, pink ? 0x902440 : 0x372440, wool, (angle, row) => {
      const arc = (row - 8) * PI / 16;
      const radius = (coat ? 126 : 121) + cos(angle) * 6;
      return [radius * sin(arc), 64 + (radius + 46) * cos(arc), sin(angle) * 13 - 10 + 15 * cos(arc), 1, row / 6];
    });
    for (const side of [-1, 1]) {
      const disc = [[-17, 0], [-14, 45], [6, 53], [20, 46], [23, 34], [19, 29], [25, 24], [29, 0]];
      shell(13, disc.length - 1, fur, pink ? enamel : wool, (angle, row) => {
        const [offset, radius] = disc[row];
        return [side * ((coat ? 117 : 118) + offset), 53 - side * radius * sin(angle),
          radius * cos(angle), row === 5 ? .38 : .94, row / 8];
      });
      bead(side * (coat ? 146 : 147), 53, 0, 10);
    }
  } else if (hat === 'glasses') {
    const frame = 0xb97240;
    const center = coat ? 46 : 43;
    for (const side of [-1, 1]) {
      shell(18, 5, frame, metal, (angle, row) => {
        const arc = turn * row / 5;
        const radius = 35 + cos(arc) * 2.3;
        const across = radius * sin(angle);
        return [side * center + across, 54 + .91 * radius * cos(angle),
          121 - side * across * .25 + 2.3 * sin(arc), 1, row];
      });
      shell(6, 4, frame, metal, (angle, row) => [side * [center + 33, 94, 103, 110, 108][row] + 2 * sin(angle),
        60 + 2 * cos(angle) + row * 2, [112, 98, 61, 5, -16][row], 1, row]);
      bead(side * (center + 35), 60, 111, 3.7);
    }
    shell(6, 4, frame, metal, (angle, row) => [(row - 2) * 6, 61 - (row - 2) ** 2 - sin(angle) * 2,
      129 + cos(angle) * 2, 1, row]);
  }

  bone = 1;
  const yarn = scarf === 'berry' ? 0xb1213d : scarf === 'mist' ? 0x8abedb : coat ? 0x49475a : 0xffebc6;
  // A real knitted scarf: two overlapping wraps of soft flattened cloth (not one rigid tube), a loose knot at the
  // front and two tails falling over the chest, each with its own thickness, sag and folds. Units: mm around the head.
  const size = coat ? 1.08 : 1;
  const wrapBand = (height: number, radius: number, deep: number, band: number, thick: number, sag: number,
                    twist: number, shade: number) => {
    const rows = 18;
    shell(8, rows, yarn, wrap, (angle, row) => {
      const around = (row / rows) * turn + twist;
      const front = Math.max(0, cos(around));
      const out = [sin(around), 0, cos(around)];
      // flat knitted band (lens section, not a round tube), rolled outward at the top edge, with soft folds
      const fold = 4.5 * sin(3 * around + 1.1) + 2.6 * sin(5 * around + .4) + 1.6 * sin(9 * around);
      const lens = Math.pow(Math.abs(cos(angle)), .6) * Math.sign(cos(angle));
      const roll = Math.max(0, sin(angle)) ** 3 * thick * .45;
      const across = band * .5 * sin(angle), through = thick * .5 * lens * (1 + .3 * front) + roll;
      // behind the neck the scarf tucks under the hair: pull the back half in so long hair covers it
      const behind = Math.max(0, -cos(around));
      const r = radius * size * (1 - (coat ? .06 : .16) * behind), d = deep * size * (1 - (coat ? .1 : .3) * behind);
      return [out[0] * (r + through), height - sag * front * front + across + fold * .55,
        out[2] * (d + through) + (coat ? 7 : 5), shade * (.86 + .14 * cos(angle)) * (1 - .06 * Math.max(0, -sin(angle))),
        row / rows * 4];
    });
  };
  // her hood gathers round the neck, so her scarf sits wider and further forward than his
  const [low, high, ahead] = coat ? [[92, 90], [84, 82], 98] : [[114, 124], [104, 112], 134];
  // the two passes overlap (the upper one lies on the lower one) so they read as one wrapped length of cloth
  wrapBand(coat ? -100 : -98, low[0], low[1], 46, 12, 18, .35, .9);
  wrapBand(coat ? -74 : -72, high[0], high[1], 40, 11, 9, -.4, 1);
  const knot = { x: 26 * size, y: coat ? -108 : -112, z: (coat ? 7 : 5) + ahead * size };
  shell(6, 6, yarn, wrap, (angle, row) => {
    const latitude = (row - 3) * PI / 6;
    const span = cos(latitude);
    return [knot.x + 24 * span * sin(angle), knot.y + 19 * sin(latitude), knot.z + 15 * span * cos(angle) + 4,
      .8 + .2 * sin(latitude), row / 8];
  });
  for (const [offset, length, lean] of [[-8, 150, -.05], [16, 118, .08]] as const) {
    const rows = 8;
    shell(5, rows, yarn, wrap, (angle, row) => {
      const t = row / rows, width = (46 - 10 * t) * size, thick = 9;
      const drop = length * t;
      const across = width * .5 * sin(angle), through = thick * .5 * cos(angle);
      const ripple = 3 * sin(t * 5 + offset) * t;
      return [knot.x + offset + lean * drop + across + ripple, knot.y - 8 - drop,
        knot.z - 2 + through + (coat ? 26 : 14) * t + (coat ? 10 : 22) * t * t, .78 + .22 * cos(angle) - .08 * t, t * 3];
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('pattern', new Float32BufferAttribute(pattern, 3));
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  const first = new Vector3(), last = new Vector3();
  for (const [left, right] of seams) {
    first.fromBufferAttribute(normals, left).add(last.fromBufferAttribute(normals, right)).normalize();
    for (const index of [left, right]) normals.setXYZ(index, first.x, first.y, first.z);
  }
  return geometry;
}
